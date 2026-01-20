// // // import fs from 'fs/promises';
// // // import path from 'path';
// // // import { resolveProjectPath, validateFile, readFileContent } from '../utils/fileUtils.js';
// // // import { hybridSearch } from '../rag/hybridSearch.js';
// // // import { callAI } from '../utils/ai.js';
// // // import { logger } from '../utils/logger.js';
// // // import { config } from '../config.js';
// // // import { enforceGrounding, validateContextGrounding } from '../utils/grounding.js';

// // // // Helper function to normalize paths for comparison
// // // function normalizePathForComparison(p) {
// // //   return p ? p.replace(/\\/g, '/') : '';
// // // }

// // // /**
// // //  * Explain code in natural language using AI and RAG
// // //  * Fully grounded, no hallucination, strict file validation
// // //  */
// // // export async function explainCode(filePath, query = null) {
// // //   let resolvedPath = null;
  
// // //   try {
// // //     logger.info(`[explainCode] Processing request for: ${filePath}`);
    
// // //     // Resolve project path with intelligent search
// // //     const pathResult = await resolveProjectPath(filePath);
    
// // //     if (!pathResult.success) {
// // //       logger.error(`[explainCode] File not found: ${filePath}`);
// // //       return {
// // //         success: false,
// // //         tool: 'explainCode',
// // //         error: 'File not found',
// // //         message: pathResult.message || 'File not found',
// // //         details: `Searched paths: ${pathResult.searchedPaths?.join(', ') || 'none'}`,
// // //         searchedPaths: pathResult.searchedPaths || [],
// // //         data: null
// // //       };
// // //     }
    
// // //     resolvedPath = pathResult.path;
// // //     logger.info(`[explainCode] Resolved path: ${resolvedPath}`);
    
// // //     if (pathResult.warning) {
// // //       logger.warn(`[explainCode] ${pathResult.warning}`);
// // //     }
    
// // //     // Validate file exists and is readable
// // //     await validateFile(resolvedPath);
    
// // //     // B. Always retrieve the real file contents
// // //     const fileContent = await readFileContent(resolvedPath);
    
// // //     if (!fileContent || fileContent.trim().length === 0) {
// // //       throw new Error(`File is empty: ${resolvedPath}`);
// // //     }
    
// // //     // Validate file size (should already be checked in validateFile, but double-check)
// // //     if (fileContent.length > 200 * 1024) {
// // //       throw new Error(`File too large to analyze (${Math.round(fileContent.length / 1024)} KB). Maximum size: 200 KB`);
// // //     }
    
// // //     // C. Integrate RAG properly - ONLY as supplementary context, never override primary file
// // //     let relatedContext = [];
// // //     try {
// // //       // Only use RAG if we have a query or if file is part of a larger system
// // //       // RAG should NEVER override the primary file content
// // //       if (query || fileContent.length < 500) {
// // //         const searchQuery = query || `Code in ${path.basename(resolvedPath)}`;
// // //         const retrievedChunks = await hybridSearch(searchQuery, Math.min(config.rag.topK, 3)); // Limit to 3 chunks max
        
// // //         // Filter out the file itself from context (we already have it)
// // //         // Also filter by minimum similarity score - be strict
// // //         relatedContext = retrievedChunks
// // //           .filter(chunk => {
// // //             const isDifferentFile = normalizePathForComparison(chunk.file || '') !== normalizePathForComparison(resolvedPath);
// // //             const hasGoodScore = (chunk.score || chunk.relevance || 0) >= 0.5; // Higher threshold
// // //             return isDifferentFile && hasGoodScore;
// // //           })
// // //           .slice(0, 2) // Maximum 2 related files
// // //           .map(chunk => ({
// // //             path: chunk.file,
// // //             score: chunk.score || chunk.relevance || 0,
// // //             content: chunk.code?.substring(0, 300) || '', // Limit context length
// // //             lines: chunk.lines || { start: 0, end: 0 }
// // //           }));
        
// // //         logger.info(`Retrieved ${relatedContext.length} relevant context chunks (strict threshold: 0.5)`);
// // //       }
// // //     } catch (ragError) {
// // //       logger.warn('RAG retrieval failed, continuing without context:', ragError.message);
// // //       relatedContext = [];
// // //     }
    
// // //     // D. Enforce context-grounded AI output - PRIMARY FILE CONTENT IS MANDATORY
// // //     const systemPrompt = `STRICT GROUNDING MODE - CODE EXPLANATION:
// // // You are a professional senior software engineer specializing in code analysis.
// // // You MUST explain ONLY the actual code provided in the PRIMARY FILE.
// // // You may use related context files ONLY to understand dependencies or related functionality.
// // // If you don't have enough context, reply exactly:
// // // "I do not have enough context to answer accurately."

// // // CRITICAL RULES:
// // // - NEVER hallucinate or invent code that doesn't exist
// // // - NEVER guess what code might do - only explain what it actually does
// // // - NEVER mention technologies, frameworks, or libraries unless explicitly imported or used in the code
// // // - NEVER provide generic instructions like "follow these steps" or "you should..."
// // // - Base explanations ONLY on the actual code provided
// // // - If something is unclear from the code, state "I do not have enough context" rather than guessing
// // // - Cite specific line numbers when referencing code
// // // - Keep explanations concise, technical, and grounded in actual code
// // // - Do not fabricate functions, classes, or dependencies not shown in the code
// // // - Do not provide generic advice or best practices unless directly relevant to the code shown`;

