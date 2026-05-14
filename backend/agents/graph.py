"""
LangGraph state machine definition.

Flow:
  START → add_user_message → router → [branch]
    "full_analysis"   → profiler → cleaner → graph_coder → insight → END
    "update_graphs"   → graph_coder → insight → END
    "update_insights" → insight → END
    "question"        → question → END
    "greeting"        → greeting → END
"""
from typing import TypedDict, Annotated
from langgraph.graph import StateGraph, END
import operator
import logging

from agents.nodes import (
    router_node,
    data_profiler_node,
    cleaner_node,
    graph_coder_node,
    insight_node,
    qna_node,
    question_node,
    greeting_node,
)

logger = logging.getLogger(__name__)


# ─── State Schema ────────────────────────────────────────────────────
class WorkspaceState(TypedDict):
    messages: list                   # [{role, content}]
    uploaded_files: list             # paths to uploaded CSVs
    file_summaries: dict             # profiling output
    current_task: str                # routing decision
    generated_graphs: list           # paths to generated PNG files
    generated_code: list             # Python code strings
    insights: list                   # insight bullet strings
    conclusions: str                 # conclusion paragraph
    qa_pairs: list                   # [{question, answer, deeper_context}]
    cleaned_files: list              # paths to cleaned CSVs
    error: str | None
    # Internal (not returned to frontend)
    _graph_dir: str
    _cleaned_dir: str
    _uid: str


# ─── Route function ──────────────────────────────────────────────────
def _route(state: dict) -> str:
    task = state.get("current_task", "greeting")
    route_map = {
        "full_analysis": "profiler",
        "clean_data": "profiler",
        "generate_graphs": "graph_coder",
        "generate_insights": "insight",
        "generate_qna": "qna",
        "question": "question",
        "greeting": "greeting",
    }
    return route_map.get(task, "greeting")


# ─── Build graph ─────────────────────────────────────────────────────
def build_graph() -> StateGraph:
    builder = StateGraph(dict)  # use plain dict for flexibility

    # Nodes
    builder.add_node("router", router_node)
    builder.add_node("profiler", data_profiler_node)
    builder.add_node("cleaner", cleaner_node)
    builder.add_node("graph_coder", graph_coder_node)
    builder.add_node("insight", insight_node)
    builder.add_node("qna", qna_node)
    builder.add_node("question", question_node)
    builder.add_node("greeting", greeting_node)

    # Entry
    builder.set_entry_point("router")

    # Conditional routing after router
    builder.add_conditional_edges(
        "router",
        _route,
        {
            "profiler": "profiler",
            "graph_coder": "graph_coder",
            "insight": "insight",
            "qna": "qna",
            "question": "question",
            "greeting": "greeting",
        },
    )

    # Full analysis chain
    builder.add_edge("profiler", "cleaner")
    
    # Conditional logic after cleaner: if it's full analysis, go to graph coder. Else END.
    def _after_cleaner(state: dict) -> str:
        return "graph_coder" if state.get("current_task") == "full_analysis" else END
    
    builder.add_conditional_edges("cleaner", _after_cleaner)

    # Conditional logic after graph coder
    def _after_graph(state: dict) -> str:
        return "insight" if state.get("current_task") == "full_analysis" else END
        
    builder.add_conditional_edges("graph_coder", _after_graph)

    # Conditional logic after insight
    def _after_insight(state: dict) -> str:
        return "qna" if state.get("current_task") == "full_analysis" else END

    builder.add_conditional_edges("insight", _after_insight)

    # Terminal nodes
    builder.add_edge("qna", END)
    builder.add_edge("question", END)
    builder.add_edge("greeting", END)

    return builder.compile()


# ─── Singleton compiled graph ─────────────────────────────────────────
_compiled_graph = None


def _get_graph():
    global _compiled_graph
    if _compiled_graph is None:
        _compiled_graph = build_graph()
    return _compiled_graph


# ─── Public interface ─────────────────────────────────────────────────
async def run_agent(session: dict, user_message: str) -> dict:
    """
    Add user message to session, run the LangGraph, return updated session.
    """
    # Append user message
    session["messages"] = session.get("messages", [])
    session["messages"].append({"role": "user", "content": user_message})

    # Ensure defaults
    for key, default in [
        ("uploaded_files", []),
        ("file_summaries", {}),
        ("current_task", ""),
        ("generated_graphs", []),
        ("generated_code", []),
        ("insights", []),
        ("conclusions", ""),
        ("qa_pairs", []),
        ("cleaned_files", []),
        ("error", None),
        ("_graph_dir", "./static/graphs"),
        ("_cleaned_dir", "./static/cleaned"),
        ("_uid", "default"),
    ]:
        session.setdefault(key, default)

    graph = _get_graph()
    result = await graph.ainvoke(session)
    return result
