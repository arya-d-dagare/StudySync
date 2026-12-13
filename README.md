
# StudySync – AI Study Planner

A runnable educational prototype covering React, Angular, Node.js, Express, MongoDB, Python, LangChain and MCP.

## Architecture
- React student planner: `http://localhost:5173`
- Angular admin dashboard: `http://localhost:4200`
- Node + Express + MongoDB API: `http://localhost:5000`
- Python progress analytics: `http://localhost:8000/docs`
- LangChain schedule API: `http://localhost:8001/docs`
- MCP stdio server: tools `list_study_tasks` and `create_study_task`

## Requirements
Node.js 20+, Python 3.10+, MongoDB local or Atlas. A Groq API key is optional.

## Start on Windows (use separate VS Code terminals)

1. Start MongoDB. For local MongoDB, the default URI is `mongodb://127.0.0.1:27017/studysync`.
2. Backend:
   ```powershell
   cd backend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```
3. Python analytics:
   ```powershell
   cd python-service
   python -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   uvicorn app:app --reload --port 8000
   ```
4. LangChain AI:
   ```powershell
   cd ai-service
   python -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   uvicorn app:app --reload --port 8001
   ```
   Optional live AI: set environment variable `GROQ_API_KEY` before starting the service. Without it, a local schedule fallback works.
5. React:
   ```powershell
   cd frontend-react
   npm install
   npm run dev
   ```
6. Angular:
   ```powershell
   cd admin-angular
   npm install
   npm start
   ```
7. MCP (optional separate terminal):
   ```powershell
   cd mcp-server
   python -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   python server.py
   ```

## Demo
Add a subject, create tasks, change task status, calculate progress (Python), generate a 3-day study schedule (LangChain with local fallback), then view the Angular admin dashboard. Connect the MCP server to an MCP-compatible client to invoke its task tools.

This is a local learning/demo project, not production software. Start MongoDB and the backend before the other services.
