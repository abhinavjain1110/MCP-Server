# DevInsight Setup Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- (Optional) OpenAI API key or Ollama installed locally

## Step-by-Step Setup

### 1. Install Backend Dependencies

```bash
cd backend
npm install
```

**Note:** Some packages may require native compilation (like `better-sqlite3` and `nodegit`). If you encounter issues:

- **Windows**: Install Visual Studio Build Tools
- **macOS**: Install Xcode Command Line Tools
- **Linux**: Install build-essential

### 2. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

### 3. Configure Environment

```bash
# From project root
cp .env.example .env
```

Edit `.env` and configure:

**Minimum required:**
- `PORT=8000` (backend port)
- `FRONTEND_URL=http://localhost:3000`

**For AI features (choose one):**

**Option A - OpenAI:**
```
AI_PROVIDER=openai
OPENAI_API_KEY=sk-your-key-here
```

**Option B - Ollama (local):**
```
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3
```

Then install and start Ollama:
```bash
# Install Ollama from https://ollama.ai
# Then pull the model:
ollama pull llama3
```

### 4. Start the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

You should see:
```
🚀 DevInsight backend server running on http://localhost:8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

You should see:
```
VITE v5.x.x  ready in xxx ms
➜  Local:   http://localhost:3000/
```

### 5. Verify Installation

1. Open `http://localhost:3000` in your browser
2. You should see the DevInsight chat interface
3. Try a simple query: "Analyze the code in data/sample_repo/example.js"

### 6. (Optional) Index Sample Repository

To enable RAG features, index the sample repository:

```bash
curl -X POST http://localhost:8000/api/rag/index \
  -H "Content-Type: application/json" \
  -d '{"repoPath": "./data/sample_repo"}'
```

Or use the chat interface to ask: "Index the repository at data/sample_repo"

## Troubleshooting

### Backend won't start

- Check if port 8000 is available
- Verify all dependencies installed: `cd backend && npm list`
- Check logs in `data/logs/`

### Frontend won't start

- Check if port 3000 is available
- Verify Vite is installed: `cd frontend && npm list vite`

### AI features not working

- Verify API key is set in `.env`
- Check network connection
- For Ollama, ensure it's running: `ollama list`

### RAG indexing fails

- Ensure the repository path exists
- Check file permissions
- Verify Hugging Face API key (optional, has fallback)

### Git features not working

- Ensure you're in a Git repository
- Verify nodegit installed correctly
- Check Git is installed: `git --version`

## Next Steps

- Read the main [README.md](README.md) for usage examples
- Check [data/docs/getting-started.md](data/docs/getting-started.md) for detailed guides
- Explore the sample repository in `data/sample_repo/`

## Development

To modify the code:

1. Backend changes auto-reload with `npm run dev` (uses `--watch`)
2. Frontend changes auto-reload with Vite HMR
3. Check browser console and terminal for errors

## Production Build

```bash
# Frontend
cd frontend
npm run build
# Output in frontend/dist/

# Backend
cd backend
npm start
# Uses node (no watch mode)
```

---

**Need help?** Check the logs in `data/logs/` or open an issue.




