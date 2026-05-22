from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.models.models import Interaction
from app.schemas.schemas import InteractionCreate, InteractionUpdate, InteractionOut

router = APIRouter(prefix="/interactions", tags=["Interactions"])

@router.get("/", response_model=List[InteractionOut])
def list_interactions(
    # Fix: was `hcp_id: int = None` which is invalid typing; must be Optional[int]
    hcp_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    q = db.query(Interaction)
    if hcp_id is not None:
        q = q.filter(Interaction.hcp_id == hcp_id)
    # Fix: nullslast so interactions without a date don't error the ORDER BY
    return q.order_by(Interaction.interaction_date.desc().nullslast()).offset(skip).limit(limit).all()

@router.post("/", response_model=InteractionOut, status_code=201)
def create_interaction(interaction: InteractionCreate, db: Session = Depends(get_db)):
    db_obj = Interaction(**interaction.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj

@router.get("/{interaction_id}", response_model=InteractionOut)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)):
    obj = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return obj

@router.patch("/{interaction_id}", response_model=InteractionOut)
def update_interaction(interaction_id: int, update: InteractionUpdate, db: Session = Depends(get_db)):
    obj = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Interaction not found")
    for field, value in update.model_dump(exclude_unset=True).items():
        setattr(obj, field, value)
    db.commit()
    db.refresh(obj)
    return obj

@router.delete("/{interaction_id}", status_code=204)
def delete_interaction(interaction_id: int, db: Session = Depends(get_db)):
    obj = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Interaction not found")
    db.delete(obj)
    db.commit()
