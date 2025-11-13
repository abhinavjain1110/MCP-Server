import { ESLint } from 'eslint';
import escomplex from 'escomplex';
import fs from 'fs/promises';
import path from 'path';
import { logger } from '../utils/logger.js';

/**
 * Analyze code complexity and linting issues
 */
export async function analyzeCode(filePath) {
  try {
    // Read file
    const code = await fs.readFile(filePath, 'utf-8');
    
    // ESLint analysis
    const eslint = new ESLint({
      useEslintrc: false,
      baseConfig: {
        extends: ['eslint:recommended'],
        parserOptions: {
          ecmaVersion: 'latest',
          sourceType: 'module'
        },
        env: {
          node: true,
          es2022: true
        }
      }
    });
    
    let lintResults = [];
    try {
      lintResults = await eslint.lintText(code, { filePath });
    } catch (error) {
      logger.warn('ESLint analysis failed:', error.message);
    }
    
    // Complexity analysis
    let complexity = null;
    try {
      complexity = escomplex.analyse(code, {
        ecmaVersion: 2022,
        sourceType: 'module'
      });
    } catch (error) {
      logger.warn('Complexity analysis failed:', error.message);
      complexity = {
        aggregate: { cyclomatic: 0 },
        functions: []
      };
    }
    
    // Calculate metrics
    const functions = complexity.functions || [];
    const avgCyclomatic = complexity.aggregate?.cyclomatic || 0;
    const maxCyclomatic = Math.max(...functions.map(f => f.cyclomatic || 0), 0);
    const totalLines = code.split('\n').length;
    const totalFunctions = functions.length;
    
    // Categorize issues
    const warnings = lintResults[0]?.messages?.filter(m => m.severity === 1) || [];
    const errors = lintResults[0]?.messages?.filter(m => m.severity === 2) || [];
    
    return {
      file: filePath,
      metrics: {
        totalLines,
        totalFunctions,
        avgCyclomatic: Math.round(avgCyclomatic * 100) / 100,
        maxCyclomatic,
        maintainabilityIndex: calculateMaintainabilityIndex(avgCyclomatic, totalLines, totalFunctions)
      },
      linting: {
        warnings: warnings.length,
        errors: errors.length,
        issues: [...warnings, ...errors].map(issue => ({
          line: issue.line,
          column: issue.column,
          message: issue.message,
          rule: issue.ruleId,
          severity: issue.severity === 1 ? 'warning' : 'error'
        }))
      },
      smells: detectCodeSmells(code, functions, avgCyclomatic)
    };
  } catch (error) {
    logger.error(`Error analyzing code ${filePath}:`, error);
    throw new Error(`Failed to analyze code: ${error.message}`);
  }
}

/**
 * Calculate maintainability index (simplified)
 */
function calculateMaintainabilityIndex(cyclomatic, lines, functions) {
  const halsteadVolume = lines * 10; // Simplified
  const cyclomaticComplexity = cyclomatic || 1;
  const linesOfCode = lines || 1;
  
  const maintainability = 171 - 5.2 * Math.log(halsteadVolume) - 0.23 * cyclomaticComplexity - 16.2 * Math.log(linesOfCode);
  return Math.max(0, Math.min(100, Math.round(maintainability)));
}

/**
 * Detect common code smells
 */
function detectCodeSmells(code, functions, avgCyclomatic) {
  const smells = [];
  
  // Long functions
  const longFunctions = functions.filter(f => (f.loc?.end - f.loc?.start) > 50);
  if (longFunctions.length > 0) {
    smells.push({
      type: 'long_function',
      severity: 'medium',
      count: longFunctions.length,
      message: `${longFunctions.length} function(s) exceed 50 lines`
    });
  }
  
  // High complexity
  if (avgCyclomatic > 10) {
    smells.push({
      type: 'high_complexity',
      severity: 'high',
      message: `Average cyclomatic complexity (${avgCyclomatic.toFixed(2)}) is high`
    });
  }
  
  // Deep nesting
  const maxNesting = Math.max(...functions.map(f => f.cyclomatic || 0), 0);
  if (maxNesting > 5) {
    smells.push({
      type: 'deep_nesting',
      severity: 'medium',
      message: `Maximum complexity (${maxNesting}) suggests deep nesting`
    });
  }
  
  // Duplicate code patterns (simplified)
  const lines = code.split('\n');
  const duplicatePatterns = findDuplicatePatterns(lines);
  if (duplicatePatterns.length > 0) {
    smells.push({
      type: 'duplicate_code',
      severity: 'low',
      count: duplicatePatterns.length,
      message: `Found ${duplicatePatterns.length} potential duplicate code patterns`
    });
  }
  
  return smells;
}

/**
 * Find duplicate code patterns (simplified)
 */
function findDuplicatePatterns(lines) {
  const patterns = new Map();
  const duplicates = [];
  
  for (let i = 0; i < lines.length - 3; i++) {
    const pattern = lines.slice(i, i + 3).join('\n');
    if (patterns.has(pattern)) {
      duplicates.push({ line: i + 1, pattern });
    } else {
      patterns.set(pattern, i);
    }
  }
  
  return duplicates.slice(0, 5); // Limit to 5
}


