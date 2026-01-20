// import path from 'path';
// import { resolveProjectPath, readFileContent, validateFile } from '../utils/fileUtils.js';
// import { logger } from '../utils/logger.js';
// import { extractCodeFacts } from '../utils/extractCodeFacts.js';

// /**
//  * Analyze code complexity and linting issues
//  */
// export async function analyzeCode(filePath) {
//   const { sanitizeFilePath } = await import('../utils/sanitizeFilePath.js');
//   const rawPath = filePath;
//   const cleanPath = sanitizeFilePath(filePath);
//   if (!cleanPath || typeof cleanPath !== 'string' || cleanPath.trim().length === 0) {
//     logger.error(`[analyzeCode] Invalid filePath parameter (raw: ${rawPath}, sanitized: ${cleanPath})`);
//     return {
//       success: false,
//       tool: 'analyzeCode',
//       data: null,
//       error: 'File path is required and must be a non-empty string'
//     };
//   }
//   try {
//     logger.info(`[analyzeCode] Raw filePath: ${rawPath}`);
//     logger.info(`[analyzeCode] Sanitized filePath: ${cleanPath}`);
//     // Strict file resolution
//     const pathResult = await resolveProjectPath(cleanPath);
//     if (!pathResult.success) {
//       logger.error(`[analyzeCode] File not found: ${cleanPath}`);
//       return {
//         success: false,
//         tool: 'analyzeCode',
//         data: null,
//         error: `File not found. Searched: ${pathResult.searchedPaths?.join(', ')}`
//       };
//     }
//     const resolvedPath = pathResult.path;
//     // Validate file
//     try {
//       await validateFile(resolvedPath);
//     } catch (e) {
//       logger.error(`[analyzeCode] File validation failed: ${resolvedPath}`);
//       return {
//         success: false,
//         tool: 'analyzeCode',
//         data: null,
//         error: e.message
//       };
//     }
//     // Extract deterministic facts (local extractor)
//     const fileContent = await readFileContent(resolvedPath);
//     const lines = fileContent.split('\n');
//     const lineCount = lines.length;

//     // Function detection (simple regex)
//     const functionNames = [];
//     const funcDeclRe = /function\s+([A-Za-z_$][\w$]*)\s*\(/g;
//     let m;
//     while ((m = funcDeclRe.exec(fileContent)) !== null) {
//       functionNames.push(m[1]);
//     }
//     const exportFuncRe = /export\s+function\s+([A-Za-z_$][\w$]*)\s*\(/g;
//     while ((m = exportFuncRe.exec(fileContent)) !== null) {
//       if (!functionNames.includes(m[1])) functionNames.push(m[1]);
//     }

//     // Arrow/assigned functions
//     const assignRe = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g;
//     while ((m = assignRe.exec(fileContent)) !== null) {
//       if (!functionNames.includes(m[1])) functionNames.push(m[1]);
//     }

//     const usesAsyncAwait = /\bawait\b/.test(fileContent) || /\basync\b/.test(fileContent);
//     const tryCount = (fileContent.match(/\btry\b/g) || []).length;
//     const catchCount = (fileContent.match(/\bcatch\b/g) || []).length;
//     const ifCount = (fileContent.match(/\bif\b/g) || []).length;
//     const forCount = (fileContent.match(/\bfor\b/g) || []).length;
//     const switchCount = (fileContent.match(/\bswitch\b/g) || []).length;

//     const metrics = {
//       fileSize: Buffer.byteLength(fileContent, 'utf8'),
//       lineCount,
//       functionCount: functionNames.length,
//       usesAsyncAwait: Boolean(usesAsyncAwait),
//       tryCount,
//       catchCount,
//       ifCount,
//       forCount,
//       switchCount
//     };

//     const interpretation = [];
//     interpretation.push(`${metrics.functionCount} function(s) detected`);
//     if (metrics.usesAsyncAwait) interpretation.push('Uses async/await');
//     if (metrics.tryCount > 0) interpretation.push(`${metrics.tryCount} try block(s)`);
//     if (metrics.lineCount > 500) interpretation.push('File is relatively large');

