import { parseTraceback } from '../utils/parseTrace.js';
import { retrieveRelevantCode } from '../rag/retriever.js';
import { callAI } from '../utils/ai.js';
import fs from 'fs/promises';
import { logger } from '../utils/logger.js';

/**
 * Find and explain bugs from traceback
 */
export async function findBug(traceback) {
  try {
    // Parse traceback
    const parsed = parseTraceback(traceback);
    
    if (parsed.stack.length === 0) {
      return {
        error: parsed.error,
        analysis: 'Could not parse stack trace. Please provide a valid error traceback.',
        suggestions: []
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
    if (errorFile && await fs.access(errorFile).then(() => true).catch(() => false)) {
      try {
        errorFileContent = await fs.readFile(errorFile, 'utf-8');
      } catch (error) {
        logger.warn(`Could not read error file ${errorFile}:`, error);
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
    
    const prompt = `You are a debugging assistant. Analyze this error and provide a root cause analysis and fix suggestions.

Error message: ${parsed.error}

Stack trace:
\`\`\`
${parsed.stack.map(s => s.raw || `${s.file}:${s.line}`).join('\n')}
\`\`\`

${contextParts.length > 0 ? `Context:\n${contextParts.join('\n\n---\n\n')}\n\n` : ''}

Provide:
1. Root cause analysis - what is likely causing this error?
2. Specific fix suggestions with code examples
3. Prevention strategies
4. Related code that might need attention

Format your response in clear markdown with sections.`;

    const analysis = await callAI(prompt);
    
    return {
      error: parsed.error,
      stack: parsed.stack,
      rootCause: analysis,
      suggestions: extractSuggestions(analysis),
      relevantFiles: relevantSnippets.map(s => s.file)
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


