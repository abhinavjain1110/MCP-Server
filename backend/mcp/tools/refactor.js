// import path from 'path';
// import { ESLint } from 'eslint';
// import prettier from 'prettier';
// import { resolveProjectPath, readFileContent } from '../utils/fileUtils.js';
// import { formatDiff, generateDiffHeader } from '../utils/diffFormatter.js';
// import { callAI } from '../utils/ai.js';
// import { logger } from '../utils/logger.js';

// /**
//  * Refactor code based on style guide
//  */
// export async function refactor(filePath, styleGuide = null) {
//   // Defensive file path sanitization
//   const { sanitizeFilePath } = await import('../utils/sanitizeFilePath.js');
//   const rawPath = filePath;
//   const cleanPath = sanitizeFilePath(filePath);
//   if (!cleanPath || typeof cleanPath !== 'string' || cleanPath.trim().length === 0) {
//     logger.error(`[refactor] Invalid filePath parameter (raw: ${rawPath}, sanitized: ${cleanPath})`);
//     return {
//       success: false,
//       tool: 'refactor',
//       error: 'Invalid file path provided',
//       message: 'File path is required and must be a non-empty string'
//     };
//   }
//   try {
//     logger.info(`[refactor] Raw filePath: ${rawPath}`);
//     logger.info(`[refactor] Sanitized filePath: ${cleanPath}`);
//     // Resolve project path with intelligent search
//     const pathResult = await resolveProjectPath(cleanPath);
//     if (!pathResult.success) {
//       logger.error(`[refactor] File not found: ${cleanPath}`);
//       logger.error(`[refactor] Searched paths: ${pathResult.searchedPaths?.join(', ') || 'none'}`);
//       return {
//         success: false,
//         tool: 'refactor',
//         error: `File not found: ${cleanPath}`,
//         message: pathResult.message || `File not found: ${cleanPath}`,
//         searchedPaths: pathResult.searchedPaths || []
//       };
//     }
//     const resolvedPath = pathResult.path;
//     logger.info(`[refactor] Resolved path: ${resolvedPath}`);
//     if (pathResult.warning) {
//       logger.warn(`[refactor] ${pathResult.warning}`);
//     }
//     // Read file content using utility
//     const originalCode = await readFileContent(resolvedPath);
    
//     // Apply Prettier formatting
//     let formattedCode = originalCode;
//     formattedCode = await prettier.format(originalCode, {
//       parser: 'babel',
//       semi: true,
//       singleQuote: true,
//       tabWidth: 2,
//       trailingComma: 'es5'
//     });
    
//     // Apply ESLint autofix
//     let refactoredCode = formattedCode;
//     try {
//       const eslint = new ESLint({
//         useEslintrc: false,
//         baseConfig: {
//           extends: ['eslint:recommended'],
//           parserOptions: {
//             ecmaVersion: 'latest',
//             sourceType: 'module'
//           },
//           rules: {
//             'no-unused-vars': 'warn',
//             'no-console': 'warn',
//             'prefer-const': 'warn',
//             'no-var': 'error'
//           }
//         },
//         fix: true
//       });
      
//       const results = await eslint.lintText(refactoredCode, { filePath });
//       if (results[0] && results[0].output) {
//         refactoredCode = results[0].output;
//       }
//     } catch (error) {
//       logger.warn('ESLint autofix failed:', error.message);
//     }
    
//     // AI-powered refactoring if style guide provided
//     if (styleGuide) {
//       const prompt = `Refactor the following code according to this style guide:

// Style Guide:
// ${styleGuide}

// Original code:
// \`\`\`
// ${refactoredCode}
// \`\`\`

// Provide only the refactored code, maintaining the same functionality but improving:
// - Code clarity and readability
// - Following the style guide
// - Best practices
// - Performance where applicable

// Return only the refactored code in a code block.`;

//       const aiRefactored = await callAI(prompt);
      
//       // Extract code from markdown code block if present
//       const codeMatch = aiRefactored.match(/```[\w]*\n([\s\S]*?)\n```/);
//       if (codeMatch) {
//         refactoredCode = codeMatch[1];
//       } else {
//         // Try to use the response as-is if no code block
//         refactoredCode = aiRefactored.trim();
//       }
//     }
    
//     // Generate diff
//     const diff = formatDiff(originalCode, refactoredCode);
//     const diffHeader = generateDiffHeader(resolvedPath);
//     const fullDiff = diffHeader + diff;
    
//     // Generate rationale
//     const rationale = await generateRationale(originalCode, refactoredCode, styleGuide);
    
//     const changes = {
//       linesAdded: refactoredCode.split('\n').length - originalCode.split('\n').length,
//       linesRemoved: originalCode.split('\n').length - refactoredCode.split('\n').length
//     };
    
//     return {
//       success: true,
//       tool: 'refactor',
//       data: {
//         file: resolvedPath,
//         diff: fullDiff,
//         changes,
//         rationale
//       },
//       error: null
//     };
//   } catch (error) {
//     logger.error(`Error refactoring ${filePath}:`, error);
//     return {
//       success: false,
//       tool: 'refactor',
//       data: null,
//       error: error.message || 'Failed to refactor code'
//     };
//   }
// }
import prettier from 'prettier';
import { ESLint } from 'eslint';
import { resolveProjectPath, readFileContent, validateFile } from '../utils/fileUtils.js';
import { formatDiff, generateDiffHeader } from '../utils/diffFormatter.js';
import { logger } from '../utils/logger.js';

/**
 * Deterministic code refactoring.
 * Scope:
 * - Prettier formatting
 * - Optional ESLint autofix (best-effort)
 * - Diff generation
 * DOES NOT change logic or behavior.
 */
