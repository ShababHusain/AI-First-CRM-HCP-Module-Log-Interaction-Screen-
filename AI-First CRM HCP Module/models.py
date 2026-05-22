from __future__ import annotations

from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    specialty = Column(String(100))
    institution = Column(String(200))
    city = Column(String(100))
    email = Column(String(200))
    phone = Column(String(50))
    # Fix: removed unique=True — multiple HCPs may have no NPI (NULL),
    # and PostgreSQL treats each NULL as distinct, but SQLite doesn't;
    # uniqueness should be enforced at application level if needed.
    npi_number = Column(String(20), index=True)
    engagement_score = Column(Float, default=0.0, nullable=False)
    preferred_contact = Column(String(50))
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    interactions = relationship("Interaction", back_populates="hcp", cascade="all, delete-orphan")
    follow_ups = relationship("FollowUp", back_populates="hcp", cascade="all, delete-orphan")


class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id", ondelete="CASCADE"), nullable=False)
    rep_name = Column(String(200))
    interaction_type = Column(String(50))   # in-person | phone | email | conference
    interaction_date = Column(DateTime(timezone=True))
    products_discussed = Column(JSON, default=list)   # list of product name strings
    outcome = Column(String(100))           # positive | neutral | negative
    summary = Column(Text)
    raw_notes = Column(Text)
    sentiment_score = Column(Float)
    action_items = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    # Fix: also set server_default so the column is never NULL on first insert
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    hcp = relationship("HCP", back_populates="interactions")


class FollowUp(Base):
    __tablename__ = "follow_ups"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id", ondelete="CASCADE"), nullable=False)
    interaction_id = Column(Integer, ForeignKey("interactions.id", ondelete="SET NULL"), nullable=True)
    rep_name = Column(String(200))
    scheduled_date = Column(DateTime(timezone=True))
    reason = Column(Text)
    status = Column(String(50), default="pending")  # pending | completed | cancelled
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    hcp = relationship("HCP", back_populates="follow_ups")