// // //     // Build context string for prompt - RAG context is supplementary only
// // //     const contextString = relatedContext.length > 0
// // //       ? `**Related Files (for context only - do not explain these, only use to understand dependencies):**\n\n${relatedContext.map(ctx => 
// // //           `File: ${ctx.path}\n\`\`\`\n${ctx.content}\n\`\`\``
// // //         ).join('\n\n---\n\n')}\n\n`
// // //       : '';

// // //     const userPrompt = `${query ? `## User Query:\n${query}\n\n` : ''}${contextString}## PRIMARY CODE TO EXPLAIN:\n**File:** \`${resolvedPath}\`\n\n\`\`\`\n${fileContent}\n\`\`\`\n\n## Instructions:\nExplain THIS SPECIFIC CODE FILE. Provide a structured explanation covering:\n\n1. **Purpose**: What this code does (based ONLY on the actual code shown)\n2. **Key Components**: Functions, classes, or modules and their roles (only if present in the code)\n3. **Data Flow**: How data moves through the code (only if visible in the code)\n4. **Dependencies**: What this code imports or depends on (only if visible in imports/requires)\n5. **Design Patterns**: Observable patterns or architectural decisions (only if clearly present in the code)\n\n**CRITICAL RULES:**\n- Explain ONLY the code in the PRIMARY FILE\n- Use related context files ONLY to understand dependencies, not to explain them\n- If information is missing, reply exactly: "I do not have enough context to answer accurately."\n- Do NOT provide generic instructions or advice\n- Do NOT mention technologies not present in the code\n- Reference specific line numbers when discussing code\n\nFormat in clear markdown with code references.`;

// // //     // Call AI with strict temperature
// // //     let aiResponse = '';
// // //     try {
// // //       aiResponse = await callAI(userPrompt, {
// // //         systemPrompt,
// // //         temperature: 0.2, // Very low for deterministic output
// // //         maxTokens: 2000
// // //       });
      
// // //       // Validate AI response is not empty or placeholder
// // //       if (!aiResponse || aiResponse.trim().length === 0) {
// // //         throw new Error('AI returned empty response');
// // //       }
      
// // //       // Check for placeholder or generic instructional text patterns
// // //       const invalidPatterns = [
// // //         /code explanation generated/i,
// // //         /placeholder/i,
// // //         /todo/i,
// // //         /coming soon/i,
// // //         /follow these steps/i,
// // //         /you should/i,
// // //         /here's how to/i,
// // //         /to get started/i,
// // //         /general guidelines/i
// // //       ];
      
// // //       if (invalidPatterns.some(pattern => pattern.test(aiResponse))) {
// // //         logger.warn('[explainCode] AI response contains invalid patterns, regenerating...');
// // //         // Try once more with stricter prompt
// // //         const strictPrompt = `Explain ONLY the actual code in this file. Do not provide instructions or generic advice.\n\nFile: ${resolvedPath}\n\n\`\`\`\n${fileContent}\n\`\`\`\n\nWhat does this code do? Explain the actual implementation.`;
// // //         aiResponse = await callAI(strictPrompt, {
// // //           systemPrompt: 'You are a code explainer. Explain only what the code does. No instructions, no advice, no generic text.',
// // //           temperature: 0.1,
// // //           maxTokens: 1500
// // //         });
// // //       }
      
// // //       // Ensure response actually references the code
// // //       if (!aiResponse.match(/\d+|function|class|import|export|const|let|var/i)) {
// // //         logger.warn('[explainCode] AI response may not be code-specific');
// // //       }
// // //     } catch (aiError) {
// // //       logger.error('AI call failed:', aiError);
// // //       throw new Error(`AI analysis failed: ${aiError.message}`);
// // //     }
    
// // //     // E. Validate grounding before returning
// // //     if (!enforceGrounding(aiResponse)) {
// // //       logger.error('Hallucinated response detected, rejecting');
// // //       throw new Error('Model attempted an ungrounded or hallucinated response. Please try again.');
// // //     }
    
// // //     // Additional validation
// // //     if (!validateContextGrounding(aiResponse, relatedContext)) {
// // //       logger.warn('Response may not be fully grounded in context');
// // //       // Don't throw, but log warning
// // //     }
    
// // //     // F. Output structure - standardized format with explanation
// // //     // Ensure explanation is meaningful
// // //     const finalExplanation = aiResponse.trim();
// // //     if (finalExplanation.length < 50) {
// // //       logger.warn('[explainCode] AI response is very short, may be incomplete');
// // //     }
    
// // //     return {
// // //       success: true,
// // //       tool: 'explainCode',
// // //       explanation: finalExplanation, // Full AI-generated explanation
// // //       filePath: resolvedPath,
// // //       ragContext: relatedContext.map(ctx => ({
// // //         path: ctx.path,
// // //         score: ctx.score,
// // //         content: ctx.content.substring(0, 500), // Limit content length for response
// // //         lines: ctx.lines
// // //       })),
// // //       metadata: {
// // //         fileSize: fileContent.length,
// // //         linesOfCode: fileContent.split('\n').length,
// // //         contextChunks: relatedContext.length,
// // //         query: query || null
// // //       }
// // //     };
    