export async function refactor(filePath, styleGuide = null, debug = false) {
  const { sanitizeFilePath } = await import('../utils/sanitizeFilePath.js');
  const cleanPath = sanitizeFilePath(filePath);

  if (!cleanPath || typeof cleanPath !== 'string' || cleanPath.trim() === '') {
    return {
      success: false,
      tool: 'refactor',
      error: 'File path is required and must be a non-empty string',
      data: null,
    };
  }

  try {
    const pathResult = await resolveProjectPath(cleanPath);
    if (!pathResult.success) {
      return {
        success: false,
        tool: 'refactor',
        error: `File not found. Searched: ${pathResult.searchedPaths?.join(', ')}`,
        data: null,
      };
    }

    const resolvedPath = pathResult.path;
    await validateFile(resolvedPath);

    const originalCode = await readFileContent(resolvedPath);

    // Track stages and outcomes for explainability
    const stages = {
      prettier: false,
      eslint: false,
      eslintMadeChanges: false,
      aiRequested: !!styleGuide,
      aiRan: false,
      eslintError: null,
    };

    // 1️⃣ Prettier (deterministic)
    let formattedCode = await prettier.format(originalCode, {
      parser: 'babel',
      semi: true,
      singleQuote: true,
      tabWidth: 2,
      trailingComma: 'es5',
    });
    stages.prettier = true;
    // Did Prettier actually modify the source?
    stages.prettierMadeChanges = formattedCode !== originalCode;
    const afterPrettier = formattedCode;

    // 2️⃣ ESLint autofix (safe rules only)
    try {
      stages.eslint = true;
      const eslint = new ESLint({
        useEslintrc: false,
        baseConfig: {
          parserOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
          },
          rules: {
            'no-unused-vars': 'warn',
            'prefer-const': 'warn',
          },
        },
        fix: true,
      });

      // Provide resolved path so ESLint can infer filename/parsers where relevant
      const results = await eslint.lintText(formattedCode, { filePath: resolvedPath });
      if (results[0]?.output) {
        formattedCode = results[0].output;
        stages.eslintMadeChanges = formattedCode !== afterPrettier;
      } else {
        stages.eslintMadeChanges = false;
      }
    } catch (e) {
      stages.eslintError = e.message || String(e);
      logger.warn('[refactor] ESLint autofix skipped:', e.message);
    }

    // Note: AI-powered refactor is not implemented here. We record whether it was requested.
    stages.aiRan = false;

    // 3️⃣ Diff
    const diff = formatDiff(originalCode, formattedCode);
    const diffHeader = generateDiffHeader(resolvedPath);

    const noOp = (formattedCode === originalCode);
    const noOpReasons = [];
    if (noOp) {
      // Prettier outcome
      if (stages.prettierMadeChanges) noOpReasons.push('Prettier made formatting changes that were reverted by subsequent steps');
      else noOpReasons.push('Prettier made no changes');

      // ESLint outcome
      if (stages.eslint) {
        if (stages.eslintError) noOpReasons.push(`ESLint was attempted but failed: ${stages.eslintError}`);
        else if (stages.eslintMadeChanges) noOpReasons.push('ESLint autofix made changes that did not alter final output');
        else noOpReasons.push('ESLint made no changes');
      } else {
        noOpReasons.push('ESLint not run');
      }

      // AI stage
      if (stages.aiRequested) noOpReasons.push('AI refactor was requested but deterministic pipeline does not execute AI by default');
      else noOpReasons.push('AI refactor was not requested');
    }

    // Build minimal public response shape
    const changes = {
      linesBefore: originalCode.split('\n').length,
      linesAfter: formattedCode.split('\n').length,
    };

    const resultType = noOp ? 'no-op' : 'changed';

    const details = {
      prettierApplied: !!stages.prettier,
      prettierMadeChanges: !!stages.prettierMadeChanges,
      eslintApplied: !!stages.eslint && !stages.eslintError,
      eslintMadeChanges: !!stages.eslintMadeChanges,
    };

    const reasons = noOp ? (noOpReasons.length ? noOpReasons : ['No formatting or lint changes were necessary']) : [];

    const summary = noOp ? 'No refactoring required' : 'Formatting applied (Prettier + ESLint)';

    // Build a concise human-readable explanation summarizing stages
    let explanation;
    if (noOp) {
      explanation = `Refactor completed: no changes made. Stages run: ${stages.prettier ? 'Prettier' : 'none'}${stages.eslint ? ', ESLint' : ''}${stages.aiRequested ? ', AI requested' : ''}. Reasons: ${noOpReasons.join('; ')}.`;
    } else {
      const applied = [];
      if (stages.prettier) applied.push('Prettier');
      if (stages.eslint && !stages.eslintError) applied.push('ESLint autofix');
      if (stages.aiRequested && stages.aiRan) applied.push('AI refactor');
      explanation = `Refactor completed: changes applied by ${applied.length ? applied.join(', ') : 'the pipeline'}. No functional changes were made.`;
    }

    const resultObj = {
      success: true,
      tool: 'refactor',
      explanation,
      data: {
        filePath: resolvedPath,
        summary,
        result: resultType,
        details,
        reasons,
      },
    };

    // Include debug/internal fields only when requested
    if (debug) {
      resultObj._debug = {
        diff: diffHeader + diff,
        changes,
        stages,
        noOp,
        noOpReasons: noOp ? noOpReasons : [],
      };
      resultObj.original = originalCode;
      resultObj.refactored = formattedCode;
    }

    return resultObj;
  } catch (err) {
    logger.error('[refactor] Failed:', err);
    return {
      success: false,
      tool: 'refactor',
      error: err.message || 'Failed to refactor code',
      data: null,
    };
  }
}
