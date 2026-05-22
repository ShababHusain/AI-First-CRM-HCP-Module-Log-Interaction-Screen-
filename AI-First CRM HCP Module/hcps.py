from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.models import HCP
from app.schemas.schemas import HCPCreate, HCPOut

router = APIRouter(prefix="/hcps", tags=["HCPs"])


@router.get("/", response_model=List[HCPOut])
def list_hcps(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(HCP).order_by(HCP.name).offset(skip).limit(limit).all()


@router.post("/", response_model=HCPOut, status_code=201)
def create_hcp(hcp: HCPCreate, db: Session = Depends(get_db)):
    db_hcp = HCP(**hcp.model_dump())
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp


@router.get("/{hcp_id}", response_model=HCPOut)
def get_hcp(hcp_id: int, db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return hcp


@router.delete("/{hcp_id}", status_code=204)
def delete_hcp(hcp_id: int, db: Session = Depends(get_db)):
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    db.delete(hcp)
    db.commit()
