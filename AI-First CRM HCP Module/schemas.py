from __future__ import annotations
from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime

# ── HCP ──────────────────────────────────────────────────────────────────────

class HCPBase(BaseModel):
    name: str
    specialty: Optional[str] = None
    institution: Optional[str] = None
    city: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    npi_number: Optional[str] = None
    preferred_contact: Optional[str] = None
    notes: Optional[str] = None

class HCPCreate(HCPBase):
    pass

class HCPOut(HCPBase):
    id: int
    engagement_score: float
    created_at: datetime

    class Config:
        from_attributes = True

# ── Interaction ───────────────────────────────────────────────────────────────

class InteractionBase(BaseModel):
    hcp_id: int
    rep_name: Optional[str] = None
    interaction_type: Optional[str] = None
    interaction_date: Optional[datetime] = None
    # Fix: mutable defaults must use Field(default_factory=...) in Pydantic v2
    products_discussed: Optional[List[str]] = Field(default_factory=list)
    outcome: Optional[str] = None
    summary: Optional[str] = None
    raw_notes: Optional[str] = None
    sentiment_score: Optional[float] = None
    action_items: Optional[List[str]] = Field(default_factory=list)

class InteractionCreate(InteractionBase):
    pass

class InteractionUpdate(BaseModel):
    rep_name: Optional[str] = None
    interaction_type: Optional[str] = None
    interaction_date: Optional[datetime] = None
    products_discussed: Optional[List[str]] = None
    outcome: Optional[str] = None
    summary: Optional[str] = None
    raw_notes: Optional[str] = None
    sentiment_score: Optional[float] = None
    action_items: Optional[List[str]] = None

class InteractionOut(InteractionBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── FollowUp ──────────────────────────────────────────────────────────────────

class FollowUpCreate(BaseModel):
    hcp_id: int
    interaction_id: Optional[int] = None
    rep_name: Optional[str] = None
    scheduled_date: datetime
    reason: Optional[str] = None

class FollowUpOut(FollowUpCreate):
    id: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

# ── Chat ──────────────────────────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str  # user | assistant
    content: str

class ChatRequest(BaseModel):
    message: str
    # Fix: mutable default must use Field(default_factory=...)
    conversation_history: Optional[List[ChatMessage]] = Field(default_factory=list)
    hcp_id: Optional[int] = None

class ChatResponse(BaseModel):
    response: str
    tool_used: Optional[str] = None
    data: Optional[Any] = None
