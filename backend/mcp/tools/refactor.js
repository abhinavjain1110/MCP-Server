import path from 'path';
import { ESLint } from 'eslint';
import prettier from 'prettier';
import { resolveProjectPath, readFileContent } from '../utils/fileUtils.js';
import { formatDiff, generateDiffHeader } from '../utils/diffFormatter.js';
import { callAI } from '../utils/ai.js';
import { logger } from '../utils/logger.js';

/**
 * Refactor code based on style guide
 */
export async function refactor(filePath, styleGuide = null) {
  try {
    logger.info(`[refactor] Processing request for: ${filePath}`);
    
    // Resolve project path with intelligent search
    const pathResult = await resolveProjectPath(filePath);
    
    if (!pathResult.success) {
      logger.error(`[refactor] File not found: ${filePath}`);
      throw new Error(`File not found: ${filePath}. Searched: ${pathResult.searchedPaths?.join(', ') || 'none'}`);
    }
    
    const resolvedPath = pathResult.path;
    logger.info(`[refactor] Resolved path: ${resolvedPath}`);
    
    if (pathResult.warning) {
      logger.warn(`[refactor] ${pathResult.warning}`);
    }
    
    // Read file content using utility
    const originalCode = await readFileContent(resolvedPath);
    
    // Apply Prettier formatting
    let formattedCode = originalCode;
    try {
      formattedCode = await prettier.format(originalCode, {
        parser: 'babel',
        semi: true,
        singleQuote: true,
        tabWidth: 2,
        trailingComma: 'es5'
      });
    } catch (error) {
      logger.warn('Prettier formatting failed:', error.message);
    }
    
    // Apply ESLint autofix
    let refactoredCode = formattedCode;
    try {
      const eslint = new ESLint({
        useEslintrc: false,
        baseConfig: {
          extends: ['eslint:recommended'],
          parserOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module'
          },
          rules: {
            'no-unused-vars': 'warn',
            'no-console': 'warn',
            'prefer-const': 'warn',
            'no-var': 'error'
          }
        },
        fix: true
      });
      
      const results = await eslint.lintText(refactoredCode, { filePath });
      if (results[0] && results[0].output) {
        refactoredCode = results[0].output;
      }
    } catch (error) {
      logger.warn('ESLint autofix failed:', error.message);
    }
    
    // AI-powered refactoring if style guide provided
    if (styleGuide) {
      const prompt = `Refactor the following code according to this style guide:

Style Guide:
${styleGuide}

Original code:
\`\`\`
${refactoredCode}
\`\`\`

Provide only the refactored code, maintaining the same functionality but improving:
- Code clarity and readability
- Following the style guide
- Best practices
- Performance where applicable

Return only the refactored code in a code block.`;

      const aiRefactored = await callAI(prompt);
      
      // Extract code from markdown code block if present
      const codeMatch = aiRefactored.match(/```[\w]*\n([\s\S]*?)\n```/);
      if (codeMatch) {
        refactoredCode = codeMatch[1];
      } else {
        // Try to use the response as-is if no code block
        refactoredCode = aiRefactored.trim();
      }
    }
    
    // Generate diff
    const diff = formatDiff(originalCode, refactoredCode);
    const diffHeader = generateDiffHeader(resolvedPath);
    const fullDiff = diffHeader + diff;
    
    // Generate rationale
    const rationale = await generateRationale(originalCode, refactoredCode, styleGuide);
    
    const changes = {
      linesAdded: refactoredCode.split('\n').length - originalCode.split('\n').length,
      linesRemoved: originalCode.split('\n').length - refactoredCode.split('\n').length
    };
    
    // Generate human-readable explanation
    const explanation = `Refactoring completed for ${path.basename(resolvedPath)}:

${rationale}

**Changes:**
- Lines added: ${changes.linesAdded}
- Lines removed: ${changes.linesRemoved}
- Net change: ${changes.linesAdded - changes.linesRemoved} lines

**Diff:**
\`\`\`diff
${fullDiff}
\`\`\``;
    
    return {
      success: true,
      tool: 'refactor',
      explanation,
      file: resolvedPath,
      original: originalCode,
      refactored: refactoredCode,
      diff: fullDiff,
      changes,
      rationale
    };
  } catch (error) {
    logger.error(`Error refactoring ${filePath}:`, error);
    throw new Error(`Failed to refactor code: ${error.message}`);
  }
}

/**
 * Generate rationale for refactoring
 */
async function generateRationale(original, refactored, styleGuide) {
  const prompt = `Explain the refactoring changes made to this code:

Original:
\`\`\`
${original.substring(0, 1000)}
\`\`\`

Refactored:
\`\`\`
${refactored.substring(0, 1000)}
\`\`\`

${styleGuide ? `Style Guide: ${styleGuide}\n` : ''}

Provide a brief explanation of the key improvements made.`;

  try {
    return await callAI(prompt);
  } catch (error) {
    return 'Code has been refactored for better readability and maintainability.';
  }
}




