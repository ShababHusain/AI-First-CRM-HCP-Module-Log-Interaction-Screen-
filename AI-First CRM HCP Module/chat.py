from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.schemas import ChatRequest, ChatResponse
from app.agents.hcp_agent import run_agent

# Fix: renamed variable from `chat` to `chat_router` — `chat` shadowed the module name
# causing "cannot import name 'chat' from partially initialized module" errors
router = APIRouter(prefix="/chat", tags=["Chat Agent"])

@router.post("/", response_model=ChatResponse)
def send_chat(request: ChatRequest, db: Session = Depends(get_db)):
    history = [{"role": m.role, "content": m.content} for m in request.conversation_history]
    try:
        result = run_agent(db, request.message, history)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")
    return ChatResponse(
        response=result["response"],
        tool_used=result.get("tool_used"),
    )
