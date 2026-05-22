# AI-First CRM – HCP Module: Log Interaction Screen

A production-grade AI-first CRM system for life science field representatives, featuring a LangGraph-powered AI agent with 5 specialized tools for managing Healthcare Professional (HCP) interactions.

---

## 🏗️ Architecture Overview

```
hcp-crm/
├── frontend/          # React + Redux UI
│   ├── src/
│   │   ├── components/    # UI components
│   │   ├── store/         # Redux slices
│   │   ├── api/           # Axios API layer
│   │   └── styles/        # Global styles
│   └── package.json
└── backend/           # Python FastAPI + LangGraph
    ├── app/
    │   ├── agents/        # LangGraph agent definition
    │   ├── tools/         # 5 LangGraph tools
    │   ├── models/        # SQLAlchemy ORM models
    │   ├── routers/       # FastAPI route handlers
    │   └── schemas/       # Pydantic schemas
    ├── main.py
    └── requirements.txt
```

---

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Redux Toolkit, Axios |
| Backend | Python 3.11, FastAPI, Uvicorn |
| AI Agent | LangGraph, LangChain |
| LLM | Groq – `gemma2-9b-it`, `llama-3.3-70b-versatile` |
| Database | PostgreSQL + SQLAlchemy |
| Font | Google Inter |

---

## ⚙️ Setup & Running

### Prerequisites
- Node.js 18+
- Python 3.11+
- PostgreSQL running locally (or connection string)
- Groq API key: https://console.groq.com

---

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
cp .env.example .env
# Edit .env and fill:
#   GROQ_API_KEY=your_key_here
#   DATABASE_URL=postgresql://user:password@localhost:5432/hcp_crm

# Run database migrations
alembic upgrade head

# Start the server
uvicorn main:app --reload --port 8000
```

Backend: http://localhost:8000  
API Docs: http://localhost:8000/docs

---

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Set environment variable
echo "REACT_APP_API_URL=http://localhost:8000" > .env

# Start
npm start
```

Frontend: http://localhost:3000

---

## 🤖 LangGraph Agent & 5 Tools

### Tool 1: `log_interaction`
Captures a new HCP interaction. The LLM extracts entities (HCP name, products discussed, sentiment, action items) from free-form text and stores structured data.

### Tool 2: `edit_interaction`
Modifies an existing interaction by ID. LLM merges natural language edit requests with existing data intelligently.

### Tool 3: `get_hcp_profile`
Retrieves comprehensive HCP profile + full interaction history and engagement score.

### Tool 4: `summarize_interactions`
LLM generates a narrative summary of recent interactions, highlighting trends and follow-up items.

### Tool 5: `schedule_follow_up`
Creates a follow-up task/reminder linked to an HCP and interaction.

---

## 📋 Log Interaction Screen – Two Modes

**Structured Form Mode** — traditional dropdowns and text fields  
**Conversational Chat Mode** — type naturally, AI extracts all fields

---

## 🎯 Key Features

1. AI-First UX: Chat as a first-class logging interface  
2. LangGraph orchestration: Stateful, multi-step agent workflows  
3. Dual-mode logging: Flexibility for different rep styles  
4. Entity extraction: LLM understands pharma context  
5. Production patterns: Redux, FastAPI DI, SQLAlchemy ORM  