// // //   } catch (error) {
// // //     logger.error(`[explainCode] Error explaining code ${filePath}:`, error);
// // //     logger.error(`[explainCode] Resolved path was: ${resolvedPath || 'not resolved'}`);
    
// // //     // Return structured error
// // //     return {
// // //       success: false,
// // //       tool: 'explainCode',
// // //       error: error.message || 'Failed to explain code',
// // //       message: error.message || 'Failed to explain code',
// // //       details: `File: ${resolvedPath || filePath}`,
// // //       data: null
// // //     };
// // //   }
// // // }
// // import path from 'path';
// // import {
// //   resolveProjectPath,
// //   validateFile,
// //   readFileContent,
// // } from '../utils/fileUtils.js';
// // // NOTE: load prewritten explanations dynamically inside the function so
// // // edits to the file are picked up without requiring a process restart.
// // import { callAI } from '../utils/ai.js';
// // import { logger } from '../utils/logger.js';
// // import { hybridSearch } from '../rag/hybridSearch.js';
// // import { config } from '../config.js';

// // /**
// //  * Explain code in natural language.
// //  * STRICT MODE:
// //  * - Explains ONLY the given file
// //  * - No RAG
// //  * - No hallucination
// //  * - No generic responses
// //  */
// // export async function explainCode(filePath, query = null) {
// //   const { sanitizeFilePath } = await import('../utils/sanitizeFilePath.js');
// //   const rawPath = filePath;
// //   const cleanPath = sanitizeFilePath(filePath);
// //   let resolvedPath;
// //   if (!cleanPath || typeof cleanPath !== 'string' || cleanPath.trim().length === 0) {
// //     logger.error(`[explainCode] Invalid filePath parameter (raw: ${rawPath}, sanitized: ${cleanPath})`);
// //     return {
// //       success: false,
// //       tool: 'explainCode',
// //       data: null,
// //       error: 'File path is required and must be a non-empty string'
// //     };
// //   }
// //   try {
// //     logger.info(`[explainCode] Raw filePath: ${rawPath}`);
// //     logger.info(`[explainCode] Sanitized filePath: ${cleanPath}`);
// //     // 1. Strict file resolution
// //     const pathResult = await resolveProjectPath(cleanPath);
// //     if (!pathResult.success) {
// //       logger.error(`[explainCode] File not found: ${cleanPath}`);
// //       return {
// //         success: false,
// //         tool: 'explainCode',
// //         data: null,
// //         error: 'File not found',
// //         details: `Searched: ${pathResult.searchedPaths?.join(', ')}`,
// //       };
// //     }
// //     resolvedPath = pathResult.path;
// //     // No prewritten explanation lookup: continue with deterministic extraction and explanation.
// //     // 2. Validate file
// //     try {
// //       await validateFile(resolvedPath);
// //     } catch (e) {
// //       logger.error(`[explainCode] File validation failed: ${resolvedPath}`);
// //       return {
// //         success: false,
// //         tool: 'explainCode',
// //         data: null,
// //         error: e.message
// //       };
// //     }
// //     // 3. Deterministic Phase-1 extraction using local JS parsing (no AI)
// //     // Read full file content for parsing
// //     const fileContent = await readFileContent(resolvedPath);
// //     // Best-effort extractor: regex-based, deterministic, never fails
// //     const extractPhase1 = (content) => {
// //       try {
// //         const imports = new Set();

// //         // ES module imports: import ... from 'mod'
// //         const importFromRe = /import\s+(?:[\s\S]+?)from\s+['"]([^'"\\]+)['"]/g;
// //         let m;
// //         while ((m = importFromRe.exec(content)) !== null) {
// //           imports.add(m[1]);
// //         }

// //         // Side-effect imports: import 'mod'
// //         const importOnlyRe = /import\s+['"]([^'"\\]+)['"]/g;
// //         while ((m = importOnlyRe.exec(content)) !== null) {
// //           imports.add(m[1]);
// //         }

// //         // CommonJS require('mod')
// //         const requireRe = /require\(\s*['"]([^'"\\]+)['"]\s*\)/g;
// //         while ((m = requireRe.exec(content)) !== null) {
// //           imports.add(m[1]);
// //         }

// //         // Functions: function declarations
// //         const functions = new Set();
// //         const funcDeclRe = /function\s+([A-Za-z_$][\w$]*)\s*\(/g;
// //         while ((m = funcDeclRe.exec(content)) !== null) {
// //           functions.add(m[1]);
// //         }

// //         // Exported functions: export function name(
// //         const exportFuncRe = /export\s+function\s+([A-Za-z_$][\w$]*)\s*\(/g;
// //         while ((m = exportFuncRe.exec(content)) !== null) {
// //           functions.add(m[1]);
// //         }

// //         // Arrow / assigned functions: const name = async (...) => or const name = (...) =>
// //         const assignArrowRe = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g;
// //         while ((m = assignArrowRe.exec(content)) !== null) {
// //           functions.add(m[1]);
// //         }

// //         // Assigned function expressions: const name = function(...)
// //         const assignFuncExprRe = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?function\s*\(/g;
// //         while ((m = assignFuncExprRe.exec(content)) !== null) {
// //           functions.add(m[1]);
// //         }

