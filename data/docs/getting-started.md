# Getting Started with DevInsight

Welcome to DevInsight! This guide will help you get started with the AI-powered code analysis tool.

## Quick Start

1. **Install dependencies:**
   ```bash
   # Backend
   cd backend && npm install
   
   # Frontend
   cd ../frontend && npm install
   ```

2. **Configure environment:**
   - Copy `.env.example` to `.env`
   - Add your OpenAI API key (or configure Ollama)

3. **Start the servers:**
   ```bash
   # Terminal 1 - Backend
   cd backend && npm run dev
   
   # Terminal 2 - Frontend
   cd frontend && npm run dev
   ```

4. **Open the app:**
   - Navigate to `http://localhost:3000`
   - Start asking questions about your code!

## First Steps

1. **Index your repository:**
   - Use the API or chat interface to index your codebase
   - This enables RAG-powered code search and explanation

2. **Try these commands:**
   - "Analyze the code in [file path]"
   - "Explain how [function/feature] works"
   - "Find the bug: [paste error]"
   - "Refactor [file path]"

## Tips

- Index your repository before asking complex questions
- Use specific file paths for best results
- The AI works better with context, so index related files together