//     return {
//       success: true,
//       tool: 'analyzeCode',
//       data: {
//         file: resolvedPath,
//         metrics,
//         interpretation: interpretation.join('; '),
//         functions: functionNames
//       },
//       error: null
//     };
//   } catch (error) {
//     logger.error(`Error analyzing code ${cleanPath}:`, error);
//     return {
//       success: false,
//       tool: 'analyzeCode',
//       data: null,
//       error: error.message || 'Failed to analyze code'
//     };
//   }
// }

// /**
//  * Calculate maintainability index (simplified)
//  */
// function calculateMaintainabilityIndex(cyclomatic, lines, functions) {
//   const halsteadVolume = lines * 10; // Simplified
//   const cyclomaticComplexity = cyclomatic || 1;
//   const linesOfCode = lines || 1;
  
//   const maintainability = 171 - 5.2 * Math.log(halsteadVolume) - 0.23 * cyclomaticComplexity - 16.2 * Math.log(linesOfCode);
//   return Math.max(0, Math.min(100, Math.round(maintainability)));
// }

// /**
//  * Detect common code smells
//  */
// function detectCodeSmells(code, functions, avgCyclomatic) {
//   const smells = [];
  
//   // Long functions
//   const longFunctions = functions.filter(f => (f.loc?.end - f.loc?.start) > 50);
//   if (longFunctions.length > 0) {
//     smells.push({
//       type: 'long_function',
//       severity: 'medium',
//       count: longFunctions.length,
//       message: `${longFunctions.length} function(s) exceed 50 lines`
//     });
//   }
  
//   // High complexity
//   if (avgCyclomatic > 10) {
//     smells.push({
//       type: 'high_complexity',
//       severity: 'high',
//       message: `Average cyclomatic complexity (${avgCyclomatic.toFixed(2)}) is high`
//     });
//   }
  
//   // Deep nesting
//   const maxNesting = Math.max(...functions.map(f => f.cyclomatic || 0), 0);
//   if (maxNesting > 5) {
//     smells.push({
//       type: 'deep_nesting',
//       severity: 'medium',
//       message: `Maximum complexity (${maxNesting}) suggests deep nesting`
//     });
//   }
  
//   // Duplicate code patterns (simplified)
//   const lines = code.split('\n');
//   const duplicatePatterns = findDuplicatePatterns(lines);
//   if (duplicatePatterns.length > 0) {
//     smells.push({
//       type: 'duplicate_code',
//       severity: 'low',
//       count: duplicatePatterns.length,
//       message: `Found ${duplicatePatterns.length} potential duplicate code patterns`
//     });
//   }
  
//   return smells;
// }

// /**
//  * Find duplicate code patterns (simplified)
//  */
// function findDuplicatePatterns(lines) {
//   const patterns = new Map();
//   const duplicates = [];
  
//   for (let i = 0; i < lines.length - 3; i++) {
//     const pattern = lines.slice(i, i + 3).join('\n');
//     if (patterns.has(pattern)) {
//       duplicates.push({ line: i + 1, pattern });
//     } else {
//       patterns.set(pattern, i);
//     }
//   }
  
//   return duplicates.slice(0, 5); // Limit to 5
// }




import { resolveProjectPath, readFileContent, validateFile } from '../utils/fileUtils.js';
import { logger } from '../utils/logger.js';

/**
 * Lightweight deterministic code analysis.
 * Extracts structural metrics without AST parsing or linting.
 */