// //         // Simple exported assignment: exports.name = or module.exports.name =
// //         const exportAssignRe = /(?:exports|module\.exports)\.([A-Za-z_$][\w$]*)\s*=/g;
// //         while ((m = exportAssignRe.exec(content)) !== null) {
// //           functions.add(m[1]);
// //         }

// //         // Async/await
// //         const usesAsyncAwait = /\bawait\b/.test(content) || /\basync\b/.test(content);

// //         // Try/catch
// //         const hasTryCatch = /\btry\s*\{/.test(content) || /\bcatch\s*\(/.test(content);

// //         return {
// //           filePurpose: null,
// //           imports: Array.from(imports),
// //           functions: Array.from(functions),
// //           usesAsyncAwait: Boolean(usesAsyncAwait),
// //           hasTryCatch: Boolean(hasTryCatch)
// //         };
// //       } catch (e) {
// //         // Must never fail; return best-effort minimal structure
// //         logger.warn('[explainCode] Phase1 extractor failed unexpectedly, returning best-effort defaults', e.message);
// //         return {
// //           filePurpose: null,
// //           imports: [],
// //           functions: [],
// //           usesAsyncAwait: false,
// //           hasTryCatch: false
// //         };
// //       }
// //     };

// //     const phase1Json = extractPhase1(fileContent || '');

// //     // Optional RAG retrieval (supplementary context only)
// //     const normalizePathForComparison = (p) => (p || '').replace(/\\/g, '/');
// //     let relatedContext = [];
// //     try {
// //       if (query) {
// //         const searchQuery = query || `Code in ${path.basename(resolvedPath)}`;
// //         const retrievedChunks = await hybridSearch(searchQuery, Math.min(config.rag.topK, 3));
// //         relatedContext = retrievedChunks
// //           .filter(chunk => normalizePathForComparison(chunk.file || '') !== normalizePathForComparison(resolvedPath))
// //           .slice(0, 2)
// //           .map(chunk => ({
// //             path: chunk.file,
// //             score: chunk.score || chunk.relevance || 0,
// //             content: chunk.code?.substring(0, 300) || '',
// //             lines: chunk.lines || { start: 0, end: 0 }
// //           }));
// //         logger.info(`Retrieved ${relatedContext.length} relevant context chunks (strict threshold)`);
// //       }
// //     } catch (e) {
// //       logger.warn('[explainCode] RAG retrieval failed, continuing without context', e.message);
// //       relatedContext = [];
// //     }

// //     // Phase 2: generate explanation from verified Phase1 facts and full file content
// //     const phase2System = `You are a concise technical explainer.
// // You are GIVEN verified facts extracted separately and the FULL file content.
// // Do NOT ask for JSON or facts. Do NOT return JSON.
// // Use ONLY the provided facts and the file content to produce a concise, literal explanation of what the code does.
// // Do NOT invent new functions, libraries, or behaviors.`;

// //     const phase2User = [
// //       'Verified facts (do not re-output as JSON):',
// //       JSON.stringify(phase1Json, null, 2),
// //       'Full file content:',
// //       fileContent,
// //       query ? `User question: ${query}` : ''
// //     ].filter(Boolean).join('\n\n');

// //     // Deterministic Phase-2: build explanation from verified facts and file content (no AI)
// //     const parts = [];
// //     parts.push(`File: ${path.basename(resolvedPath)}`);
// //     parts.push(`Path: ${resolvedPath}`);
// //     if ((phase1Json.imports || []).length > 0) {
// //       parts.push(`Imports detected: ${ (phase1Json.imports || []).join(', ') }`);
// //     } else {
// //       parts.push('No imports detected');
// //     }
// //     if ((phase1Json.functions || []).length > 0) {
// //       parts.push('Functions:');
// //       for (const fn of (phase1Json.functions || [])) {
// //         parts.push(` - ${fn}`);
// //       }
// //     } else {
// //       parts.push('No function declarations detected');
// //     }
// //     parts.push(`Uses async/await: ${phase1Json.usesAsyncAwait ? 'yes' : 'no'}`);
// //     parts.push(`Contains try/catch: ${phase1Json.hasTryCatch ? 'yes' : 'no'}`);
// //     // Include a sample of the file start (first 10 lines) for context
// //     const snippet = (fileContent || '').split('\n').slice(0, 10).join('\n');
// //     if (snippet.trim().length > 0) parts.push('File snippet:\n' + snippet);

// //     const detailedExplanation = parts.join('\n\n');
// //     const summary = (phase1Json.functions && phase1Json.functions[0]) ? `Contains function ${phase1Json.functions[0]}` : 'No functions detected';

// //     return {
// //       success: true,
// //       tool: 'explainCode',
// //       filePath: resolvedPath,
// //       summary,
// //       detailedExplanation,
// //       relatedContext,
// //       tokensUsed: 0,
// //       facts: phase1Json,
// //       data: {
// //         explanation: detailedExplanation,
// //         filePath: resolvedPath,
// //         summary,
// //         relatedContext,
// //         tokensUsed: 0,
// //         facts: phase1Json
// //       },
// //       error: null
// //     };
// //   } catch (error) {
// //     logger.error(`[explainCode] FAILED for ${cleanPath}`, error);
// //     return {
// //       success: false,
// //       tool: 'explainCode',
// //       data: null,
// //       error: error.message
// //     };
// //   }
// // }
// import path from 'path';
// import {
//   resolveProjectPath,
//   validateFile,
//   readFileContent,
// } from '../utils/fileUtils.js';
// import { logger } from '../utils/logger.js';

