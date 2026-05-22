"""
LangGraph Agent – HCP CRM Orchestrator

State machine:
  START → agent_node → (tool_node | END)
                ↑____________|

The agent uses the Groq LLM to decide which tool to invoke, executes it,
then loops back to the LLM to either call another tool or produce a final answer.
"""
from __future__ import annotations

import operator
from typing import Annotated, TypedDict, Sequence, List, Dict

from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode
from sqlalchemy.orm import Session

from app.tools.crm_tools import make_tools
from app.config import settings

SYSTEM_PROMPT = """You are an AI assistant embedded in a pharmaceutical CRM system.
You help field sales representatives manage their interactions with Healthcare Professionals (HCPs).

You have access to 5 tools:
1. log_interaction – Log a new HCP interaction (extracts entities from free-form notes via AI)
2. edit_interaction – Edit/update an existing logged interaction
3. get_hcp_profile – Retrieve an HCP's profile and interaction history
4. summarize_interactions – Generate an AI narrative summary of recent interactions
5. schedule_follow_up – Schedule a follow-up task for an HCP

When the user describes a meeting or interaction in natural language, use log_interaction.
When the user asks about an HCP, use get_hcp_profile.
When the user asks for a summary or trends, use summarize_interactions.
When the user wants to set a reminder or follow-up, use schedule_follow_up.
When the user wants to correct or update a past log, use edit_interaction.

Always be concise, professional, and helpful. Confirm actions taken clearly."""


# Fix: use operator.add as the reducer — bare lambda is not picklable and
# causes issues with LangGraph's internal serialization in some versions.
class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], operator.add]


def create_hcp_agent(db: Session):
    """Build and return a compiled LangGraph agent bound to the DB session."""
    tools = make_tools(db)

    # Fix: correct kwarg is `groq_api_key`, not `api_key` (langchain-groq >= 0.1.4)
    llm = ChatGroq(
        groq_api_key=settings.GROQ_API_KEY,
        model_name="gemma2-9b-it",
        temperature=0.3,
    ).bind_tools(tools)

    tool_node = ToolNode(tools)

    def agent_node(state: AgentState):
        messages = list(state["messages"])
        # Prepend system prompt if not already present
        if not any(isinstance(m, SystemMessage) for m in messages):
            messages = [SystemMessage(content=SYSTEM_PROMPT)] + messages
        response = llm.invoke(messages)
        return {"messages": [response]}

    def should_continue(state: AgentState):
        last = state["messages"][-1]
        if hasattr(last, "tool_calls") and last.tool_calls:
            return "tools"
        return END

    graph = StateGraph(AgentState)
    graph.add_node("agent", agent_node)
    graph.add_node("tools", tool_node)
    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")

    return graph.compile()


# Fix: use List[Dict] instead of list[dict] for Python 3.9 compatibility
def run_agent(db: Session, user_message: str, history: List[Dict]) -> Dict:
    """Run the agent with a user message and conversation history."""
    agent = create_hcp_agent(db)

    messages: List[BaseMessage] = []
    for msg in history:
        if msg["role"] == "user":
            messages.append(HumanMessage(content=msg["content"]))
        elif msg["role"] == "assistant":
            # Only pass text content; skip messages that have no content
            # (e.g. tool-call-only AIMessages from history reconstruction)
            if msg.get("content"):
                messages.append(AIMessage(content=msg["content"]))

    messages.append(HumanMessage(content=user_message))

    result = agent.invoke({"messages": messages})
    final_messages = result["messages"]

    # Find the last AIMessage that has actual text content
    response_text = ""
    for msg in reversed(final_messages):
        if isinstance(msg, AIMessage) and msg.content:
            response_text = msg.content
            break

    # Detect which tool was called (first tool-call AIMessage)
    tool_used = None
    for msg in final_messages:
        if isinstance(msg, AIMessage) and getattr(msg, "tool_calls", None):
            tool_used = msg.tool_calls[0]["name"]
            break

    return {
        "response": response_text,
        "tool_used": tool_used,
    }
