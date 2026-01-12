import { logger } from './logger.js';
import path from 'path';

/**
 * Forbidden patterns that indicate hallucination
 */
const FORBIDDEN_PATTERNS = [
  'SQL Server',
  'HuggingFace image',
  'X10 Home Automation',
  'Mongo vectorDbName',
  'hardware interface',
  'image generation',
  'printer driver',
  'X10 devices',
  'hardware protocols',
  'image processing library',
  'database connection string',
  'vector database name',
  'MongoDB collection',
  'SQL query',
  'image file',
  'hardware device',
  'printer',
  'scanner',
  'camera',
  'sensor'
];

/**
 * Enforce grounding - reject responses with forbidden patterns
 */
export function enforceGrounding(content) {
  if (!content || typeof content !== 'string') {
    return false;
  }
  
  const contentLower = content.toLowerCase();
  
  // Check for forbidden patterns
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (contentLower.includes(pattern.toLowerCase())) {
      logger.warn(`Hallucination detected: "${pattern}" found in response`);
      return false;
    }
  }
  
  return true;
}

/**
 * Validate that response is grounded in provided context
 */
export function validateContextGrounding(response, relatedContext) {
  if (!response || !relatedContext || relatedContext.length === 0) {
    // If no context provided, response should acknowledge this
    return response.includes('not have enough context') || 
           response.includes('insufficient context') ||
           response.includes('no context');
  }
  
  // Check if response mentions files from context
  const contextFiles = relatedContext.map(ctx => path.basename(ctx.path || ctx.file || ''));
  const mentionedFiles = contextFiles.filter(file => 
    response.includes(file) || response.includes(path.dirname(file))
  );
  
  // If context provided but no files mentioned, might be ungrounded
  if (mentionedFiles.length === 0 && relatedContext.length > 0) {
    logger.warn('Response may not reference provided context files');
    return false;
  }
  
  return true;
}

/**
 * Check if response contains ungrounded assumptions
 */
export function checkUngroundedAssumptions(response) {
  const assumptionPatterns = [
    /probably/i,
    /likely/i,
    /might be/i,
    /could be/i,
    /appears to/i,
    /seems to/i
  ];
  
  // Count assumption phrases
  let assumptionCount = 0;
  for (const pattern of assumptionPatterns) {
    const matches = response.match(pattern);
    if (matches) assumptionCount += matches.length;
  }
  
  // If too many assumptions, flag as potentially ungrounded
  if (assumptionCount > 3) {
    logger.warn(`Response contains ${assumptionCount} assumption phrases`);
    return false;
  }
  
  return true;
}
