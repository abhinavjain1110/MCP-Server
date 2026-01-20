import { resolveProjectPath, readFileContent } from '../utils/fileUtils.js';
import { analyzeCode } from './analyzeCode.js';
import { callAI } from '../utils/ai.js';
import { logger } from '../utils/logger.js';
import path from 'path';

/**
 * Static bug detection for a file (no stack trace required)
 * Uses analyzeCode + AI reasoning to find potential bugs
 */
export async function findBugStatic(filePath) {
  try {
    logger.info(`[findBugStatic] Processing request for: ${filePath}`);
    
    // Resolve and validate file path
    const pathResult = await resolveProjectPath(filePath);
    
    if (!pathResult.success) {
      logger.error(`[findBugStatic] File not found: ${filePath}`);
      return {
        success: false,
        tool: 'findBug',
        error: `File not found: ${filePath}`,
        message: pathResult.message || `File not found: ${filePath}`,
        searchedPaths: pathResult.searchedPaths || []
      };
    }
    
    const resolvedPath = pathResult.path;
    logger.info(`[findBugStatic] Resolved path: ${resolvedPath}`);
    
    // Read file content
    const fileContent = await readFileContent(resolvedPath);
    
    if (!fileContent || fileContent.trim().length === 0) {
      return {
        success: false,
        tool: 'findBug',
        error: 'File is empty',
        message: 'Cannot analyze bugs in an empty file'
      };
    }
    
    // Run analyzeCode to get metrics and linting issues
    let analysisResult;
    try {
      analysisResult = await analyzeCode(resolvedPath);
    } catch (error) {
      logger.warn(`[findBugStatic] analyzeCode failed, continuing with file content only: ${error.message}`);
      analysisResult = null;
    }
    
    // Build context for AI analysis
    const analysisContext = analysisResult ? `
**Code Analysis Results:**
- Total lines: ${analysisResult.metrics?.totalLines || 0}
- Functions: ${analysisResult.metrics?.totalFunctions || 0}
- Average complexity: ${analysisResult.metrics?.avgCyclomatic || 0}
- Maintainability index: ${analysisResult.metrics?.maintainabilityIndex || 0}/100
- Linting errors: ${analysisResult.linting?.errors || 0}
- Linting warnings: ${analysisResult.linting?.warnings || 0}
${analysisResult.linting?.issues?.length > 0 ? `
**Linting Issues:**
${analysisResult.linting.issues.slice(0, 10).map(issue => 
  `- Line ${issue.line}: ${issue.message} (${issue.severity})`
).join('\n')}` : ''}
${analysisResult.smells?.length > 0 ? `
**Code Smells:**
${analysisResult.smells.map(smell => `- ${smell.message}`).join('\n')}` : ''}
` : '';
    
    const systemPrompt = `STRICT GROUNDING MODE:
You are a professional code reviewer specializing in bug detection.
You may ONLY use the provided file content and analysis results to identify bugs.
If you don't have enough context, reply exactly:
"I do not have enough context to identify bugs accurately."

CRITICAL RULES:
- Never hallucinate bugs that don't exist
- Never guess or invent issues
- Base findings ONLY on the actual code provided
- Focus on concrete issues: null checks, async misuse, path resolution errors, unhandled promises, logic flaws, type errors
- Reference specific line numbers when possible
- If no bugs are found, state "No obvious bugs detected in the provided code."`;

    const userPrompt = `## Static Bug Detection Request

**File:** \`${resolvedPath}\`

${analysisContext}

**Code to Analyze:**
\`\`\`
${fileContent}
\`\`\`

## Instructions:
Analyze this code for potential bugs and issues. Focus on:

1. **Null/Undefined Checks**: Missing null or undefined checks before property access
2. **Async/Await Issues**: Unhandled promises, missing await, incorrect async usage
3. **Path Resolution**: Incorrect file path handling, missing path validation
4. **Logic Flaws**: Incorrect conditions, off-by-one errors, infinite loops
5. **Type Errors**: Incorrect type assumptions, missing type checks
6. **Error Handling**: Missing try/catch, unhandled errors
7. **Resource Leaks**: Unclosed file handles, unhandled promises

**CRITICAL**: 
- Only report bugs that are clearly visible in the code
- Reference specific line numbers
- If no bugs are found, state "No obvious bugs detected in the provided code."
- Do not suggest improvements or refactoring - only actual bugs
- Format findings as a numbered list with line references

Format in clear markdown.`;

    // Call AI for bug analysis
    let bugAnalysis = '';
    try {
      bugAnalysis = await callAI(userPrompt, {
        systemPrompt,
        temperature: 0.1, // Very low for deterministic output
        maxTokens: 2000
      });
      
      if (!bugAnalysis || bugAnalysis.trim().length === 0) {
        throw new Error('AI returned empty response');
      }
    } catch (aiError) {
      logger.error('[findBugStatic] AI call failed:', aiError);
      throw new Error(`AI analysis failed: ${aiError.message}`);
    }
    
    // Extract concrete bugs from analysis
    const bugs = extractBugsFromAnalysis(bugAnalysis, fileContent);
    
    // Generate structured response
    const explanation = bugAnalysis.trim();
    
    return {
      success: true,
      tool: 'findBug',
      explanation: explanation,
      message: bugs.length > 0 
        ? `Found ${bugs.length} potential bug(s) in ${path.basename(resolvedPath)}`
        : `No obvious bugs detected in ${path.basename(resolvedPath)}`,
      data: {
        filePath: resolvedPath,
        bugs: bugs,
        analysis: analysisResult ? {
          metrics: analysisResult.metrics,
          linting: analysisResult.linting,
          smells: analysisResult.smells
        } : null,
        bugCount: bugs.length
      }
    };
    
  } catch (error) {
    logger.error(`[findBugStatic] Error analyzing bugs in ${filePath}:`, error);
    return {
      success: false,
      tool: 'findBug',
      error: error.message || 'Failed to analyze bugs',
      message: `Failed to analyze bugs: ${error.message || 'Unknown error'}`
    };
  }
}

/**
 * Extract structured bug information from AI analysis
 */
function extractBugsFromAnalysis(analysis, fileContent) {
  const bugs = [];
  const lines = fileContent.split('\n');
  
  // Look for numbered lists or line references
  const bugPatterns = [
    /(\d+)\.\s*(.+?)(?:\n|$)/g, // Numbered list items
    /line\s+(\d+)[:;]\s*(.+?)(?:\n|$)/gi, // "Line X: description"
    /at\s+line\s+(\d+)[:;]\s*(.+?)(?:\n|$)/gi // "At line X: description"
  ];
  
  for (const pattern of bugPatterns) {
    let match;
    while ((match = pattern.exec(analysis)) !== null) {
      const lineNum = parseInt(match[1]);
      const description = match[2]?.trim();
      
      if (lineNum > 0 && lineNum <= lines.length && description) {
        bugs.push({
          line: lineNum,
          description: description,
          code: lines[lineNum - 1]?.trim() || ''
        });
      }
    }
  }
  
  // If no structured bugs found but analysis mentions bugs, create a summary
  if (bugs.length === 0 && /bug|error|issue|problem|flaw/i.test(analysis)) {
    // Try to extract general issues
    const issueMatches = analysis.match(/(?:bug|error|issue|problem|flaw)[^.]*\./gi);
    if (issueMatches) {
      issueMatches.slice(0, 5).forEach((issue, idx) => {
        bugs.push({
          line: null,
          description: issue.trim(),
          code: null
        });
      });
    }
  }
  
  return bugs.slice(0, 20); // Limit to 20 bugs
}

