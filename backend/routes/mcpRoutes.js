import express from 'express';
import path from 'path';
import { analyzeCode } from '../mcp/tools/analyzeCode.js';
import { explainCode } from '../mcp/tools/explainCode.js';
import { findBug } from '../mcp/tools/findBug.js';
import { refactor } from '../mcp/tools/refactor.js';
import { runTests } from '../mcp/tools/runTests.js';
import { gitHistory } from '../mcp/tools/gitHistory.js';
import { formatToolResponse, formatErrorResponse } from '../mcp/utils/responseFormatter.js';
import { logger } from '../mcp/utils/logger.js';

const router = express.Router();

/**
 * POST /api/mcp/explain
 * Explain code using AI and RAG
 */
router.post('/explain', async (req, res) => {
  try {
    const { filePath, query } = req.body;
    
    if (!filePath) {
      logger.warn('[explainCode] Missing filePath parameter');
      return res.status(400).json(formatErrorResponse('explainCode', new Error('filePath is required')));
    }

    logger.info(`[explainCode] Request received for: ${filePath}`);
    const result = await explainCode(filePath, query || null);
    
    // Handle error response from explainCode (when file not found or other errors)
    if (result.success === false) {
      logger.warn(`[explainCode] Operation failed: ${result.error || result.message}`);
      return res.status(404).json({
        success: false,
        tool: 'explainCode',
        explanation: result.message || result.error || 'File not found',
        message: result.message || result.error || 'File not found',
        error: result.error || 'File not found',
        details: result.details || `Searched paths: ${result.searchedPaths?.join(', ') || 'none'}`,
        searchedPaths: result.searchedPaths || [],
        data: null
      });
    }
    
    // Success response - return explanation directly
    logger.info(`[explainCode] Successfully explained ${result.filePath || filePath}`);
    return res.status(200).json({
      success: true,
      tool: 'explainCode',
      explanation: result.explanation, // Full AI explanation text
      message: `Code explanation generated for ${path.basename(result.filePath)}`,
      data: {
        filePath: result.filePath,
        ragContext: result.ragContext || [],
        metadata: result.metadata || {}
      }
    });
  } catch (error) {
    logger.error('[explainCode] Unexpected error:', error);
    return res.status(500).json(formatErrorResponse('explainCode', error));
  }
});

/**
 * POST /api/mcp/analyze
 * Analyze code complexity and linting issues
 */
router.post('/analyze', async (req, res) => {
  try {
    const { filePath } = req.body;
    
    if (!filePath) {
      logger.warn('analyzeCode: Missing filePath parameter');
      return res.status(400).json(formatErrorResponse('analyzeCode', new Error('filePath is required')));
    }

    logger.info(`[analyzeCode] Processing request for ${filePath}`);
    const result = await analyzeCode(filePath);
    
    if (result.success === false) {
      return res.status(500).json({
        success: false,
        tool: 'analyzeCode',
        explanation: result.error || 'Failed to analyze code',
        error: result.error,
        data: null
      });
    }
    
    logger.info(`[analyzeCode] Successfully analyzed ${result.file || filePath}`);
    return res.status(200).json({
      success: true,
      tool: 'analyzeCode',
      explanation: result.explanation,
      message: `Code analysis completed for ${path.basename(result.file)}`,
      data: {
        file: result.file,
        metrics: result.metrics,
        linting: result.linting,
        smells: result.smells
      }
    });
  } catch (error) {
    logger.error('analyzeCode error:', error);
    return res.status(500).json(formatErrorResponse('analyzeCode', error));
  }
});

/**
 * POST /api/mcp/find-bug
 * Find bugs from error traceback
 */
router.post('/find-bug', async (req, res) => {
  try {
    const { traceback } = req.body;
    
    if (!traceback) {
      logger.warn('findBug: Missing traceback parameter');
      return res.status(400).json(formatErrorResponse('findBug', new Error('traceback is required')));
    }

    logger.info('[findBug] Processing traceback');
    const result = await findBug(traceback);
    
    if (result.success === false || !result.structured) {
      return res.status(200).json({
        success: false,
        tool: 'findBug',
        explanation: result.message || 'No valid error traceback detected. Please provide a complete stack trace.',
        message: result.message || 'No valid error traceback detected',
        data: {
          error: result.error,
          stack: result.stack || []
        }
      });
    }
    
    logger.info('[findBug] Analysis completed');
    return res.status(200).json({
      success: true,
      tool: 'findBug',
      explanation: result.explanation || result.rootCause,
      message: `Bug analysis completed. Found error in ${result.filePath || 'file'} at line ${result.lineNumber || 'unknown'}.`,
      data: {
        error: result.error,
        stack: result.stack,
        rootCause: result.rootCause,
        suggestions: result.suggestions,
        relevantFiles: result.relevantFiles,
        filePath: result.filePath,
        lineNumber: result.lineNumber
      }
    });
  } catch (error) {
    logger.error('findBug error:', error);
    return res.status(500).json(formatErrorResponse('findBug', error));
  }
});

