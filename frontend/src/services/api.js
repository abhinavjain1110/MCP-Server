import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const mcpAPI = {
  analyzeCode: async (filePath) => {
    const response = await api.post('/api/mcp/analyze', { filePath });
    return response.data;
  },

  explainCode: async (filePath, query = null) => {
    const response = await api.post('/api/mcp/explain', { filePath, query });
    return response.data;
  },

  findBug: async (traceback) => {
    const response = await api.post('/api/mcp/find-bug', { traceback });
    return response.data;
  },

  refactor: async (filePath, styleGuide = null) => {
    const response = await api.post('/api/mcp/refactor', { filePath, styleGuide });
    return response.data;
  },

  runTests: async (testPath = null, cwd = null) => {
    const response = await api.post('/api/mcp/run-tests', { testPath, cwd });
    return response.data;
  },

  gitHistory: async (query = null, repoPath = null) => {
    const response = await api.get('/api/mcp/git-history', {
      params: { query, repoPath },
    });
    return response.data;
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


