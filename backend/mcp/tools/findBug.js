import { parseTraceback } from '../utils/parseTrace.js';
import { retrieveRelevantCode } from '../rag/retriever.js';
import { callAI } from '../utils/ai.js';
import { resolveProjectPath, readFileContent } from '../utils/fileUtils.js';
import { enforceGrounding } from '../utils/grounding.js';
import { logger } from '../utils/logger.js';

/**
 * Find and explain bugs from traceback
 */
export async function findBug(traceback) {
  try {
    // Parse traceback
    const parsed = parseTraceback(traceback);
    const hasStack = parsed.stack.length > 0;
    const recognizedError =
      /TypeError|ReferenceError|SyntaxError|RangeError|Error/i.test(parsed.error) ||
      parsed.stack.some((frame) => frame.file && frame.line);

    if (!hasStack || !recognizedError) {
      return {
        error: parsed.error,
        stack: [],
        structured: false,
        message:
          'DevInsight did not detect a valid error or traceback. Please paste the exact stack trace for accurate debugging.'
      };
    }
    
    // Get the most relevant file from stack
    const primaryError = parsed.stack[0];
    const errorFile = primaryError.file;
    
    // Retrieve relevant code snippets
    const relevantSnippets = await retrieveRelevantCode(
      `Error: ${parsed.error}. File: ${errorFile} line ${primaryError.line}`,
      5
    );
    
    // Read the error file if it exists
    let errorFileContent = null;
    if (errorFile) {
      try {
        logger.info(`[findBug] Attempting to resolve error file: ${errorFile}`);
        const pathResult = await resolveProjectPath(errorFile);
        if (pathResult.success) {
          logger.info(`[findBug] Resolved error file: ${pathResult.path}`);
          errorFileContent = await readFileContent(pathResult.path);
        } else {
          logger.warn(`[findBug] Could not resolve error file ${errorFile}: ${pathResult.message}`);
        }
      } catch (error) {
        logger.warn(`[findBug] Could not read error file ${errorFile}:`, error.message);
      }
    }
    
    // Build context for AI
    const contextParts = [];
    
    if (errorFileContent) {
      const lines = errorFileContent.split('\n');
      const startLine = Math.max(0, primaryError.line - 10);
      const endLine = Math.min(lines.length, primaryError.line + 10);
      contextParts.push(`Error file (${errorFile}) around line ${primaryError.line}:\n\`\`\`\n${lines.slice(startLine, endLine).join('\n')}\n\`\`\``);
    }
    
    if (relevantSnippets.length > 0) {
      contextParts.push('Relevant code snippets:\n' + relevantSnippets.map(s => 
        `File: ${s.file}\nLines ${s.lines.start}-${s.lines.end}:\n\`\`\`\n${s.code}\n\`\`\``
      ).join('\n\n---\n\n'));
    }
    
    const systemPrompt = `STRICT GROUNDING MODE:
You are a professional debugging engineer.
You may ONLY use the provided stack trace and code context to answer.
If you don't have enough context, reply exactly:
"I do not have enough context to answer accurately."

CRITICAL RULES:
- Never hallucinate
- Never guess
- Never invent error causes or solutions not supported by the evidence
- Never mention SQL, images, Mongo, hardware, or other technologies unless explicitly present in the code
- If the error location cannot be determined from the traceback, state this clearly
- Always reference specific file paths and line numbers from the stack trace`;

    const userPrompt = `## Error Analysis Request

**Error Message:**
\`\`\`
${parsed.error}
\`\`\`

**Stack Trace:**
\`\`\`
${parsed.stack.map(s => s.raw || `${s.file}:${s.line}`).join('\n')}
\`\`\`

${contextParts.length > 0 ? `## Code Context:\n${contextParts.join('\n\n---\n\n')}\n\n` : ''}## Instructions:
Provide a structured analysis:

1. **Error Type & Location**: Identify the error type and the exact file:line from the stack trace
2. **Root Cause**: What is causing this error based on the code context provided
3. **Fix Suggestions**: Specific, actionable fixes with code examples (only if code context is available)
4. **Prevention**: How to avoid similar errors in the future

**Rules:**
- Base analysis ONLY on the stack trace and provided code context
- If insufficient context, state "Cannot determine root cause without more code context"
- Reference specific files and line numbers from the stack trace
- Do not suggest fixes that require code not shown in context
- Format in clear markdown with code blocks where appropriate`;

    const analysis = await callAI(userPrompt, {
      systemPrompt,
      temperature: 0.2,
      maxTokens: 2000
    });
    
    // Validate grounding
    if (!enforceGrounding(analysis)) {
      logger.error('Hallucinated response detected in findBug, rejecting');
      throw new Error('Model attempted an ungrounded or hallucinated response. Please try again.');
    }
    
    return {
      success: true,
      tool: 'findBug',
      explanation: analysis, // Full AI-generated bug analysis
      error: parsed.error,
      stack: parsed.stack,
      rootCause: analysis,
      suggestions: extractSuggestions(analysis),
      relevantFiles: relevantSnippets.map(s => s.file),
      structured: true,
      errorType: parsed.error?.split(':')?.[0] || null,
      filePath: primaryError.file || null,
      lineNumber: primaryError.line || null,
      contextLines: contextParts.length > 0 ? contextParts.join('\n\n---\n\n') : null
    };
  } catch (error) {
    logger.error('Error finding bug:', error);
    throw new Error(`Failed to analyze bug: ${error.message}`);
  }
}

/**
 * Extract actionable suggestions from AI response
 */
function extractSuggestions(analysis) {
  const suggestions = [];
  const lines = analysis.split('\n');
  
  let currentSuggestion = null;
  for (const line of lines) {
    if (line.match(/^\d+\./)) {
      if (currentSuggestion) {
        suggestions.push(currentSuggestion);
      }
      currentSuggestion = { text: line.replace(/^\d+\.\s*/, ''), code: null };
    } else if (line.includes('```')) {
      // Code block
    } else if (currentSuggestion) {
      currentSuggestion.text += ' ' + line.trim();
    }
  }
  
  if (currentSuggestion) {
    suggestions.push(currentSuggestion);
  }
  
  return suggestions.slice(0, 5);
}



