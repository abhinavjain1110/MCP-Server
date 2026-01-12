# DevInsight - AI-Powered Code Analysis MCP Server

DevInsight is a comprehensive AI-powered developer assistant that analyzes, explains, and refactors code locally using **Model Context Protocol (MCP)** and **RAG (Retrieval-Augmented Generation)**.

## 🎯 Features

- **Code Analysis**: Analyze code complexity, linting issues, and code smells
- **Code Explanation**: Get natural language explanations of code behavior
- **Bug Detection**: Map error tracebacks to probable root causes
- **Code Refactoring**: Suggest refactors following style guides
- **Test Execution**: Run tests and summarize failures
- **RAG-Powered Search**: Retrieve relevant code snippets using vector similarity
- **Git History Analysis**: Summarize Git commits and changes
- **Interactive Chat UI**: Beautiful React-based chat interface

## 🏗️ Tech Stack

### Backend
- **Node.js** with **Fastify** framework
- **Model Context Protocol (MCP)** SDK
- **ESLint** & **escomplex** for code analysis
- **Prettier** for code formatting
- **Jest** for test execution
- **nodegit** for Git operations
- **SQLite** (better-sqlite3) for vector storage
- **Hugging Face** or **OpenAI** for embeddings and AI

### Frontend
- **React.js** with **Vite**
- **TailwindCSS** for styling
- **React Markdown** for rendering AI responses
- **Axios** for API calls

## 📦 Installation

1. **Clone or navigate to the project directory**

2. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies:**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your API keys:
   - `OPENAI_API_KEY` (for OpenAI) OR
   - Configure Ollama if using local LLM

## 🚀 Running the Application

### Backend Server

```bash
cd backend
npm run dev
```

The backend will start on `http://localhost:8000`

### Frontend Development Server

```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:3000`

## 📖 Usage

### 1. Index Your Repository

Before using RAG features, index your codebase:

```bash
# Via API (after starting backend)
curl -X POST http://localhost:8000/api/rag/index \
  -H "Content-Type: application/json" \
  -d '{"repoPath": "./data/sample_repo"}'
```

### 2. Using the Chat Interface

Open `http://localhost:3000` and interact with DevInsight:

- **Analyze code**: "Analyze the code in backend/index.js"
- **Explain code**: "Explain how authentication works"
- **Find bugs**: Paste an error traceback
- **Refactor code**: "Refactor backend/mcp/tools/analyzeCode.js"
- **Run tests**: "Run tests"
- **Git history**: "Show git history" or "Git commits about authentication"

### 3. API Endpoints

All MCP tools are available via REST API:

| Method | Route                  | Description          |
| ------ | ---------------------- | -------------------- |
| `POST` | `/api/mcp/analyze`     | Analyze file         |
| `POST` | `/api/mcp/explain`     | Explain file         |
| `POST` | `/api/mcp/find-bug`    | Debug error          |
| `POST` | `/api/mcp/refactor`    | Refactor code        |
| `GET`  | `/api/mcp/git-history` | Get Git summary      |
| `POST` | `/api/mcp/run-tests`   | Run Jest & summarize |
| `POST` | `/api/rag/index`       | Index repository     |
| `GET`  | `/api/rag/stats`       | Get index stats      |

## 🧩 Project Structure

```
devinsight/
├── backend/
│   ├── index.js                 # Fastify server entry point
│   ├── mcp/
│   │   ├── mcpServer.js        # MCP server implementation
│   │   ├── config.js           # Configuration
│   │   ├── tools/              # MCP tools
│   │   │   ├── analyzeCode.js
│   │   │   ├── explainCode.js
│   │   │   ├── findBug.js
│   │   │   ├── refactor.js
│   │   │   ├── runTests.js
│   │   │   └── gitHistory.js
│   │   ├── rag/                # RAG engine
│   │   │   ├── indexer.js
│   │   │   ├── retriever.js
│   │   │   └── embedder.js
│   │   └── utils/              # Utilities
│   │       ├── parseTrace.js
│   │       ├── diffFormatter.js
│   │       ├── logger.js
│   │       └── ai.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/         # React components
│   │   │   ├── ChatWindow.jsx
│   │   │   ├── MessageBubble.jsx
│   │   │   ├── CodeDiffViewer.jsx
│   │   │   ├── Loader.jsx
│   │   │   └── Header.jsx
│   │   ├── services/
│   │   │   └── api.js          # API client
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── data/
│   ├── docs/                   # Documentation files
│   ├── logs/                   # Application logs
│   └── sample_repo/            # Sample code for testing
├── .env.example
├── .gitignore
└── README.md
```

## 🔧 Configuration

Edit `backend/mcp/config.js` or set environment variables:

- `PORT`: Backend server port (default: 8000)
- `AI_PROVIDER`: `openai` or `ollama`
- `OPENAI_API_KEY`: Your OpenAI API key
- `REPO_PATH`: Path to repository to analyze
- `VECTOR_DB_PATH`: Path to vector database

## 🧪 Example Workflow

1. **Start both servers** (backend and frontend)

2. **Index your repository:**
   ```
   POST /api/rag/index
   { "repoPath": "./data/sample_repo" }
   ```

3. **Ask questions in the chat:**
   - "Analyze the code in data/sample_repo/example.js"
   - "Explain how calculateTotal works"
   - "Find the bug: TypeError: Cannot read property 'price' of undefined"

4. **View results** in the chat interface with formatted responses

## 🛠️ Development

### Adding New MCP Tools

1. Create a new tool file in `backend/mcp/tools/`
2. Export an async function that implements the tool logic
3. Add the tool to `backend/mcp/mcpServer.js`
4. Add an API route in `backend/index.js`
5. Update the frontend to handle the new tool

### Testing

```bash
cd backend
npm test
```

## 📝 Notes

- **AI Provider**: Configure either OpenAI or Ollama. Without an API key, some features will show placeholder responses.
- **RAG Indexing**: Index your repository before using code explanation features for best results.
- **Git Operations**: Git features require a valid Git repository in the specified path.
- **Test Execution**: Jest must be installed in the project you're testing.

## 🤝 Contributing

This is a local development tool. Feel free to extend it with additional features:

- Support for more languages
- Additional code analysis metrics
- Integration with more AI providers
- Enhanced UI components

## 📄 License

MIT

## 🙏 Acknowledgments

- Model Context Protocol (MCP) by Anthropic
- Fastify for the fast web framework
- React and Vite for the frontend
- All the open-source libraries that make this possible

---

**Built with ❤️ for developers**




