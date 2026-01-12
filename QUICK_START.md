# Quick Start Guide

Get DevInsight running in 5 minutes!

## 1. Install Dependencies

```bash
# Backend
cd backend && npm install && cd ..

# Frontend  
cd frontend && npm install && cd ..
```

## 2. Configure (Optional)

```bash
cp .env.example .env
# Edit .env and add OPENAI_API_KEY if you have one
```

## 3. Start Servers

**Terminal 1:**
```bash
cd backend && npm run dev
```

**Terminal 2:**
```bash
cd frontend && npm run dev
```

## 4. Open Browser

Navigate to: **http://localhost:3000**

## 5. Try It Out!

Type in the chat:
- `Analyze the code in data/sample_repo/example.js`
- `Explain how calculateTotal works`
- `Run tests`

## That's It! 🎉

For more details, see [SETUP.md](SETUP.md) or [README.md](README.md)




