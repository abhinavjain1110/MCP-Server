import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

export const mcpAPI = {
  analyzeCode: async (filePath) => {
    try {
      const response = await api.post('/api/mcp/analyze', { filePath });
      return response.data; // Returns { success, tool, message, data }
    } catch (error) {
      return {
        success: false,
        tool: 'analyzeCode',
        message: error.response?.data?.message || error.message || 'Failed to analyze code',
        error: error.response?.data?.error || error.message,
        data: null
      };
    }
  },

  explainCode: async (filePath, query = null) => {
    try {
      const response = await api.post('/api/mcp/explain', { filePath, query });
      return response.data; // Returns { success, tool, message, data }
    } catch (error) {
      return {
        success: false,
        tool: 'explainCode',
        message: error.response?.data?.message || error.message || 'Failed to explain code',
        error: error.response?.data?.error || error.message,
        data: null
      };
    }
  },

  findBug: async (traceback, filePath = null) => {
    try {
      const response = await api.post('/api/mcp/find-bug', { traceback, filePath });
      return response.data; // Returns { success, tool, message, data }
    } catch (error) {
      return {
        success: false,
        tool: 'findBug',
        message: error.response?.data?.message || error.message || 'Failed to find bug',
        error: error.response?.data?.error || error.message,
        data: null
      };
    }
  },

  refactor: async (filePath, styleGuide = null) => {
    try {
      // Include debug flag and timestamp to request verbose output and avoid caches
      const response = await api.post('/api/mcp/refactor', { filePath, styleGuide, debug: true, t: Date.now() });
      return response.data; // Returns { success, tool, message, data }
    } catch (error) {
      return {
        success: false,
        tool: 'refactor',
        message: error.response?.data?.message || error.message || 'Failed to refactor code',
        error: error.response?.data?.error || error.message,
        data: null
      };
    }
  },

  runTests: async (testPath = null, cwd = null) => {
    try {
      const response = await api.post('/api/mcp/run-tests', { testPath, cwd });
      return response.data; // Returns { success, tool, message, data }
    } catch (error) {
      return {
        success: false,
        tool: 'runTests',
        message: error.response?.data?.message || error.message || 'Failed to run tests',
        error: error.response?.data?.error || error.message,
        data: null
      };
    }
  },

  gitHistory: async (query = null, repoPath = null) => {
    try {
      const response = await api.get('/api/mcp/git-history', {
        params: { query, repoPath },
      });
      return response.data; // Returns { success, tool, message, data }
    } catch (error) {
      return {
        success: false,
        tool: 'gitHistory',
        message: error.response?.data?.message || error.message || 'Failed to get git history',
        error: error.response?.data?.error || error.message,
        data: null
      };
    }
  },
};

export const authAPI = {
  signup: async (payload) => {
    try {
      const response = await api.post('/api/auth/signup', payload);
      return response.data; // Returns { success: true, data: { token, user } }
    } catch (error) {
      // Return error in same format
      throw {
        response: {
          data: error.response?.data || { success: false, error: error.message }
        }
      };
    }
  },
  login: async (payload) => {
    try {
      const response = await api.post('/api/auth/login', payload);
      return response.data; // Returns { success: true, data: { token, user } }
    } catch (error) {
      // Return error in same format
      throw {
        response: {
          data: error.response?.data || { success: false, error: error.message }
        }
      };
    }
  },
};

export const chatAPI = {
  createSession: async (title) => {
    try {
      const response = await api.post('/api/chat/sessions', { title });
      return response.data; // Returns { success: true, data: { id, title, createdAt } }
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to create session',
        data: null
      };
    }
  },
  listSessions: async () => {
    try {
      const response = await api.get('/api/chat/sessions');
      return response.data; // Returns { success: true, data: [...] }
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to fetch sessions',
        data: []
      };
    }
  },
  getSession: async (id) => {
    try {
      const response = await api.get(`/api/chat/sessions/${id}`);
      return response.data; // Returns { success: true, data: { _id, title, messages, ... } }
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to fetch session',
        data: null
      };
    }
  },
  addMessage: async (id, message) => {
    try {
      const response = await api.post(`/api/chat/sessions/${id}/messages`, message);
      return response.data; // Returns { success: true, data: { ...session with updated messages } }
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to add message',
        data: null
      };
    }
  },
  renameSession: async (id, title) => {
    try {
      const response = await api.patch(`/api/chat/sessions/${id}`, { title });
      return response.data; // { success, data }
    } catch (error) {
      return { success: false, error: error.response?.data?.error || error.message };
    }
  },
  deleteSession: async (id) => {
    try {
      const response = await api.delete(`/api/chat/sessions/${id}`);
      return response.data; // { success, data }
    } catch (error) {
      return { success: false, error: error.response?.data?.error || error.message };
    }
  },
};

export const ragAPI = {
  indexRepository: async (repoPath = null) => {
    const response = await api.post('/api/rag/index', { repoPath });
    return response.data;
  },

  getStats: async () => {
    const response = await api.get('/api/rag/stats');
    return response.data;
  },
};

export default api;



