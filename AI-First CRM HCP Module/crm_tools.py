"""
LangGraph Tools for the HCP CRM Agent.

Five tools:
  1. log_interaction        – capture & AI-enrich a new HCP interaction
  2. edit_interaction       – modify an existing logged interaction
  3. get_hcp_profile        – retrieve HCP details + interaction history
  4. summarize_interactions – LLM narrative summary of recent interactions
  5. schedule_follow_up     – create a follow-up task linked to an HCP
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Optional

from langchain_core.tools import tool
from langchain_groq import ChatGroq
from sqlalchemy.orm import Session

from app.models.models import HCP, Interaction, FollowUp
from app.config import settings


def _get_llm(model: str = "gemma2-9b-it") -> ChatGroq:
    # Fix: correct param is `groq_api_key`, not `api_key` (langchain-groq >=0.1.4)
    return ChatGroq(
        groq_api_key=settings.GROQ_API_KEY,
        model_name=model,
        temperature=0.2,
    )


def _extract_interaction_entities(raw_notes: str, llm: ChatGroq) -> dict:
    """Use LLM to extract structured fields from free-form notes."""
    prompt = (
        "You are an AI assistant for a pharmaceutical CRM system.\n"
        "Extract structured information from the following sales rep notes about an HCP interaction.\n"
        "Return ONLY valid JSON with these exact keys (no extra text):\n"
        '- "hcp_name": string or null\n'
        '- "interaction_type": one of "in-person", "phone", "email", "conference", or null\n'
        '- "products_discussed": list of strings\n'
        '- "outcome": one of "positive", "neutral", "negative", or null\n'
        '- "sentiment_score": float 0.0-1.0 (1.0 = very positive)\n'
        '- "action_items": list of strings\n'
        '- "summary": 2-3 sentence professional summary\n\n'
        f'Notes:\n"""{raw_notes}"""\n\nJSON:'
    )

    response = llm.invoke(prompt)
    try:
        text = response.content.strip()
        # Strip markdown fences if present
        if "```" in text:
            parts = text.split("```")
            # Take content of first code block
            text = parts[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text.strip())
    except Exception:
        return {
            "hcp_name": None,
            "interaction_type": "in-person",
            "products_discussed": [],
            "outcome": "neutral",
            "sentiment_score": 0.5,
            "action_items": [],
            "summary": raw_notes[:300],
        }


def make_tools(db: Session) -> list:
    """Return bound LangGraph tools with database session injected."""

    @tool
    def log_interaction(
        hcp_id: int,
        raw_notes: str,
        rep_name: str = "Field Rep",
        interaction_date: str = "",
    ) -> str:
        """
        Log a new interaction with an HCP.
        Uses an LLM to extract structured fields (products, sentiment,
        action items, summary) from free-form notes.

        Args:
            hcp_id: The database ID of the Healthcare Professional.
            raw_notes: Free-form notes about the interaction.
            rep_name: Name of the sales representative.
            interaction_date: ISO date string (empty string defaults to now).
        Returns:
            JSON string with the created interaction details.
        """
        llm = _get_llm("gemma2-9b-it")
        extracted = _extract_interaction_entities(raw_notes, llm)

        # Fix: handle empty string (tool schemas don't support Optional well)
        if interaction_date:
            try:
                dt = datetime.fromisoformat(interaction_date)
            except ValueError:
                dt = datetime.now(timezone.utc)
        else:
            dt = datetime.now(timezone.utc)

        interaction = Interaction(
            hcp_id=hcp_id,
            rep_name=rep_name,
            interaction_type=extracted.get("interaction_type", "in-person"),
            interaction_date=dt,
            products_discussed=extracted.get("products_discussed", []),
            outcome=extracted.get("outcome", "neutral"),
            summary=extracted.get("summary", ""),
            raw_notes=raw_notes,
            sentiment_score=extracted.get("sentiment_score", 0.5),
            action_items=extracted.get("action_items", []),
        )
        db.add(interaction)
        db.commit()
        db.refresh(interaction)

        return json.dumps({
            "success": True,
            "interaction_id": interaction.id,
            "hcp_id": hcp_id,
            "summary": interaction.summary,
            "products_discussed": interaction.products_discussed,
            "outcome": interaction.outcome,
            "action_items": interaction.action_items,
            "sentiment_score": interaction.sentiment_score,
        })

    @tool
    def edit_interaction(
        interaction_id: int,
        update_notes: str,
    ) -> str:
        """
        Edit an existing logged HCP interaction.
        The LLM merges natural language edit instructions with the existing
        interaction record and updates only the relevant fields.

        Args:
            interaction_id: The ID of the interaction to modify.
            update_notes: Natural language description of what to change.
        Returns:
            JSON string confirming the update with changed fields.
        """
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return json.dumps({"success": False, "error": f"Interaction {interaction_id} not found"})

        llm = _get_llm("gemma2-9b-it")

        prompt = (
            "You are a CRM assistant. Given the existing interaction record and an update instruction,\n"
            "return ONLY a JSON object with fields to update. Only include fields that need changing.\n"
            "Possible fields: interaction_type, products_discussed (list), outcome, summary, action_items (list), sentiment_score.\n\n"
            "Existing record:\n"
            f"- interaction_type: {interaction.interaction_type}\n"
            f"- products_discussed: {interaction.products_discussed}\n"
            f"- outcome: {interaction.outcome}\n"
            f"- summary: {interaction.summary}\n"
            f"- action_items: {interaction.action_items}\n"
            f"- sentiment_score: {interaction.sentiment_score}\n\n"
            f'Update instruction: "{update_notes}"\n\n'
            "Return ONLY JSON of changed fields:"
        )

        response = llm.invoke(prompt)
        try:
            text = response.content.strip()
            if "```" in text:
                parts = text.split("```")
                text = parts[1]
                if text.startswith("json"):
                    text = text[4:]
            updates = json.loads(text.strip())
        except Exception:
            updates = {}

        changed = []
        for field, value in updates.items():
            if hasattr(interaction, field) and field not in ("id", "hcp_id", "created_at"):
                setattr(interaction, field, value)
                changed.append(field)

        # Fix: don't manually set updated_at — let SQLAlchemy onupdate handle it.
        # Instead, expire the instance so SQLAlchemy re-fetches updated_at after commit.
        db.commit()
        db.expire(interaction)
        db.refresh(interaction)

        return json.dumps({
            "success": True,
            "interaction_id": interaction_id,
            "fields_updated": changed,
            "summary": interaction.summary,
        })

    @tool
    def get_hcp_profile(hcp_id: int) -> str:
        """
        Retrieve a comprehensive profile for an HCP including
        personal details, interaction history, and engagement score.

        Args:
            hcp_id: The database ID of the Healthcare Professional.
        Returns:
            JSON string with HCP profile and recent interactions.
        """
        hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"success": False, "error": f"HCP {hcp_id} not found"})

        interactions = (
            db.query(Interaction)
            .filter(Interaction.hcp_id == hcp_id)
            .order_by(Interaction.interaction_date.desc().nullslast())
            .limit(10)
            .all()
        )

        interaction_list = [
            {
                "id": i.id,
                "date": i.interaction_date.isoformat() if i.interaction_date else None,
                "type": i.interaction_type,
                "outcome": i.outcome,
                "products": i.products_discussed,
                "summary": i.summary,
            }
            for i in interactions
        ]

        return json.dumps({
            "success": True,
            "hcp": {
                "id": hcp.id,
                "name": hcp.name,
                "specialty": hcp.specialty,
                "institution": hcp.institution,
                "city": hcp.city,
                "email": hcp.email,
                "phone": hcp.phone,
                "engagement_score": hcp.engagement_score,
                "preferred_contact": hcp.preferred_contact,
                "notes": hcp.notes,
            },
            "recent_interactions": interaction_list,
            "total_interactions": len(interactions),
        })

    @tool
    def summarize_interactions(hcp_id: int, limit: int = 5) -> str:
        """
        Generate an AI narrative summary of recent interactions with an HCP.
        Highlights trends, recurring concerns, and recommended next steps.

        Args:
            hcp_id: The database ID of the Healthcare Professional.
            limit: Number of recent interactions to summarize (default 5).
        Returns:
            JSON string with an AI-generated narrative summary.
        """
        hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"success": False, "error": f"HCP {hcp_id} not found"})

        interactions = (
            db.query(Interaction)
            .filter(Interaction.hcp_id == hcp_id)
            .order_by(Interaction.interaction_date.desc().nullslast())
            .limit(limit)
            .all()
        )

        if not interactions:
            return json.dumps({
                "success": True,
                "summary": "No interactions found for this HCP.",
                "hcp_name": hcp.name,
            })

        interaction_text = "\n".join([
            "- {}: {} | Outcome: {} | Products: {} | {}".format(
                i.interaction_date.strftime("%b %d, %Y") if i.interaction_date else "Unknown date",
                i.interaction_type or "unknown",
                i.outcome or "unknown",
                i.products_discussed or [],
                i.summary or "",
            )
            for i in interactions
        ])

        llm = _get_llm("llama-3.3-70b-versatile")
        prompt = (
            "You are a pharmaceutical sales intelligence analyst.\n"
            f"Based on the following interaction history with Dr. {hcp.name} ({hcp.specialty or 'unknown specialty'}),\n"
            "write a concise executive summary (3-5 sentences) covering:\n"
            "1. Overall engagement trend\n"
            "2. Key products of interest\n"
            "3. Any recurring concerns or objections\n"
            "4. Recommended next action for the sales rep\n\n"
            f"Interactions:\n{interaction_text}\n\nExecutive Summary:"
        )

        response = llm.invoke(prompt)

        return json.dumps({
            "success": True,
            "hcp_name": hcp.name,
            "specialty": hcp.specialty,
            "interactions_analyzed": len(interactions),
            "ai_summary": response.content.strip(),
        })

    @tool
    def schedule_follow_up(
        hcp_id: int,
        scheduled_date: str,
        reason: str,
        rep_name: str = "Field Rep",
        interaction_id: int = 0,
    ) -> str:
        """
        Schedule a follow-up task or reminder for an HCP interaction.
        Links the follow-up to both the HCP and optionally a specific interaction.

        Args:
            hcp_id: The database ID of the Healthcare Professional.
            scheduled_date: ISO date string for the follow-up (e.g. 2025-06-15).
            reason: Description of why this follow-up is needed.
            rep_name: Name of the responsible sales representative.
            interaction_id: ID of related interaction (use 0 if not applicable).
        Returns:
            JSON string confirming the scheduled follow-up.
        """
        hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"success": False, "error": f"HCP {hcp_id} not found"})

        try:
            dt = datetime.fromisoformat(scheduled_date)
        except (ValueError, TypeError):
            dt = datetime.now(timezone.utc)

        # Fix: convert sentinel 0 to None for the nullable FK column
        linked_id = interaction_id if interaction_id and interaction_id > 0 else None

        follow_up = FollowUp(
            hcp_id=hcp_id,
            interaction_id=linked_id,
            rep_name=rep_name,
            scheduled_date=dt,
            reason=reason,
            status="pending",
        )
        db.add(follow_up)
        db.commit()
        db.refresh(follow_up)

        return json.dumps({
            "success": True,
            "follow_up_id": follow_up.id,
            "hcp_name": hcp.name,
            "scheduled_date": dt.isoformat(),
            "reason": reason,
            "rep_name": rep_name,
            "status": "pending",
        })

    return [log_interaction, edit_interaction, get_hcp_profile, summarize_interactions, schedule_follow_up]
