import fs from 'fs/promises';
import { retrieveRelevantCode } from '../rag/retriever.js';
import { callAI } from '../utils/ai.js';
import { logger } from '../utils/logger.js';

/**
 * Explain code in natural language using AI and RAG
 */
export async function explainCode(filePath, query = null) {
  try {
    const code = await fs.readFile(filePath, 'utf-8');
    
    // Retrieve relevant context using RAG
    const searchQuery = query || `Explain the code in ${filePath}`;
    const relevantSnippets = await retrieveRelevantCode(searchQuery, 3);
    
    // Build context for AI
    const context = relevantSnippets.map(s => 
      `File: ${s.file}\nLines ${s.lines.start}-${s.lines.end}:\n${s.code}`
    ).join('\n\n---\n\n');
    
    const prompt = `You are a code explanation assistant. Explain the following code in clear, natural language.

${context ? `Relevant context:\n${context}\n\n---\n\n` : ''}Code to explain (${filePath}):
\`\`\`
${code}
\`\`\`

Provide a comprehensive explanation covering:
1. What this code does
2. Key functions and their purposes
3. Data flow and logic
4. Important patterns or design decisions
5. Potential improvements or considerations

Format your response in clear, structured markdown.`;

    const explanation = await callAI(prompt);
    
    return {
      file: filePath,
      explanation,
      context: relevantSnippets.map(s => ({
        file: s.file,
        lines: s.lines,
        relevance: s.relevance
      }))
    };
  } catch (error) {
    logger.error(`Error explaining code ${filePath}:`, error);
    throw new Error(`Failed to explain code: ${error.message}`);
  }
}


