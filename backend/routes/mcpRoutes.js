import express from 'express';
import path from 'path';
import { analyzeCode } from '../mcp/tools/analyzeCode.js';
import { explainCode } from '../mcp/tools/explainCode.js';
import { findBug } from '../mcp/tools/findBug.js';
import { findBugStatic } from '../mcp/tools/findBugStatic.js';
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

    if (result.success === false) {
      logger.warn(`[explainCode] Operation failed: ${result.error || result.message}`);
      const statusCode = (result.error || '').toLowerCase().includes('not found') || (result.message || '').toLowerCase().includes('not found') ? 404 : 400;
      return res.status(statusCode).json({
        success: false,
        tool: 'explainCode',
        message: result.message || result.error || 'Failed to explain code',
        data: null
      });
    }

    logger.info(`[explainCode] Successfully explained ${result.data?.filePath || filePath}`);
    return res.status(200).json({
      success: true,
      tool: 'explainCode',
      message: result.message || `Code explanation generated for ${path.basename(result.data?.filePath || filePath)}`,
      data: result.data || null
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
    let result;
    try {
      result = await analyzeCode(filePath);
    } catch (error) {
      logger.error('[analyzeCode] Unexpected error:', error);
      return res.status(500).json(formatErrorResponse('analyzeCode', error));
    }
    
    if (result.success === false) {
      const statusCode = (result.error || '').toLowerCase().includes('not found') || (result.message || '').toLowerCase().includes('not found') ? 404 : 400;
      return res.status(statusCode).json({
        success: false,
        tool: 'analyzeCode',
        message: result.message || result.error || 'Failed to analyze code',
        data: null
      });
    }

    logger.info(`[analyzeCode] Successfully analyzed ${result.data?.file || filePath}`);
    return res.status(200).json({
      success: true,
      tool: 'analyzeCode',
      message: result.message || `Code analysis completed for ${path.basename(result.data?.file || filePath)}`,
      data: result.data || null
    });
  } catch (error) {
    logger.error('analyzeCode error:', error);
    return res.status(500).json(formatErrorResponse('analyzeCode', error));
  }
});

/**
 * POST /api/mcp/find-bug
 * Find bugs from error traceback OR static analysis of a file
 */
