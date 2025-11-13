// import dotenv from 'dotenv';
// dotenv.config();

// export const config = {
//   port: process.env.PORT || 8000,
//   frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  
//   // AI Configuration
//   ai: {
//     provider: process.env.AI_PROVIDER || 'openai', // 'openai' or 'ollama'
//     openai: {
//       apiKey: process.env.OPENAI_API_KEY || '',
//       model: process.env.OPENAI_MODEL || 'gpt-4-turbo'
//     },
//     ollama: {
//       baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
//       model: process.env.OLLAMA_MODEL || 'llama3'
//     }
//   },
  
//   // RAG Configuration
//   rag: {
//     embeddingModel: process.env.EMBEDDING_MODEL || 'sentence-transformers/all-MiniLM-L6-v2',
//     vectorDbPath: process.env.VECTOR_DB_PATH || './data/vector.db',
//     topK: parseInt(process.env.RAG_TOP_K || '5')
//   },
  
//   // Repository Configuration
//   repo: {
//     path: process.env.REPO_PATH || './data/sample_repo',
//     indexPaths: ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx', '**/*.md']
//   },
  
//   // Database
//   db: {
//     path: process.env.DB_PATH || './data/devinsight.db'
//   }
// };

import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT || 8000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  // AI Configuration
  ai: {
    provider: process.env.AI_PROVIDER || 'openai', // 'openai' or 'ollama'
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      // FIX: use correct model name (gpt-4-turbo)
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini'
    },
    ollama: {
      baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
      model: process.env.OLLAMA_MODEL || 'llama3'
    }
  },

  // RAG Configuration
  rag: {
    embeddingModel: process.env.EMBEDDING_MODEL || 'sentence-transformers/all-MiniLM-L6-v2',
    // FIX: update Hugging Face endpoint (new one)
    hfBaseUrl: process.env.HF_BASE_URL || 'https://router.huggingface.co/hf-inference',
    vectorDbPath: process.env.VECTOR_DB_PATH || './data/vector.db',
    topK: parseInt(process.env.RAG_TOP_K || '5')
  },

  // Repository Configuration
  repo: {
    path: process.env.REPO_PATH || './data/sample_repo',
    indexPaths: ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx', '**/*.md']
  },

  // Database
  db: {
    path: process.env.DB_PATH || './data/devinsight.db'
  }
};

