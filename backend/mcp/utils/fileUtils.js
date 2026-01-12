import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';
import { fileURLToPath } from 'url';
import { config } from '../config.js';
import { logger } from './logger.js';

// Get project root and directory paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '../..');
const projectRoot = path.resolve(backendDir, '..');
const frontendDir = path.resolve(projectRoot, 'frontend');

/**
 * Normalize Windows paths to forward slashes
 */
function normalizePath(filePath) {
  return filePath.replace(/\\/g, '/');
}

/**
 * Check if a file exists and is accessible
 */
async function fileExists(filePath) {
  try {
    const stats = await fs.stat(filePath);
    return stats.isFile();
  } catch {
    return false;
  }
}

/**
 * Recursively search for a file in a directory
 */
async function searchFileInDirectory(dirPath, fileName, maxDepth = 10) {
  const foundFiles = [];
  
  try {
    // Try exact match first
    const exactPattern = `**/${fileName}`;
    const exactMatches = await glob(exactPattern, {
      cwd: dirPath,
      absolute: true,
      ignore: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**', '**/.next/**'],
      maxDepth
    });
    
    for (const match of exactMatches) {
      if (await fileExists(match)) {
        foundFiles.push(match);
      }
    }
    
    // If no exact match, try case-insensitive (Windows-friendly)
    if (foundFiles.length === 0) {
      const normalizedFileName = normalizePath(fileName).toLowerCase();
      const allFiles = await glob('**/*', {
        cwd: dirPath,
        absolute: true,
        ignore: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**', '**/.next/**'],
        maxDepth
      });
      
      for (const file of allFiles) {
        const normalizedFile = normalizePath(path.basename(file)).toLowerCase();
        if (normalizedFile === normalizedFileName && await fileExists(file)) {
          foundFiles.push(file);
        }
      }
    }
  } catch (error) {
    logger.debug(`Search error in ${dirPath}:`, error.message);
  }
  
  return foundFiles;
}

/**
 * Resolve project path with intelligent search
 * Priority order:
 * 1. Absolute paths (use directly)
 * 2. Paths starting with backend/ (relative to backend directory)
 * 3. Paths starting with src/ or frontend/ (relative to frontend directory)
 * 4. Filename/partial path (search recursively in project root)
 */
export async function resolveProjectPath(userInputPath) {
  if (!userInputPath || typeof userInputPath !== 'string') {
    return {
      success: false,
      message: 'Invalid file path provided',
      searchedPaths: []
    };
  }

  const normalizedInput = normalizePath(userInputPath.trim());
  const searchedPaths = [];
  let resolvedPath = null;
  let warning = null;

  logger.info(`[resolveProjectPath] Incoming path: ${userInputPath}`);

  // 1. If absolute path, use it directly
  if (path.isAbsolute(userInputPath)) {
    const normalized = path.normalize(userInputPath);
    searchedPaths.push(normalized);
    if (await fileExists(normalized)) {
      logger.info(`[resolveProjectPath] Found absolute path: ${normalized}`);
      return {
        success: true,
        path: normalized,
        searchedPaths: [normalized]
      };
    }
    logger.warn(`[resolveProjectPath] Absolute path not found: ${normalized}`);
  }

  // 2. Paths starting with backend/
  if (normalizedInput.startsWith('backend/')) {
    const relativePath = normalizedInput.replace(/^backend\//, '');
    const candidate = path.resolve(backendDir, relativePath);
    searchedPaths.push(candidate);
    if (await fileExists(candidate)) {
      logger.info(`[resolveProjectPath] Found backend path: ${candidate}`);
      return {
        success: true,
        path: candidate,
        searchedPaths: [candidate]
      };
    }
  }

  // 3. Paths starting with src/ or frontend/
  if (normalizedInput.startsWith('src/') || normalizedInput.startsWith('frontend/')) {
    const relativePath = normalizedInput.replace(/^(src|frontend)\//, '');
    const candidate = path.resolve(frontendDir, relativePath);
    searchedPaths.push(candidate);
    if (await fileExists(candidate)) {
      logger.info(`[resolveProjectPath] Found frontend path: ${candidate}`);
      return {
        success: true,
        path: candidate,
        searchedPaths: [candidate]
      };
    }
  }

  // 4. Try relative to backend directory
  const backendCandidate = path.resolve(backendDir, normalizedInput);
  searchedPaths.push(backendCandidate);
  if (await fileExists(backendCandidate)) {
    logger.info(`[resolveProjectPath] Found relative to backend: ${backendCandidate}`);
    return {
      success: true,
      path: backendCandidate,
      searchedPaths: [backendCandidate]
    };
  }

  // 5. Try relative to frontend directory
  const frontendCandidate = path.resolve(frontendDir, normalizedInput);
  searchedPaths.push(frontendCandidate);
  if (await fileExists(frontendCandidate)) {
    logger.info(`[resolveProjectPath] Found relative to frontend: ${frontendCandidate}`);
    return {
      success: true,
      path: frontendCandidate,
      searchedPaths: [frontendCandidate]
    };
  }

  // 6. Try relative to project root
  const rootCandidate = path.resolve(projectRoot, normalizedInput);
  searchedPaths.push(rootCandidate);
  if (await fileExists(rootCandidate)) {
    logger.info(`[resolveProjectPath] Found relative to project root: ${rootCandidate}`);
    return {
      success: true,
      path: rootCandidate,
      searchedPaths: [rootCandidate]
    };
  }

  // 7. Recursive search for filename/partial path
  const fileName = path.basename(normalizedInput);
  logger.info(`[resolveProjectPath] Searching recursively for: ${fileName}`);
  
  const backendMatches = await searchFileInDirectory(backendDir, fileName);
  const frontendMatches = await searchFileInDirectory(frontendDir, fileName);
  const rootMatches = await searchFileInDirectory(projectRoot, fileName);
  
  const allMatches = [...backendMatches, ...frontendMatches, ...rootMatches];
  searchedPaths.push(...allMatches);

  if (allMatches.length > 0) {
    // Use first match, but warn if multiple
    resolvedPath = allMatches[0];
    if (allMatches.length > 1) {
      warning = `Multiple files found with name "${fileName}". Using first match: ${resolvedPath}`;
      logger.warn(`[resolveProjectPath] ${warning}`);
      logger.warn(`[resolveProjectPath] Other matches: ${allMatches.slice(1).join(', ')}`);
    }
    logger.info(`[resolveProjectPath] Found via recursive search: ${resolvedPath}`);
    return {
      success: true,
      path: resolvedPath,
      searchedPaths: allMatches,
      warning
    };
  }

  // 8. Try with common extensions if no extension provided
  if (!path.extname(fileName)) {
    const extensions = ['.js', '.jsx', '.ts', '.tsx', '.json', '.md'];
    for (const ext of extensions) {
      const withExt = fileName + ext;
      const extMatches = [
        ...(await searchFileInDirectory(backendDir, withExt)),
        ...(await searchFileInDirectory(frontendDir, withExt)),
        ...(await searchFileInDirectory(projectRoot, withExt))
      ];
      searchedPaths.push(...extMatches);
      if (extMatches.length > 0) {
        resolvedPath = extMatches[0];
        logger.info(`[resolveProjectPath] Found with extension ${ext}: ${resolvedPath}`);
        return {
          success: true,
          path: resolvedPath,
          searchedPaths: extMatches,
          warning: extMatches.length > 1 ? `Multiple files found. Using first match.` : null
        };
      }
    }
  }

  // File not found
  logger.error(`[resolveProjectPath] File not found: ${userInputPath}`);
  logger.error(`[resolveProjectPath] Searched paths: ${searchedPaths.join(', ')}`);
  
  return {
    success: false,
    message: 'File not found. The file path you provided does not exist in the project.',
    searchedPaths: [...new Set(searchedPaths.map(p => normalizePath(p)))]
  };
}

/**
 * Legacy function - now uses resolveProjectPath
 * @deprecated Use resolveProjectPath instead
 */
export async function resolveFilePath(filePath) {
  const result = await resolveProjectPath(filePath);
  if (result.success) {
    return result.path;
  }
  throw new Error(result.message || 'File not found');
}

/**
 * Validate file exists and is readable
 */
export async function validateFile(filePath) {
  try {
    const stats = await fs.stat(filePath);
    
    if (!stats.isFile()) {
      throw new Error(`Path is not a file: ${filePath}`);
    }
    
    // Check if file is too large (> 200 KB)
    if (stats.size > 200 * 1024) {
      throw new Error(`File too large to analyze (${Math.round(stats.size / 1024)} KB). Maximum size: 200 KB`);
    }
    
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`File not found at ${filePath}`);
    }
    throw error;
  }
}

/**
 * Check if file is binary
 */
async function isBinaryFile(filePath) {
  try {
    const buffer = await fs.readFile(filePath);
    // Check for null bytes or high percentage of non-text characters
    let nullBytes = 0;
    let nonTextChars = 0;
    
    for (let i = 0; i < Math.min(buffer.length, 512); i++) {
      if (buffer[i] === 0) nullBytes++;
      if (buffer[i] < 9 || (buffer[i] > 13 && buffer[i] < 32 && buffer[i] !== 27)) {
        nonTextChars++;
      }
    }
    
    // If more than 5% null bytes or 30% non-text, likely binary
    return nullBytes > buffer.length * 0.05 || nonTextChars > buffer.length * 0.3;
  } catch {
    return false;
  }
}

/**
 * Read file content with proper encoding and preprocessing
 */
export async function readFileContent(filePath) {
  try {
    // Check if binary
    if (await isBinaryFile(filePath)) {
      throw new Error(`File appears to be binary: ${filePath}`);
    }
    
    // Read as UTF-8
    let content = await fs.readFile(filePath, 'utf-8');
    
    // Strip BOM if present
    if (content.charCodeAt(0) === 0xFEFF) {
      content = content.slice(1);
    }
    
    // Convert tabs to spaces (2 spaces per tab)
    content = content.replace(/\t/g, '  ');
    
    // Validate content is not empty
    if (content.trim().length === 0) {
      throw new Error(`File is empty: ${filePath}`);
    }
    
    return content;
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`File not found at ${filePath}`);
    }
    throw error;
  }
}
