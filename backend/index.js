import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from './mcp/config.js';
import { logger } from './mcp/utils/logger.js';
import { analyzeCode } from './mcp/tools/analyzeCode.js';
import { explainCode } from './mcp/tools/explainCode.js';
import { findBug } from './mcp/tools/findBug.js';
import { refactor } from './mcp/tools/refactor.js';
import { runTests } from './mcp/tools/runTests.js';
import { gitHistory } from './mcp/tools/gitHistory.js';
import { indexRepository } from './mcp/rag/indexer.js';
import { getIndexStats } from './mcp/rag/indexer.js';

const app = Fastify({ logger: false });

// Register CORS
await app.register(cors, {
  origin: config.frontendUrl,
  credentials: true
});

// Health check
app.get('/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// MCP Tool Routes
app.post('/api/mcp/analyze', async (request, reply) => {
  try {
    const { filePath } = request.body;
    if (!filePath) {
      return reply.code(400).send({ success: false, error: 'filePath is required' });
    }
    
    const result = await analyzeCode(filePath);
    return { success: true, tool: 'analyzeCode', data: result };
  } catch (error) {
    logger.error('Analyze error:', error);
    return reply.code(500).send({ success: false, error: error.message });
  }
});

app.post('/api/mcp/explain', async (request, reply) => {
  try {
    const { filePath, query } = request.body;
    if (!filePath) {
      return reply.code(400).send({ success: false, error: 'filePath is required' });
    }
    
    const result = await explainCode(filePath, query);
    return { success: true, tool: 'explainCode', data: result };
  } catch (error) {
    logger.error('Explain error:', error);
    return reply.code(500).send({ success: false, error: error.message });
  }
});

app.post('/api/mcp/find-bug', async (request, reply) => {
  try {
    const { traceback } = request.body;
    if (!traceback) {
      return reply.code(400).send({ success: false, error: 'traceback is required' });
    }
    
    const result = await findBug(traceback);
    return { success: true, tool: 'findBug', data: result };
  } catch (error) {
    logger.error('Find bug error:', error);
    return reply.code(500).send({ success: false, error: error.message });
  }
});

app.post('/api/mcp/refactor', async (request, reply) => {
  try {
    const { filePath, styleGuide } = request.body;
    if (!filePath) {
      return reply.code(400).send({ success: false, error: 'filePath is required' });
    }
    
    const result = await refactor(filePath, styleGuide);
    return { success: true, tool: 'refactor', data: result };
  } catch (error) {
    logger.error('Refactor error:', error);
    return reply.code(500).send({ success: false, error: error.message });
  }
});

app.post('/api/mcp/run-tests', async (request, reply) => {
  try {
    const { testPath, cwd } = request.body;
    const result = await runTests(testPath, { cwd });
    return { success: true, tool: 'runTests', data: result };
  } catch (error) {
    logger.error('Run tests error:', error);
    return reply.code(500).send({ success: false, error: error.message });
  }
});

app.get('/api/mcp/git-history', async (request, reply) => {
  try {
    const { query, repoPath } = request.query;
    const result = await gitHistory(query, repoPath);
    return { success: true, tool: 'gitHistory', data: result };
  } catch (error) {
    logger.error('Git history error:', error);
    return reply.code(500).send({ success: false, error: error.message });
  }
});

// RAG Indexing Routes
app.post('/api/rag/index', async (request, reply) => {
  try {
    const { repoPath } = request.body;
    const result = await indexRepository(repoPath);
    return { success: true, data: result };
  } catch (error) {
    logger.error('Index error:', error);
    return reply.code(500).send({ success: false, error: error.message });
  }
});

app.get('/api/rag/stats', async (request, reply) => {
  try {
    const stats = getIndexStats();
    return { success: true, data: stats };
  } catch (error) {
    logger.error('Stats error:', error);
    return reply.code(500).send({ success: false, error: error.message });
  }
});

// Start server
const start = async () => {
  try {
    await app.listen({ port: config.port, host: '0.0.0.0' });
    logger.info(`🚀 DevInsight backend server running on http://localhost:${config.port}`);
  } catch (err) {
    logger.error('Error starting server:', err);
    process.exit(1);
  }
};

start();