/**
 * POST /api/mcp/refactor
 * Refactor code based on style guide
 */
router.post('/refactor', async (req, res) => {
  try {
    const { filePath, styleGuide } = req.body;
    
    if (!filePath) {
      logger.warn('refactor: Missing filePath parameter');
      return res.status(400).json(formatErrorResponse('refactor', new Error('filePath is required')));
    }

    logger.info(`[refactor] Processing request for ${filePath}`);
    const result = await refactor(filePath, styleGuide || null);
    
    if (result.success === false) {
      return res.status(500).json({
        success: false,
        tool: 'refactor',
        explanation: result.error || 'Failed to refactor code',
        error: result.error,
        data: null
      });
    }
    
    logger.info(`[refactor] Successfully refactored ${result.file || filePath}`);
    return res.status(200).json({
      success: true,
      tool: 'refactor',
      explanation: result.explanation,
      message: `Refactoring completed for ${path.basename(result.file)}. ${result.changes.linesAdded} lines added, ${result.changes.linesRemoved} lines removed.`,
      data: {
        file: result.file,
        original: result.original,
        refactored: result.refactored,
        diff: result.diff,
        changes: result.changes,
        rationale: result.rationale
      }
    });
  } catch (error) {
    logger.error('refactor error:', error);
    return res.status(500).json(formatErrorResponse('refactor', error));
  }
});

/**
 * POST /api/mcp/run-tests
 * Run test suite and summarize results
 */
router.post('/run-tests', async (req, res) => {
  try {
    const { testPath, cwd } = req.body;
    
    logger.info('[runTests] Starting test execution');
    const result = await runTests(testPath || null, { cwd: cwd || null });
    
    logger.info(`[runTests] Tests completed - ${result.success ? 'PASSED' : 'FAILED'}`);
    return res.status(200).json({
      success: result.success !== false,
      tool: 'runTests',
      explanation: result.explanation || (result.success ? `All tests passed (${result.summary?.passed || 0}/${result.summary?.total || 0}).` : `Tests completed with ${result.summary?.failed || 0} failure(s).`),
      message: result.success ? `All tests passed (${result.summary?.passed || 0}/${result.summary?.total || 0}).` : `Tests completed with ${result.summary?.failed || 0} failure(s) out of ${result.summary?.total || 0} total.`,
      data: {
        summary: result.summary,
        failures: result.failures,
        aiSummary: result.aiSummary,
        raw: result.raw
      }
    });
  } catch (error) {
    logger.error('runTests error:', error);
    return res.status(500).json(formatErrorResponse('runTests', error));
  }
});

/**
 * GET /api/mcp/git-history
 * Retrieve Git commit history
 */
router.get('/git-history', async (req, res) => {
  try {
    const { query, repoPath } = req.query;
    
    logger.info(`[gitHistory] Fetching history${query ? ` for query: ${query}` : ''}`);
    const result = await gitHistory(query || null, repoPath || null);
    
    if (result.success === false) {
      return res.status(500).json({
        success: false,
        tool: 'gitHistory',
        explanation: result.explanation || result.error || 'Failed to get git history',
        error: result.error,
        data: null
      });
    }
    
    logger.info(`[gitHistory] Found ${result.totalCommits || 0} commits`);
    return res.status(200).json({
      success: true,
      tool: 'gitHistory',
      explanation: result.explanation,
      message: `Found ${result.totalCommits || 0} commit(s)${query && query !== 'all' ? ` matching "${query}"` : ''}.`,
      data: {
        query: result.query,
        totalCommits: result.totalCommits,
        commits: result.commits,
        summary: result.summary,
        repository: result.repository
      }
    });
  } catch (error) {
    logger.error('gitHistory error:', error);
    return res.status(500).json(formatErrorResponse('gitHistory', error));
  }
});

export default router;