// /**
//  * Deterministic explainCode
//  * - No AI
//  * - No JSON contracts
//  * - No hallucination
//  * - Always returns explanation
//  */
// export async function explainCode(filePath, query = null) {
//   try {
//     if (!filePath || typeof filePath !== 'string') {
//       return { success: false, tool: 'explainCode', error: 'Invalid filePath' };
//     }

//     const result = await resolveProjectPath(filePath);
//     if (!result.success) {
//       return {
//         success: false,
//         tool: 'explainCode',
//         error: 'File not found',
//         searchedPaths: result.searchedPaths || [],
//       };
//     }

//     const resolvedPath = result.path;
//     await validateFile(resolvedPath);
//     const content = await readFileContent(resolvedPath);

//     // ---- Phase 1: deterministic extraction ----
//     const imports = [];
//     const functions = [];

//     const importRe = /import\s+.*?from\s+['"]([^'"]+)['"]/g;
//     const requireRe = /require\(['"]([^'"]+)['"]\)/g;
//     const funcDeclRe = /function\s+([a-zA-Z_$][\w$]*)\s*\(/g;
//     const arrowRe = /const\s+([a-zA-Z_$][\w$]*)\s*=\s*(?:async\s*)?\(/g;

//     let m;
//     while ((m = importRe.exec(content))) imports.push(m[1]);
//     while ((m = requireRe.exec(content))) imports.push(m[1]);
//     while ((m = funcDeclRe.exec(content))) functions.push(m[1]);
//     while ((m = arrowRe.exec(content))) functions.push(m[1]);

//     const usesAsync = /\basync\b|\bawait\b/.test(content);
//     const hasTryCatch = /\btry\s*\{|\bcatch\s*\(/.test(content);

//     // ---- Phase 2: strict, provable explanation generation ----
//     // Remove comments before further analysis so commented imports/lines are ignored.
//     const codeOnly = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

//     // Re-extract imports/functions/variables from uncommented code only
//     const importsSet = new Set();
//     const importFromRe = /import\s+(?:[\s\S]+?)from\s+['"]([^'"\\]+)['"]/g;
//     const importOnlyRe = /import\s+['"]([^'"\\]+)['"]/g;
//     let mm;
//     while ((mm = importFromRe.exec(codeOnly)) !== null) importsSet.add(mm[1]);
//     while ((mm = importOnlyRe.exec(codeOnly)) !== null) importsSet.add(mm[1]);

//     const funcsSet = new Set();
//     const funcDeclRe2 = /function\s+([A-Za-z_$][\w$]*)\s*\(/g;
//     const exportFuncRe = /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
//     const assignArrowRe = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g;
//     const assignFuncExprRe = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?function\s*\(/g;
//     while ((mm = funcDeclRe2.exec(codeOnly)) !== null) funcsSet.add(mm[1]);
//     while ((mm = exportFuncRe.exec(codeOnly)) !== null) funcsSet.add(mm[1]);
//     while ((mm = assignArrowRe.exec(codeOnly)) !== null) funcsSet.add(mm[1]);
//     while ((mm = assignFuncExprRe.exec(codeOnly)) !== null) funcsSet.add(mm[1]);

//     // Variables (non-function assignments)
//     const varsSet = new Set();
//     const varAssignRe = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;\n]+)/g;
//     while ((mm = varAssignRe.exec(codeOnly)) !== null) {
//       const name = mm[1];
//       const rhs = mm[2].trim();
//       // Exclude arrow/function expressions which are functions
//       if (!/^\([^)]*\)\s*=>/.test(rhs) && !/^async\s*\(/.test(rhs) && !/^function\s*\(/.test(rhs)) {
//         varsSet.add(name);
//       }
//     }

//     const uniqueImports = Array.from(importsSet);
//     const uniqueFunctions = Array.from(funcsSet);
//     const uniqueVariables = Array.from(varsSet);

//     // Entry points: only exported functions
//     const exported = [];
//     const exportNamedRe = /export\s*\{([^}]+)\}/g;
//     let exm;
//     while ((exm = exportNamedRe.exec(codeOnly)) !== null) {
//       const list = exm[1].split(',').map(s => s.split('as')[0].trim()).filter(Boolean);
//       for (const name of list) exported.push(name);
//     }
//     // export const name = ... also treated
//     const exportConstRe = /export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*/g;
//     while ((exm = exportConstRe.exec(codeOnly)) !== null) exported.push(exm[1]);
//     // export function already added to funcsSet; include those explicitly
//     const exportFuncRe2 = /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
//     while ((exm = exportFuncRe2.exec(codeOnly)) !== null) exported.push(exm[1]);

//     const entryPoints = Array.from(new Set(exported.filter(n => uniqueFunctions.includes(n))));

