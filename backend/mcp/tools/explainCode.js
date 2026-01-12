import fs from 'fs/promises';
import path from 'path';
import { resolveProjectPath, validateFile, readFileContent } from '../utils/fileUtils.js';
import { hybridSearch } from '../rag/hybridSearch.js';
import { callAI } from '../utils/ai.js';
import { logger } from '../utils/logger.js';
import { config } from '../config.js';
import { enforceGrounding, validateContextGrounding } from '../utils/grounding.js';

/**
 * Explain code in natural language using AI and RAG
 * Fully grounded, no hallucination, strict file validation
 */
export async function explainCode(filePath, query = null) {
  let resolvedPath = null;
  
  try {
    logger.info(`[explainCode] Processing request for: ${filePath}`);
    
    // Resolve project path with intelligent search
    const pathResult = await resolveProjectPath(filePath);
    
    if (!pathResult.success) {
      logger.error(`[explainCode] File not found: ${filePath}`);
      return {
        success: false,
        tool: 'explainCode',
        error: 'File not found',
        message: pathResult.message || 'File not found',
        details: `Searched paths: ${pathResult.searchedPaths?.join(', ') || 'none'}`,
        searchedPaths: pathResult.searchedPaths || [],
        data: null
      };
    }
    
    resolvedPath = pathResult.path;
    logger.info(`[explainCode] Resolved path: ${resolvedPath}`);
    
    if (pathResult.warning) {
      logger.warn(`[explainCode] ${pathResult.warning}`);
    }
    
    // Validate file exists and is readable
    await validateFile(resolvedPath);
    
    // B. Always retrieve the real file contents
    const fileContent = await readFileContent(resolvedPath);
    
    if (!fileContent || fileContent.trim().length === 0) {
      throw new Error(`File is empty: ${resolvedPath}`);
    }
    
    // Validate file size (should already be checked in validateFile, but double-check)
    if (fileContent.length > 200 * 1024) {
      throw new Error(`File too large to analyze (${Math.round(fileContent.length / 1024)} KB). Maximum size: 200 KB`);
    }
    
    // C. Integrate RAG properly
    const searchQuery = query || `Explain the code in ${path.basename(resolvedPath)}`;
    
    // Embed file content and retrieve similar chunks
    let relatedContext = [];
    try {
      // Use hybrid search with similarity threshold
      const retrievedChunks = await hybridSearch(searchQuery, config.rag.topK);
      
      // Filter out the file itself from context (we already have it)
      // Also filter by minimum similarity score
      relatedContext = retrievedChunks
        .filter(chunk => {
          const isDifferentFile = chunk.file !== resolvedPath;
          const hasGoodScore = (chunk.score || chunk.relevance || 0) >= 0.42;
          return isDifferentFile && hasGoodScore;
        })
        .map(chunk => ({
          path: chunk.file,
          score: chunk.score || chunk.relevance || 0,
          content: chunk.code,
          lines: chunk.lines || { start: 0, end: 0 }
        }));
      
      logger.info(`Retrieved ${relatedContext.length} relevant context chunks (threshold: 0.42)`);
    } catch (ragError) {
      logger.warn('RAG retrieval failed, continuing without context:', ragError.message);
      relatedContext = [];
    }
    
    // D. Enforce context-grounded AI output
    const systemPrompt = `STRICT GROUNDING MODE:
You are a professional senior software engineer specializing in code analysis.
You may ONLY use the provided context and file content to answer.
If you don't have enough context, reply exactly:
"I do not have enough context to answer accurately."

CRITICAL RULES:
- Never hallucinate
- Never guess
- Never invent details or technologies
- Never mention SQL, images, Mongo, hardware, or other technologies unless explicitly present in the code
- Base explanations ONLY on the provided code and context
- If something is unclear, state "I do not have enough context" rather than guessing
- Cite file paths and line numbers when referencing related code
- Keep explanations concise, technical, and grounded in actual code
- Do not fabricate functions, classes, or dependencies not shown in the code`;

    // Build context string for prompt
    const contextString = relatedContext.length > 0
      ? relatedContext.map(ctx => 
          `File: ${ctx.path}\nLines ${ctx.lines.start}-${ctx.lines.end}:\n\`\`\`\n${ctx.content}\n\`\`\``
        ).join('\n\n---\n\n')
      : 'No additional relevant context found.';

    const userPrompt = `${query ? `## User Query:\n${query}\n\n` : ''}## Relevant Context from Repository:\n${contextString}\n\n---\n\n## Code to Explain:\n**File:** \`${resolvedPath}\`\n\n\`\`\`\n${fileContent}\n\`\`\`\n\n## Instructions:\nProvide a structured explanation covering:\n1. **Purpose**: What this code does (based ONLY on the code itself)\n2. **Key Components**: Functions, classes, or modules and their roles (only if present in code)\n3. **Data Flow**: How data moves through the code (only if visible)\n4. **Dependencies**: What this code depends on (only if visible in context or imports)\n5. **Design Patterns**: Observable patterns or architectural decisions (only if clearly present)\n\n**CRITICAL**: If information is missing, reply exactly: "I do not have enough context to answer accurately."\n\nFormat in clear markdown.`;

    // Call AI with strict temperature
    let aiResponse = '';
    try {
      aiResponse = await callAI(userPrompt, {
        systemPrompt,
        temperature: 0.2, // Very low for deterministic output
        maxTokens: 2000
      });
    } catch (aiError) {
      logger.error('AI call failed:', aiError);
      throw new Error(`AI analysis failed: ${aiError.message}`);
    }
    
    // E. Validate grounding before returning
    if (!enforceGrounding(aiResponse)) {
      logger.error('Hallucinated response detected, rejecting');
      throw new Error('Model attempted an ungrounded or hallucinated response. Please try again.');
    }
    
    // Additional validation
    if (!validateContextGrounding(aiResponse, relatedContext)) {
      logger.warn('Response may not be fully grounded in context');
      // Don't throw, but log warning
    }
    
    // F. Output structure - standardized format with explanation
    return {
      success: true,
      tool: 'explainCode',
      explanation: aiResponse.trim(), // Full AI-generated explanation
      filePath: resolvedPath,
      ragContext: relatedContext.map(ctx => ({
        path: ctx.path,
        score: ctx.score,
        content: ctx.content.substring(0, 500), // Limit content length for response
        lines: ctx.lines
      })),
      metadata: {
        fileSize: fileContent.length,
        linesOfCode: fileContent.split('\n').length,
        contextChunks: relatedContext.length,
        query: query || null
      }
    };
    
  } catch (error) {
    logger.error(`[explainCode] Error explaining code ${filePath}:`, error);
    logger.error(`[explainCode] Resolved path was: ${resolvedPath || 'not resolved'}`);
    
    // Return structured error
    return {
      success: false,
      tool: 'explainCode',
      error: error.message || 'Failed to explain code',
      message: error.message || 'Failed to explain code',
      details: `File: ${resolvedPath || filePath}`,
      data: null
    };
  }
}