export async function analyzeCode(filePath) {
  const { sanitizeFilePath } = await import('../utils/sanitizeFilePath.js');

  const cleanPath = sanitizeFilePath(filePath);
  if (!cleanPath || typeof cleanPath !== 'string' || cleanPath.trim().length === 0) {
    return {
      success: false,
      tool: 'analyzeCode',
      error: 'File path is required and must be a non-empty string',
      data: null,
    };
  }

  try {
    const pathResult = await resolveProjectPath(cleanPath);
    if (!pathResult.success) {
      return {
        success: false,
        tool: 'analyzeCode',
        error: `File not found. Searched: ${pathResult.searchedPaths?.join(', ')}`,
        data: null,
      };
    }

    const resolvedPath = pathResult.path;
    await validateFile(resolvedPath);

    const content = await readFileContent(resolvedPath);
    const lines = content.split('\n');

    // Function detection (regex-based, deterministic)
    const functions = new Set();
    let m;

    const patterns = [
      /function\s+([A-Za-z_$][\w$]*)\s*\(/g,
      /export\s+function\s+([A-Za-z_$][\w$]*)\s*\(/g,
      /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g,
      /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?function\s*\(/g,
    ];

    for (const re of patterns) {
      while ((m = re.exec(content)) !== null) {
        functions.add(m[1]);
      }
    }

    const ifCount = (content.match(/\bif\b/g) || []).length;
    const forCount = (content.match(/\bfor\b/g) || []).length;
    const switchCount = (content.match(/\bswitch\b/g) || []).length;
    const tryCount = (content.match(/\btry\b/g) || []).length;
    const catchCount = (content.match(/\bcatch\b/g) || []).length;

    // Approximate cyclomatic complexity per function (very rough estimate)
    const totalControl = ifCount + forCount + switchCount + tryCount + catchCount;
    const avgCyclomatic = functions.size > 0 ? Math.max(1, Math.round((totalControl / functions.size) + 1)) : 1;

    // Maintainability index (simplified)
    const calculateMaintainabilityIndex = (cyclomatic, lines) => {
      const halsteadVolume = Math.max(1, lines * 10);
      const cyclomaticComplexity = Math.max(1, cyclomatic);
      const linesOfCode = Math.max(1, lines);
      const mi = 171 - 5.2 * Math.log(halsteadVolume) - 0.23 * cyclomaticComplexity - 16.2 * Math.log(linesOfCode);
      return Math.max(0, Math.min(100, Math.round(mi)));
    };

    const metrics = {
      fileSizeBytes: Buffer.byteLength(content, 'utf8'),
      // Backwards-compatible keys expected by UI
      totalLines: lines.length,
      totalFunctions: functions.size,
      usesAsyncAwait: /\basync\b|\bawait\b/.test(content),
      avgCyclomatic,
      maintainabilityIndex: calculateMaintainabilityIndex(avgCyclomatic, lines.length),
      raw: {
        lineCount: lines.length,
        functionCount: functions.size,
        controlFlow: { ifCount, forCount, switchCount, tryCount, catchCount }
      }
    };

    // Simple code smell detections
    const smells = [];
    if (lines.length > 500) smells.push({ type: 'large_file', message: 'File is large (>500 lines)' });
    if (avgCyclomatic > 10) smells.push({ type: 'high_complexity', message: `Average cyclomatic complexity is high (${avgCyclomatic})` });

    // Linting placeholder (no linter executed here) - keep shape for UI
    const linting = { errors: 0, warnings: 0, issues: [] };

    const interpretation = [];
    interpretation.push(`${metrics.totalFunctions} function(s) detected`);
    if (metrics.usesAsyncAwait) interpretation.push('Uses async/await');
    if (lines.length > 500) interpretation.push('Large file (>500 lines)');

    return {
      success: true,
      tool: 'analyzeCode',
      data: {
        filePath: resolvedPath,
        metrics,
        interpretation: interpretation.join('; '),
        functions: Array.from(functions),
        smells,
        linting
      },
      error: null,
    };
  } catch (err) {
    logger.error('[analyzeCode] Failed:', err);
    return {
      success: false,
      tool: 'analyzeCode',
      error: err.message || 'Failed to analyze code',
      data: null,
    };
  }
}