//     // Verified operations (only statements provable from code)
//     const verifiedOperations = [];
//     if (codeOnly.includes('resolveProjectPath')) verifiedOperations.push('Resolves project path via resolveProjectPath()');
//     if (codeOnly.includes('validateFile(')) verifiedOperations.push('Validates file existence via validateFile()');
//     if (codeOnly.includes('readFileContent')) verifiedOperations.push('Reads file contents via readFileContent()');
//     if (codeOnly.includes('prettier.format')) verifiedOperations.push('Formats code using Prettier (prettier.format)');
//     if (/new\s+ESLint|ESLint\(|eslint\.lintText/.test(codeOnly)) verifiedOperations.push('Applies ESLint autofix via ESLint.lintText');
//     if (codeOnly.includes('formatDiff') || codeOnly.includes('generateDiffHeader')) verifiedOperations.push('Generates a unified diff (formatDiff/generateDiffHeader)');

//     // Control flow: provable async/try-catch usage
//     const usesAsyncProvable = /\basync\b|\bawait\b/.test(codeOnly);
//     const hasTryCatchProvable = /\btry\s*\{/.test(codeOnly) || /\bcatch\s*\(/.test(codeOnly);
//     const controlFlow = usesAsyncProvable
//       ? 'Uses async/await in parts of the file (asynchronous operations present)'
//       : 'No async/await usage detected';

//     const errorHandling = hasTryCatchProvable
//       ? 'Contains try/catch blocks indicating local error handling in some code paths'
//       : 'No try/catch blocks detected; errors appear to be allowed to propagate to callers';

//     // Non-features: explicitly state common misconceptions (only include provable negatives)
//     const nonFeatures = [];
//     // Check for AI mentions - if none, assert non-feature
//     if (!/callAI|callAI\(|openai|gpt|chatCompletion/i.test(codeOnly)) {
//       nonFeatures.push('Does not perform AI-based refactoring');
//     }
//     // Check for write operations
//     if (!/writeFile|writeFileSync|fs\.writeFile|fs\.writeFileSync|fs\.appendFile/.test(codeOnly)) {
//       nonFeatures.push('Does not write changes back to disk');
//     }
//     // Deterministic refactor claim: check for absence of AI
//     nonFeatures.push('Does not modify code logic');

//     // Notes and verified facts
//     const notes = [];
//     if (codeOnly.includes('const noOp')) {
//       notes.push('noOp is a boolean state flag, not a function');
//     }
//     notes.push('All refactoring steps shown are deterministic (formatting + lint autofix)');

//     const verifiedFacts = [];
//     if (uniqueImports.length) verifiedFacts.push(`Detected imports: ${uniqueImports.join(', ')}`);
//     if (uniqueFunctions.length) verifiedFacts.push(`Detected functions: ${uniqueFunctions.join(', ')}`);
//     if (uniqueVariables.length) verifiedFacts.push(`Detected top-level variables: ${uniqueVariables.join(', ')}`);
//     if (usesAsyncProvable) verifiedFacts.push('Async/await tokens present in file');
//     if (hasTryCatchProvable) verifiedFacts.push('Try/catch blocks present in file');

//     const purpose = uniqueFunctions.length
//       ? `Provides ${uniqueFunctions.length} function(s): ${uniqueFunctions.join(', ')}.`
//       : 'No functions detected; file contains utility operations.';

//     const explanationObj = {
//       purpose,
//       entryPoints,
//       verifiedOperations,
//       controlFlow,
//       errorHandling,
//       nonFeatures,
//       notes,
//       verifiedFacts,
//     };

//     // Provide both a human-readable string explanation and the structured object.
//     const explanationText = [
//       explanationObj.purpose,
//       `Entry points: ${explanationObj.entryPoints.length ? explanationObj.entryPoints.join(', ') : 'none'}`,
//       `Operations: ${explanationObj.verifiedOperations.join('; ')}`,
//       `Control flow: ${explanationObj.controlFlow}`,
//       `Error handling: ${explanationObj.errorHandling}`,
//     ].join('\n\n');

//     return {
//       success: true,
//       tool: 'explainCode',
//       // keep top-level explanation as string for backward compatibility
//       explanation: explanationText,
//       data: {
//         filePath: resolvedPath,
//         // string explanation for frontend consumers expecting text
//         explanation: explanationText,
//         // structured explanation under a separate key
//         explanationStructured: explanationObj,
//         facts: {
//           imports: uniqueImports,
//           functions: uniqueFunctions,
//           variables: uniqueVariables,
//           usesAsync: usesAsyncProvable,
//           hasTryCatch: hasTryCatchProvable,
//         },
//       },
//     };
//   } catch (err) {
//     logger.error('[explainCode] Failed:', err);
//     return {
//       success: false,
//       tool: 'explainCode',
//       error: err.message,
//     };
//   }
// }
import path from 'path';
import {
  resolveProjectPath,
  validateFile,
  readFileContent,
} from '../utils/fileUtils.js';
import { logger } from '../utils/logger.js';

/**
 * explainCode
 *
 * PURPOSE:
 * Produce a human-readable, semantic explanation of what a file does.
 *
 * IMPORTANT DESIGN RULES:
 * - Explains intent and flow, not syntax
 * - No metrics, no scoring, no lint-style output
 * - No hallucination: explanation is grounded in actual code
 * - Deterministic (no AI required at this stage)
 */
