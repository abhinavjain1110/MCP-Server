/**
 * Sanitize and normalize file path from user input
 * Removes leading words like 'file', 'the file', 'code', 'in', trims whitespace
 * Returns only the relative path (e.g., backend/mcp/tools/refactor.js)
 */
export function sanitizeFilePath(input) {
  if (!input || typeof input !== 'string') return '';
  let path = input.trim();
  // Remove leading words/phrases
  path = path.replace(/^(file|the file|code|in|explain|analyze|refactor|find bug|bug|error|issue|problem|explain the file|explain code|analyze code|refactor code|find bug in)\s+/i, '');
  // Remove trailing punctuation
  path = path.replace(/[.,;:!?]+$/, '');
  // Remove any remaining leading/trailing whitespace
  path = path.trim();
  // Remove quotes
  path = path.replace(/^['"]|['"]$/g, '');
  return path;
}