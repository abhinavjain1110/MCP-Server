// import { parseTraceback } from '../utils/parseTrace.js';
// import { resolveProjectPath, readFileContent } from '../utils/fileUtils.js';
// import { logger } from '../utils/logger.js';
// import { extractCodeFacts } from '../utils/extractCodeFacts.js';

// /**
//  * Find and explain bugs from traceback
//  */
// export async function findBug(traceback) {
//   if (!traceback || typeof traceback !== 'string' || traceback.trim().length === 0) {
//     logger.error('[findBug] Missing or invalid traceback');
//     return {
//       success: false,
//       tool: 'findBug',
//       data: null,
//       error: 'Traceback is required and must be a non-empty string'
//     };
//   }
//   const parsed = parseTraceback(traceback);
//   if (!parsed || !parsed.stack || parsed.stack.length === 0 || !parsed.error) {
//     return {
//       success: false,
//       tool: 'findBug',
//       data: null,
//       error: 'No valid stack trace or error detected. Please provide the exact error message and stack trace.'
//     };
//   }

//   const primaryError = parsed.stack[0];
//   if (!primaryError) {
//     return {
//       success: false,
//       tool: 'findBug',
//       data: null,
//       error: 'Stack trace does not reference a file in the project. Please paste the full stack trace.'
//     };
//   }
//   // Defensive file path sanitization for stack file
//   const { sanitizeFilePath } = await import('../utils/sanitizeFilePath.js');
//   const rawPath = primaryError.file;
//   const cleanPath = sanitizeFilePath(primaryError.file);
//   let resolved = null;
//   let errorFileContent = null;
//   try {
//     logger.info(`[findBug] Raw filePath: ${rawPath}`);
//     logger.info(`[findBug] Sanitized filePath: ${cleanPath}`);
//     const pathResult = await resolveProjectPath(cleanPath);
//     if (pathResult.success) {
//       resolved = pathResult.path;
//       try {
//         errorFileContent = await readFileContent(resolved);
//       } catch (err) {
//         logger.warn('[findBug] Could not read error file:', err.message);
//       }
//     }
//   } catch (err) {
//     logger.warn('[findBug] Error resolving file path:', err.message);
//   }

//   // Rule-based root cause detection
//   const errorText = parsed.error || traceback;
//   let rootCause = 'Unknown error';
//   let fix = 'Inspect the stack trace and file referenced; add null checks or handle errors.';

//   if (/Cannot read properties of undefined|Cannot read property/.test(errorText)) {
//     rootCause = 'Attempt to access a property of undefined/null value';
//     fix = 'Add null/undefined checks before accessing properties, or ensure value is initialized.';
//   } else if (/ENOENT/.test(errorText)) {
//     rootCause = 'File or directory not found (ENOENT)';
//     fix = 'Verify the file path, ensure the file exists, and correct the path.';
//   } else if (/\b404\b/.test(errorText)) {
//     rootCause = 'Resource not found (HTTP 404)';
//     fix = 'Verify the requested URL or resource and adjust client/server routing.';
//   } else if (/\b500\b/.test(errorText)) {
//     rootCause = 'Server error (HTTP 500)';
//     fix = 'Check server logs and stack trace for the underlying exception; add validation and error handling.';
//   }

//   // Try to extract file and line from primaryError
//   const filePathExtract = primaryError.file ? sanitizeFilePath(primaryError.file) : null;
//   const lineNumber = primaryError.line || null;

//   return {
//     success: true,
//     tool: 'findBug',
//     data: {
//       rootCause,
//       fix,
//       filePath: resolved || filePathExtract || null,
//       lineNumber,
//       error: parsed.error || null,
//       stack: parsed.stack
//     },
//     error: null
//   };
// }

// /**
//  * Extract actionable suggestions from AI response
//  */
// function extractSuggestions(analysis) {
//   const suggestions = [];
//   const lines = analysis.split('\n');
  
//   let currentSuggestion = null;
//   for (const line of lines) {
//     if (line.match(/^\d+\./)) {
//       if (currentSuggestion) {
//         suggestions.push(currentSuggestion);
//       }
//       currentSuggestion = { text: line.replace(/^\d+\.\s*/, ''), code: null };
//     } else if (line.includes('```')) {
//       // Code block
//     } else if (currentSuggestion) {
//       currentSuggestion.text += ' ' + line.trim();
//     }
//   }
  
//   if (currentSuggestion) {
//     suggestions.push(currentSuggestion);
//   }
  
//   return suggestions.slice(0, 5);
// }



import { parseTraceback } from '../utils/parseTrace.js';
import { resolveProjectPath, readFileContent } from '../utils/fileUtils.js';
import { logger } from '../utils/logger.js';

/**
 * Deterministic bug analysis from stack trace
 * - No AI
 * - Rule-based
 * - Reviewer-friendly
 */
export async function findBug(traceback) {
  if (!traceback || typeof traceback !== 'string' || traceback.trim().length === 0) {
    return {
      success: false,
      tool: 'findBug',
      error: 'Traceback is required and must be a non-empty string',
      data: null,
    };
  }

  const parsed = parseTraceback(traceback);
  if (!parsed?.stack?.length || !parsed.error) {
    return {
      success: false,
      tool: 'findBug',
      error: 'No valid stack trace detected. Provide full error + stack.',
      data: null,
    };
  }

  // Prefer first project-related frame
  const relevantFrame =
    parsed.stack.find(f => f.file && !f.file.includes('node_modules')) ||
    parsed.stack[0];

  const { sanitizeFilePath } = await import('../utils/sanitizeFilePath.js');
  const cleanPath = relevantFrame.file
    ? sanitizeFilePath(relevantFrame.file)
    : null;

  let resolvedPath = null;
  let fileContent = null;

  if (cleanPath) {
    try {
      const res = await resolveProjectPath(cleanPath);
      if (res.success) {
        resolvedPath = res.path;
        fileContent = await readFileContent(resolvedPath);
      }
    } catch (e) {
      logger.warn('[findBug] Failed to resolve or read file:', e.message);
    }
  }

  // Rule-based root cause detection
  const errorText = parsed.error;
  let rootCause = 'Unknown error';
  let fix = 'Inspect the stack trace and add proper validation or error handling.';

  if (/Cannot read properties of undefined|Cannot read property/.test(errorText)) {
    rootCause = 'Accessing property on undefined or null value';
    fix = 'Add null/undefined checks before property access.';
  } else if (/ENOENT/.test(errorText)) {
    rootCause = 'File or directory not found';
    fix = 'Verify file path and ensure the file exists.';
  } else if (/\b404\b/.test(errorText)) {
    rootCause = 'Resource not found (404)';
    fix = 'Check API route or client request URL.';
  } else if (/\b500\b/.test(errorText)) {
    rootCause = 'Unhandled server error (500)';
    fix = 'Wrap logic in try/catch and validate inputs.';
  }

  return {
    success: true,
    tool: 'findBug',
    data: {
      rootCause,
      fix,
      filePath: resolvedPath || cleanPath || null,
      lineNumber: relevantFrame.line || null,
      error: parsed.error,
      stack: parsed.stack,
    },
    error: null,
  };
}