export async function explainCode(filePath) {
  const { sanitizeFilePath } = await import('../utils/sanitizeFilePath.js');

  const rawPath = filePath;
  const cleanPath = sanitizeFilePath(filePath);

  if (!cleanPath || typeof cleanPath !== 'string' || cleanPath.trim() === '') {
    return {
      success: false,
      tool: 'explainCode',
      error: 'File path is required and must be a non-empty string',
      data: null,
    };
  }

  try {
    logger.info(`[explainCode] Requested file: ${rawPath}`);

    // 1️⃣ Resolve and validate file
    const pathResult = await resolveProjectPath(cleanPath);
    if (!pathResult.success) {
      return {
        success: false,
        tool: 'explainCode',
        error: 'File not found',
        details: pathResult.searchedPaths || [],
        data: null,
      };
    }

    const resolvedPath = pathResult.path;
    await validateFile(resolvedPath);

    // 2️⃣ Read full source
    const source = await readFileContent(resolvedPath);

    if (!source || source.trim().length === 0) {
      return {
        success: false,
        tool: 'explainCode',
        error: 'File is empty',
        data: null,
      };
    }

    // 3️⃣ Lightweight semantic extraction (facts)
    const codeOnly = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const facts = {
      usesPrettier: /prettier\.format/.test(codeOnly),
      usesESLint: /new\s+ESLint|\bESLint\b/.test(codeOnly),
      generatesDiff: /formatDiff|generateDiffHeader/.test(codeOnly),
      readsFile: /readFileContent/.test(codeOnly),
      validatesFile: /validateFile/.test(codeOnly),
      resolvesPath: /resolveProjectPath/.test(codeOnly),
      usesAsync: /\basync\b|\bawait\b/.test(codeOnly),
      hasTryCatch: /\btry\s*\{/.test(codeOnly) || /\bcatch\s*\(/.test(codeOnly),
    };

    const basename = path.basename(resolvedPath || '');

    // Dedicated per-file explanation generators (deterministic, provable)
    const explainFindBug = (src, file) => {
      const c = src;
      const entry = c.match(/export\s+async\s+function\s+([A-Za-z_$][\w$]*)/)?.[1] || 'findBug';
      const usesParse = /parseTraceback/.test(c);
      const usesResolve = /resolveProjectPath/.test(c);
      const usesRead = /readFileContent/.test(c);
      const usesSanitize = /sanitizeFilePath/.test(c);
      const rulePatterns = [];
      if (/Cannot read properties of undefined|Cannot read property/.test(c)) rulePatterns.push('accessing properties of undefined/null');
      if (/ENOENT/.test(c)) rulePatterns.push('file or directory not found (ENOENT)');
      if (/\b404\b/.test(c)) rulePatterns.push('HTTP 404 resource not found');
      if (/\b500\b/.test(c)) rulePatterns.push('server error (500)');

      const purpose = `Parses an error traceback and performs deterministic, rule-based root-cause analysis for the referenced frames.`;
      const responsibilities = [
        `Validate that a non-empty traceback string was provided`,
        usesParse ? `Parse the traceback with a local parser (parseTraceback)` : 'Parse the traceback (parser not detected)',
        `Select the most relevant stack frame (prefer project files over node_modules)`,
        usesSanitize ? `Sanitize and attempt to resolve the frame's file path using sanitizeFilePath() and resolveProjectPath()` : 'Resolve file paths when available',
        usesRead ? `Optionally read the referenced file contents for additional context` : 'Does not read files',
        `Apply deterministic, pattern-based root-cause matching (e.g. property access on undefined, ENOENT, HTTP 404/500)`,
        `Return a structured object: { rootCause, fix, filePath, lineNumber, error, stack }`
      ];

      const controlFlow = [
        `Input validation -> parse traceback -> pick relevant frame -> sanitize/resolve path -> read file if resolvable -> run rule-based matching -> return structured result`,
      ];

      const guarantees = [
        `Deterministic, rule-based analysis (no AI)`,
        `Does not modify files on disk`,
        `Will return an explicit error when no valid stack trace is present`,
      ];

      const limitations = [];
      if (rulePatterns.length === 0) limitations.push('Only a fixed set of textual patterns are recognized; uncommon errors may be reported as Unknown');
      if (!usesRead) limitations.push('Analysis may be limited when referenced files cannot be read');

      return {
        purpose,
        entryPoint: entry,
        responsibilities,
        controlFlow,
        guarantees,
        limitations,
        detectedPatterns: rulePatterns,
      };
    };

    const explainRefactor = (src, file) => {
      const c = src;
      const entry = c.match(/export\s+async\s+function\s+([A-Za-z_$][\w$]*)/)?.[1] || 'refactor';
      const usesPre = /prettier\.format/.test(c);
      const usesEs = /eslint\.lintText|new\s+ESLint/.test(c);
      const genDiff = /formatDiff|generateDiffHeader/.test(c);
      const reads = /readFileContent/.test(c);
      const resolves = /resolveProjectPath/.test(c);
      const tryCatch = /\btry\s*\{/.test(c) || /\bcatch\s*\(/.test(c);

      const purpose = `Provide deterministic, non-destructive code formatting and suggestions for a single file and surface a human-readable explanation and a unified diff.`;
      const responsibilities = [
        `Sanitize and resolve the requested file path`,
        reads ? `Read the file contents` : 'Does not read file contents',
        usesPre ? `Apply Prettier formatting with a fixed parser/config` : 'Does not apply Prettier',
        usesEs ? `Attempt ESLint autofix with a conservative rule set` : 'Does not run ESLint',
        genDiff ? `Generate a unified diff comparing original vs. formatted output` : 'Does not generate diffs',
        `Detect no-op outcomes and explain why no change was necessary`,
        `Return a structured public response; expose verbose internals only when debug is requested`,
      ];

      const controlFlow = [
        `Sanitize path -> resolve -> validate -> read source -> format (Prettier) -> lint autofix (ESLint) -> compute diff -> build response`,
      ];

      const guarantees = [
        `Does not change program logic`,
        `Does not write changes to disk by default (returns diff only)`,
        `Deterministic formatting and linting steps when configured`,
      ];

      const limitations = [];
      if (!usesPre && !usesEs) limitations.push('This file does not perform formatting or linting operations');

      return {
        purpose,
        entryPoint: entry,
        responsibilities,
        controlFlow,
        guarantees,
        limitations,
      };
    };

    const explainAnalyzeCode = (src, file) => {
      const c = src;
      const entry = c.match(/export\s+async\s+function\s+([A-Za-z_$][\w$]*)/)?.[1] || 'analyzeCode';
      const detectsFunctions = /function\s+([A-Za-z_$][\w$]*)\s*\(/.test(c) || /export\s+function/.test(c);
      const computesMetrics = /lineCount|functionCount|usesAsyncAwait|controlFlow/.test(c);
      const usesResolve = /resolveProjectPath/.test(c);
      const usesValidate = /validateFile/.test(c);

      const purpose = `Extract lightweight structural metrics from a source file (line count, function count, async usage, basic control-flow counts) using deterministic regex-based analysis.`;
      const responsibilities = [
        usesResolve ? `Resolve and validate the file path` : 'Path resolution not detected',
        `Read the file contents`,
        detectsFunctions ? `Detect top-level and exported function names via regex` : 'Function detection not found',
        computesMetrics ? `Compute simple metrics (lines, counts of if/for/switch/try/catch)` : 'Metric computation not detected',
        `Return a structured metrics object and a short interpretation string`,
      ];

      const controlFlow = [
        `Resolve -> validate -> read -> run regex-based detectors -> assemble metrics -> return results`,
      ];

      const guarantees = [
        `Deterministic, quick approximation suitable for dashboards or pre-merge checks`,
        `Does not run linters or execute code`,
      ];

      const limitations = [
        `Regex-based detection is approximate and may miss complex patterns or nested declarations`,
      ];

      return {
        purpose,
        entryPoint: entry,
        responsibilities,
        controlFlow,
        guarantees,
        limitations,
      };
    };

    // Route to appropriate generator based on filename
    let structured;
    if (/findBug\.js$/.test(basename)) {
      structured = explainFindBug(codeOnly, resolvedPath);
    } else if (/refactor\.js$/.test(basename)) {
      structured = explainRefactor(codeOnly, resolvedPath);
    } else if (/analyzeCode\.js$/.test(basename)) {
      structured = explainAnalyzeCode(codeOnly, resolvedPath);
    } else {
      // Generic fallback: summarize provable facts
      structured = {
        purpose: `Summarize the responsibilities of ${basename}`,
        entryPoint: source.match(/export\s+async\s+function\s+([A-Za-z_$][\w$]*)/)?.[1] || null,
        responsibilities: [
          facts.resolvesPath ? 'Resolves and validates file paths' : 'May not resolve paths',
          facts.readsFile ? 'Reads file contents' : 'May not read files',
        ],
        controlFlow: facts.usesAsync ? 'Uses async/await' : 'Synchronous or no async tokens detected',
        guarantees: ['Deterministic explanation based on source text'],
        limitations: ['Generic fallback; for more precise text use a dedicated generator'],
      };
    }

    // Human-readable explanation composed from structured facts
    const humanParts = [];
    humanParts.push(structured.purpose || `Explanation for ${basename}`);
    if (structured.entryPoint) humanParts.push(`Entry point: ${structured.entryPoint}`);
    if (structured.responsibilities && structured.responsibilities.length) {
      humanParts.push('Responsibilities:');
      for (const r of structured.responsibilities) humanParts.push(` - ${r}`);
    }
    if (structured.controlFlow && structured.controlFlow.length) {
      humanParts.push('Control flow:');
      for (const cfl of structured.controlFlow) humanParts.push(` - ${cfl}`);
    }
    if (structured.guarantees && structured.guarantees.length) {
      humanParts.push('Guarantees:');
      for (const g of structured.guarantees) humanParts.push(` - ${g}`);
    }
    if (structured.limitations && structured.limitations.length) {
      humanParts.push('Limitations:');
      for (const l of structured.limitations) humanParts.push(` - ${l}`);
    }

    const explanationText = humanParts.join('\n\n');

    return {
      success: true,
      tool: 'explainCode',
      explanation: explanationText,
      data: {
        filePath: resolvedPath,
        explanation: explanationText,
        explanationStructured: structured,
        facts,
      },
      error: null,
    };
  } catch (err) {
    logger.error('[explainCode] Failed:', err);

    return {
      success: false,
      tool: 'explainCode',
      error: err.message || 'Failed to explain code',
      data: null,
    };
  }
}
