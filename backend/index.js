import express from 'express';
import cors from 'cors';
import { config } from './mcp/config.js';
import { logger } from './mcp/utils/logger.js';
import { indexRepository } from './mcp/rag/indexer.js';
import { getIndexStats } from './mcp/rag/indexer.js';
import { connectDB } from './mcp/db.js';
import { User } from './mcp/models/User.js';
import { ChatSession } from './mcp/models/ChatSession.js';
import mcpRoutes from './routes/mcpRoutes.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();

// Middleware
app.use(cors({
  origin: config.frontendUrl,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize database connection
let dbConnected = false;
connectDB().then(() => {
  dbConnected = true;
  logger.info('✅ MongoDB connected');
}).catch((err) => {
  logger.error('❌ MongoDB connection failed:', err);
});

// Auth middleware
const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header) {
      return res.status(401).json({ success: false, error: 'Missing token' });
    }
    const token = header.replace('Bearer ', '');
    const payload = jwt.verify(token, config.db.jwtSecret);
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
};

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth routes
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: 'name, email and password are required' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    const token = jwt.sign({ id: user._id, email: user.email, name: user.name }, config.db.jwtSecret, {
      expiresIn: '7d'
    });
    return res.status(200).json({ success: true, data: { token, user: { id: user._id, name: user.name, email: user.email } } });
  } catch (error) {
    logger.error('Signup error:', error);
    return res.status(500).json({ success: false, error: 'Failed to signup' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user._id, email: user.email, name: user.name }, config.db.jwtSecret, {
      expiresIn: '7d'
    });
    return res.status(200).json({ success: true, data: { token, user: { id: user._id, name: user.name, email: user.email } } });
  } catch (error) {
    logger.error('Login error:', error);
    return res.status(500).json({ success: false, error: 'Failed to login' });
  }
});

// Chat session routes
app.post('/api/chat/sessions', authenticate, async (req, res) => {
  try {
    const { title } = req.body || {};
    const session = await ChatSession.create({
      user: req.user.id,
      title: title || 'New chat',
      messages: []
    });
    return res.status(200).json({ 
      success: true, 
      data: { 
        id: session._id.toString(), 
        _id: session._id.toString(),
        title: session.title, 
        createdAt: session.createdAt 
      } 
    });
  } catch (error) {
    logger.error('Create session error:', error);
    return res.status(500).json({ success: false, error: 'Failed to create chat session' });
  }
});

app.get('/api/chat/sessions', authenticate, async (req, res) => {
  try {
    const sessions = await ChatSession.find({ user: req.user.id })
      .sort({ updatedAt: -1 })
      .select('_id title createdAt updatedAt')
      .lean();
    // Convert MongoDB _id to id for consistency
    const formattedSessions = sessions.map(s => ({
      id: s._id.toString(),
      _id: s._id.toString(),
      title: s.title,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt
    }));
    return res.status(200).json({ success: true, data: formattedSessions });
  } catch (error) {
    logger.error('List sessions error:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch chat sessions' });
  }
});

app.get('/api/chat/sessions/:id', authenticate, async (req, res) => {
  try {
    const session = await ChatSession.findOne({ _id: req.params.id, user: req.user.id });
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }
    // Convert to plain object and add id field
    const sessionData = session.toObject ? session.toObject() : session;
    sessionData.id = sessionData._id.toString();
    return res.status(200).json({ success: true, data: sessionData });
  } catch (error) {
    logger.error('Get session error:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch session' });
  }
});

app.post('/api/chat/sessions/:id/messages', authenticate, async (req, res) => {
  try {
    const { role, content, tool, data, timestamp } = req.body || {};
    if (!role || !content) {
      return res.status(400).json({ success: false, error: 'role and content are required' });
    }

    const session = await ChatSession.findOne({ _id: req.params.id, user: req.user.id });
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }

    const message = {
      role,
      content,
      tool,
      data,
      timestamp: timestamp ? new Date(timestamp) : new Date()
    };

    session.messages.push(message);
    if (role === 'user' && content) {
      session.title = session.title === 'New chat' ? content.slice(0, 60) : session.title;
    }
    await session.save();

    // Convert to plain object and add id field
    const sessionData = session.toObject ? session.toObject() : session;
    sessionData.id = sessionData._id.toString();
    return res.status(200).json({ success: true, data: sessionData });
  } catch (error) {
    logger.error('Add message error:', error);
    return res.status(500).json({ success: false, error: 'Failed to append message' });
  }
});

// Rename a session
app.patch('/api/chat/sessions/:id', authenticate, async (req, res) => {
  try {
    const { title } = req.body || {};
    if (typeof title !== 'string' || title.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'title is required' });
    }
    const session = await ChatSession.findOne({ _id: req.params.id, user: req.user.id });
    if (!session) return res.status(404).json({ success: false, error: 'Session not found' });
    session.title = title.slice(0, 200);
    await session.save();
    const sessionData = session.toObject ? session.toObject() : session;
    sessionData.id = sessionData._id.toString();
    return res.status(200).json({ success: true, data: sessionData });
  } catch (error) {
    logger.error('Rename session error:', error);
    return res.status(500).json({ success: false, error: 'Failed to rename session' });
  }
});

// Delete a session
app.delete('/api/chat/sessions/:id', authenticate, async (req, res) => {
  try {
    const session = await ChatSession.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!session) return res.status(404).json({ success: false, error: 'Session not found' });
    return res.status(200).json({ success: true, data: { id: req.params.id } });
  } catch (error) {
    logger.error('Delete session error:', error);
    return res.status(500).json({ success: false, error: 'Failed to delete session' });
  }
});

// Register MCP routes
app.use('/api/mcp', mcpRoutes);

// RAG Indexing Routes
app.post('/api/rag/index', async (req, res) => {
  try {
    const { repoPath } = req.body;
    const result = await indexRepository(repoPath);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    logger.error('Index error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/rag/stats', async (req, res) => {
  try {
    const stats = await getIndexStats();
    return res.status(200).json({ success: true, data: stats });
  } catch (error) {
    logger.error('Stats error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Start server
app.listen(config.port, '0.0.0.0', () => {
  logger.info(`🚀 DevInsight backend server running on http://localhost:${config.port}`);
  logger.info(`📡 MCP routes available at:`);
  logger.info(`   POST /api/mcp/explain`);
  logger.info(`   POST /api/mcp/analyze`);
  logger.info(`   POST /api/mcp/find-bug`);
  logger.info(`   POST /api/mcp/refactor`);
  logger.info(`   POST /api/mcp/run-tests`);
  logger.info(`   GET  /api/mcp/git-history`);
});