router.post('/find-bug', async (req, res) => {
  try {
    const { traceback, filePath } = req.body;
    
    // Determine if this is static analysis (filePath) or traceback analysis
    if (filePath) {
      // Static bug detection for a file
      logger.info(`[findBug] Static analysis requested for: ${filePath}`);
      let result;
      try {
        result = await findBugStatic(filePath);
      } catch (error) {
        logger.error('[findBug] Unexpected error in static analysis:', error);
        return res.status(500).json(formatErrorResponse('findBug', error));
      }
      
      if (result.success === false) {
        const statusCode = result.error?.includes('not found') ? 404 : 500;
        return res.status(statusCode).json({
          success: false,
          tool: 'findBug',
          explanation: result.message || result.error || 'Failed to analyze bugs',
          message: result.message || result.error || 'Failed to analyze bugs',
          error: result.error || 'Unknown error',
          data: null
        });
      }
      
      logger.info(`[findBug] Static analysis completed for ${result.data?.filePath || filePath}`);
      return res.status(200).json({
        success: true,
        tool: 'findBug',
        explanation: result.explanation || 'Bug analysis completed',
        message: result.message || `Found ${result.data?.bugCount || 0} potential bug(s)`,
        data: result.data
      });
    }
    
    // Traceback-based bug detection
    if (!traceback) {
      logger.warn('findBug: Missing traceback or filePath parameter');
      return res.status(400).json(formatErrorResponse('findBug', new Error('traceback or filePath is required')));
    }

    logger.info('[findBug] Processing traceback');
    let result;
    try {
      result = await findBug(traceback);
    } catch (error) {
      logger.error('[findBug] Unexpected error:', error);
      return res.status(500).json(formatErrorResponse('findBug', error));
    }
    if (result.success === false) {
      return res.status(400).json({
        success: false,
        tool: 'findBug',
        message: result.message || 'No valid error traceback detected. Please provide a complete stack trace.',
        data: null
      });
    }

    logger.info('[findBug] Analysis completed');
    return res.status(200).json({
      success: true,
      tool: 'findBug',
      message: result.message || `Bug analysis completed for ${result.data?.filePath || 'file'}`,
      data: result.data || null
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
    const { filePath, styleGuide, debug } = req.body;
    
    if (!filePath) {
      logger.warn('refactor: Missing filePath parameter');
      return res.status(400).json(formatErrorResponse('refactor', new Error('filePath is required')));
    }

    logger.info(`[refactor] Processing request for ${filePath}`);
    let result;
    try {
      // Forward debug flag so clients can opt into verbose output
      result = await refactor(filePath, styleGuide || null, !!debug);
    } catch (error) {
      logger.error('[refactor] Unexpected error:', error);
      return res.status(500).json(formatErrorResponse('refactor', error));
    }
    
    if (result.success === false) {
      const statusCode = result.error?.includes('not found') || result.message?.includes('not found') ? 404 : 500;
      return res.status(statusCode).json({
        success: false,
        tool: 'refactor',
        explanation: result.error || result.message || 'Failed to refactor code',
        message: result.error || result.message || 'Failed to refactor code',
        error: result.error || 'Unknown error',
        data: null
      });
    }
    
    logger.info(`[refactor] Successfully refactored ${result?.data?.filePath || result.file || filePath}`);

    // Prevent client-side caching of tool responses which can show stale results
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');

    // Normalize response shape: prefer structured `result.data` when present
    const responseData = result.data || {
      file: result.file,
      original: result.original,
      refactored: result.refactored,
      diff: result.diff,
      changes: result.changes || {},
      rationale: result.rationale,
    };

    return res.status(200).json({
      success: true,
      tool: 'refactor',
      explanation: result.explanation || responseData.explanation || 'Refactoring completed',
      message: result.message || `Refactoring completed for ${path.basename(responseData.file || filePath)}.`,
      data: responseData,
      _meta: debug ? { debug: true } : undefined,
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
    let result;
    try {
      result = await runTests(testPath || null, { cwd: cwd || null });
    } catch (error) {
      logger.error('[runTests] Unexpected error:', error);
      return res.status(500).json(formatErrorResponse('runTests', error));
    }
    
    logger.info(`[runTests] Tests completed - ${result.success ? 'PASSED' : 'FAILED'}`);
    return res.status(200).json({
      success: result.success !== false,
      tool: 'runTests',
      explanation: result.explanation || (result.success ? `All tests passed (${result.summary?.passed || 0}/${result.summary?.total || 0}).` : `Tests completed with ${result.summary?.failed || 0} failure(s).`),
      message: result.success ? `All tests passed (${result.summary?.passed || 0}/${result.summary?.total || 0}).` : `Tests completed with ${result.summary?.failed || 0} failure(s) out of ${result.summary?.total || 0} total.`,
      data: {
        summary: result.summary || {},
        failures: result.failures || [],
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
    let result;
    try {
      result = await gitHistory(query || null, repoPath || null);
    } catch (error) {
      logger.error('[gitHistory] Unexpected error:', error);
      return res.status(500).json(formatErrorResponse('gitHistory', error));
    }
    
    if (result.success === false) {
      return res.status(500).json({
        success: false,
        tool: 'gitHistory',
        explanation: result.explanation || result.error || result.message || 'Failed to get git history',
        message: result.message || result.error || 'Failed to get git history',
        error: result.error || 'Unknown error',
        data: null
      });
    }
    
    logger.info(`[gitHistory] Found ${result.totalCommits || 0} commits`);
    return res.status(200).json({
      success: true,
      tool: 'gitHistory',
      explanation: result.explanation || `Found ${result.totalCommits || 0} commit(s)`,
      message: `Found ${result.totalCommits || 0} commit(s)${query && query !== 'all' ? ` matching "${query}"` : ''}.`,
      data: {
        query: result.query || query || 'all',
        totalCommits: result.totalCommits || 0,
        commits: result.commits || [],
        summary: result.summary,
        repository: result.repository || {}
      }
    });
  } catch (error) {
    logger.error('gitHistory error:', error);
    return res.status(500).json(formatErrorResponse('gitHistory', error));
  }
});

export default router;

