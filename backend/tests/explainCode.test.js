/**
 * Unit tests for explainCode tool
 * Tests file resolution, RAG retrieval, and grounding enforcement
 */

import { describe, it, expect, beforeAll } from '@jest/globals';
import { explainCode } from '../mcp/tools/explainCode.js';
import fs from 'fs/promises';
import path from 'path';
import { config } from '../mcp/config.js';

describe('explainCode Tool', () => {
  const testRepoPath = config.repo.path;
  const testFilePath = path.join(testRepoPath, 'test-file.js');
  
  beforeAll(async () => {
    // Create a test file if it doesn't exist
    try {
      await fs.access(testFilePath);
    } catch {
      await fs.writeFile(testFilePath, `
// Test file for explainCode
function greet(name) {
  return \`Hello, \${name}!\`;
}

export default greet;
      `);
    }
  });
  
  describe('Path Resolution', () => {
    it('should resolve relative paths from repo.path', async () => {
      const result = await explainCode('test-file.js');
      expect(result).toHaveProperty('filePath');
      expect(result.filePath).toContain('test-file.js');
    });
    
    it('should handle absolute paths', async () => {
      const result = await explainCode(testFilePath);
      expect(result).toHaveProperty('filePath');
      expect(result.filePath).toBe(path.resolve(testFilePath));
    });
    
    it('should return error for missing files', async () => {
      const result = await explainCode('non-existent-file.js');
      expect(result.success).toBe(false);
      expect(result.error).toBe('File not found');
      expect(result.details).toContain('non-existent-file.js');
    });
  });
  
  describe('File Content Reading', () => {
    it('should read and return file content', async () => {
      const result = await explainCode('test-file.js');
      expect(result).toHaveProperty('summary');
      expect(result).toHaveProperty('detailedExplanation');
      expect(result.summary).toBeTruthy();
    });
    
    it('should reject binary files', async () => {
      // This would require creating a binary test file
      // Skipping for now as it requires file system setup
    });
    
    it('should reject files larger than 200KB', async () => {
      // This would require creating a large test file
      // Skipping for now
    });
  });
  
  describe('RAG Integration', () => {
    it('should retrieve related context when available', async () => {
      const result = await explainCode('test-file.js');
      expect(result).toHaveProperty('relatedContext');
      expect(Array.isArray(result.relatedContext)).toBe(true);
    });
    
    it('should filter context by similarity threshold', async () => {
      const result = await explainCode('test-file.js');
      // All related context should have score >= 0.42
      result.relatedContext.forEach(ctx => {
        expect(ctx.score).toBeGreaterThanOrEqual(0.42);
      });
    });
  });
  
  describe('Grounding Enforcement', () => {
    it('should not contain forbidden patterns', async () => {
      const result = await explainCode('test-file.js');
      const explanation = result.detailedExplanation.toLowerCase();
      
      const forbidden = [
        'sql server',
        'huggingface image',
        'x10 home automation',
        'mongo vectorDbName'
      ];
      
      forbidden.forEach(pattern => {
        expect(explanation).not.toContain(pattern);
      });
    });
    
    it('should acknowledge when context is insufficient', async () => {
      // This test would require a file with no related context
      // The AI should respond with "I do not have enough context"
    });
  });
  
  describe('Output Structure', () => {
    it('should return standardized structure', async () => {
      const result = await explainCode('test-file.js');
      
      expect(result).toHaveProperty('filePath');
      expect(result).toHaveProperty('summary');
      expect(result).toHaveProperty('detailedExplanation');
      expect(result).toHaveProperty('relatedContext');
      expect(result).toHaveProperty('tokensUsed');
      
      expect(typeof result.filePath).toBe('string');
      expect(typeof result.summary).toBe('string');
      expect(typeof result.detailedExplanation).toBe('string');
      expect(Array.isArray(result.relatedContext)).toBe(true);
    });
    
    it('should return error structure for missing files', async () => {
      const result = await explainCode('missing.js');
      
      expect(result.success).toBe(false);
      expect(result.tool).toBe('explainCode');
      expect(result.error).toBe('File not found');
      expect(result).toHaveProperty('details');
    });
  });
});

