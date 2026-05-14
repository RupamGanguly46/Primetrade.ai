"""
LangGraph agent nodes.
Each node is an async function that receives and returns WorkspaceState.
"""
import json
import logging
import os
import uuid
from typing import Any

from langchain_huggingface import ChatHuggingFace, HuggingFaceEndpoint
from langchain_core.messages import HumanMessage, SystemMessage

from config import settings
from agents.prompts import (
    ROUTER_PROMPT, DATA_PROFILER_PROMPT, DATA_CLEANER_PROMPT, GRAPH_CODER_PROMPT,
    INSIGHT_PROMPT, QNA_PROMPT, QUESTION_PROMPT, GREETING_PROMPT,
)
from tools.data_tools import profile_csv, clean_csv, get_file_vars
from tools.code_executor import execute_python_code

logger = logging.getLogger(__name__)


def _get_llm(temperature: float = 0.3) -> ChatHuggingFace:
    llm = HuggingFaceEndpoint(
        repo_id="Qwen/Qwen2.5-72B-Instruct",
        task="text-generation",
        huggingfacehub_api_token=settings.huggingface_api_key,
        temperature=temperature,
        max_new_tokens=2000,
        do_sample=temperature > 0,
        repetition_penalty=1.03,
    )
    return ChatHuggingFace(llm=llm)


def _llm_text(prompt: str, temperature: float = 0.3) -> str:
    llm = _get_llm(temperature)
    response = llm.invoke([HumanMessage(content=prompt)])
    return response.content.strip()


def _llm_json(prompt: str) -> Any:
    """Call LLM and parse JSON response robustly."""
    raw = _llm_text(prompt, temperature=0.1)
    # Strip markdown fences if present
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        logger.warning(f"Could not parse LLM JSON: {raw[:200]}")
        return {}


def build_workspace_context(state: dict, file_vars: dict) -> str:
    lines = ["WORKSPACE INDEX:"]
    
    uploaded = state.get("uploaded_files", [])
    if uploaded:
        lines.append("\\nUploaded Datasets:")
        for i, path in enumerate(uploaded, 1):
            var_name = next((k for k, v in file_vars.items() if v == path), "Unknown")
            lines.append(f"[{i}] {os.path.basename(path)} (Variable: {var_name})")

    cleaned = state.get("cleaned_files", [])
    if cleaned:
        lines.append("\\nCleaned Datasets:")
        for i, path in enumerate(cleaned, 1):
            var_name = next((k for k, v in file_vars.items() if v == path), "Unknown")
            lines.append(f"[{i}] {os.path.basename(path)} (Variable: {var_name})")

    graphs = state.get("generated_graphs", [])
    if graphs:
        lines.append("\\nGenerated Graphs:")
        for i, path in enumerate(graphs, 1):
            lines.append(f"[{i}] {os.path.basename(path)}")
            
    if state.get("generated_code"):
        lines.append("\\n[Code Used To Generate Files/Graphs in this session]:")
        for i, code in enumerate(state.get("generated_code", []), 1):
            lines.append(f"--- Execution Block {i} ---")
            lines.append(code)

    return "\\n".join(lines)


# ─── Node 1: Router ──────────────────────────────────────────────────
async def router_node(state: dict) -> dict:
    """Decide what type of task the user is requesting."""
    recent = state["messages"][-3:] if state["messages"] else []
    recent_str = "\n".join(
        f"{m['role'].upper()}: {m['content']}" for m in recent
    )
    file_list = [os.path.basename(p) for p in state.get("uploaded_files", [])]
    user_msg = state["messages"][-1]["content"] if state["messages"] else ""

    prompt = ROUTER_PROMPT.format(
        file_list=file_list or "none",
        recent_messages=recent_str or "none",
        user_message=user_msg,
    )
    task = _llm_text(prompt, temperature=0.0).strip().lower().replace('"', '').replace("'", "")

    # Validate
    valid_tasks = {"full_analysis", "clean_data", "generate_graphs", "generate_insights", "generate_qna", "question", "greeting"}
    if task not in valid_tasks:
        task = "full_analysis" if file_list else "greeting"

    logger.info(f"Router decision: {task}")
    state["current_task"] = task
    return state


# ─── Node 2: Data Profiler ───────────────────────────────────────────
async def data_profiler_node(state: dict) -> dict:
    """Profile uploaded files using pandas — no raw data sent to LLM."""
    profiles = {}
    for path in state.get("uploaded_files", []):
        if os.path.exists(path):
            profiles[os.path.basename(path)] = profile_csv(path)

    # Compact representation for LLM
    meta_str = json.dumps(profiles, indent=2, default=str)[:8000]
    prompt = DATA_PROFILER_PROMPT.format(file_metadata=meta_str)
    result = _llm_json(prompt)

    state["file_summaries"] = {
        "profiles": profiles,
        "relationships": result.get("relationships", []),
        "key_columns": result.get("key_columns", {}),
        "suggested_analyses": result.get("suggested_analyses", []),
        "merge_key": result.get("merge_key"),
        "meta_str": meta_str,
    }
    return state


# ─── Node 3: Cleaner ─────────────────────────────────────────────────
async def cleaner_node(state: dict) -> dict:
    """Clean all uploaded files using LLM-generated code."""
    cleaned_dir = state.get("_cleaned_dir", "./static/cleaned")
    os.makedirs(cleaned_dir, exist_ok=True)

    files_to_use = state.get("uploaded_files", []) + state.get("cleaned_files", [])
    if not files_to_use:
        state["messages"].append({"role": "assistant", "content": "No files available to clean."})
        return state

    # Extract user message
    user_msg = ""
    for m in reversed(state.get("messages", [])):
        if m["role"] == "user":
            user_msg = m["content"]
            break

    file_vars = get_file_vars(files_to_use)
    file_vars_str = "\\n".join(f'  {k} = r"{v}"' for k, v in file_vars.items())
    
    workspace_context = build_workspace_context(state, file_vars)

    prompt = DATA_CLEANER_PROMPT.format(
        workspace_context=workspace_context,
        user_message=user_msg,
        file_vars=file_vars_str,
        output_dir=cleaned_dir.replace("\\\\", "/"),
    )

    code = _llm_text(prompt, temperature=0.1)
    if "```python" in code:
        code = code.split("```python")[1].split("```")[0]
    elif "```" in code:
        code = code.split("```")[1].split("```")[0]

    logger.info(f"Executing cleaner code ({len(code)} chars)")
    
    result = execute_python_code(
        code=code,
        file_vars=file_vars,
        output_dir=cleaned_dir,
        timeout=settings.code_exec_timeout,
    )

    if "generated_code" not in state:
        state["generated_code"] = []
    state["generated_code"].append(code)
    
    if result["success"]:
        # Parse output logs for CLEANED_SAVED:
        saved = []
        for line in result.get("stdout", "").split("\\n"):
            if line.startswith("CLEANED_SAVED:"):
                saved.append(line.split("CLEANED_SAVED:")[1].strip())
        
        state["cleaned_files"] = state.get("cleaned_files", []) + saved
        logger.info(f"Generated {len(saved)} cleaned files")
        if saved:
            state["messages"].append({"role": "assistant", "content": f"Successfully cleaned data. Saved {len(saved)} files."})
    else:
        logger.warning(f"Cleaner code execution failed: {result['error']}")
        state["error"] = f"Cleaning error: {result['error']}"

    return state


# ─── Node 4: Graph Coder ─────────────────────────────────────────────
async def graph_coder_node(state: dict) -> dict:
    """Ask LLM to write matplotlib/seaborn code, then execute it."""
    graph_dir = state.get("_graph_dir", "./static/graphs")
    os.makedirs(graph_dir, exist_ok=True)

    # Use all files so LLM can choose
    files_to_use = state.get("uploaded_files", []) + state.get("cleaned_files", [])
    if not files_to_use:
        state["messages"].append({"role": "assistant", "content": "No files available to generate graphs."})
        return state

    file_vars = get_file_vars(files_to_use)
    file_vars_str = "\\n".join(f'  {k} = r"{v}"' for k, v in file_vars.items())
    
    workspace_context = build_workspace_context(state, file_vars)

    user_msg = ""
    for m in reversed(state.get("messages", [])):
        if m["role"] == "user":
            user_msg = m["content"]
            break

    prompt = GRAPH_CODER_PROMPT.format(
        workspace_context=workspace_context,
        user_message=user_msg,
        num_graphs=3,
        file_vars=file_vars_str,
        output_dir=graph_dir.replace("\\\\", "/"),
    )

    code = _llm_text(prompt, temperature=0.2)
    # Strip markdown fences
    if "```python" in code:
        code = code.split("```python")[1].split("```")[0]
    elif "```" in code:
        code = code.split("```")[1].split("```")[0]

    logger.info(f"Executing graph code ({len(code)} chars)")
    result = execute_python_code(
        code=code,
        file_vars=file_vars,
        output_dir=graph_dir,
        timeout=settings.code_exec_timeout,
    )

    state["generated_code"].append(code)
    if result["success"]:
        state["generated_graphs"].extend(result["saved_graphs"])
        logger.info(f"Generated {len(result['saved_graphs'])} graphs")
    else:
        logger.warning(f"Graph code execution failed: {result['error']}")
        state["error"] = f"Graph generation error: {result['error']}"

    return state


# ─── Node 5: Insight ─────────────────────────────────────────────────
async def insight_node(state: dict) -> dict:
    """Generate insights and conclusions from data summaries."""
    meta_str = state.get("file_summaries", {}).get("meta_str", "{}")
    graphs = [os.path.basename(g) for g in state.get("generated_graphs", [])]
    user_msg = ""
    for m in reversed(state.get("messages", [])):
        if m["role"] == "user":
            user_msg = m["content"]
            break

    prompt = INSIGHT_PROMPT.format(
        data_summary=meta_str[:5000],
        graph_descriptions=", ".join(graphs) if graphs else "none",
        user_message=user_msg,
    )
    result = _llm_json(prompt)

    state["insights"] = result.get("insights", [])
    state["conclusions"] = result.get("conclusions", "")

    # Add assistant message to conversation
    summary = (
        f"I've generated {len(state['insights'])} insights based on the data. "
        f"Check the Data Insights section below."
    )
    state["messages"].append({"role": "assistant", "content": summary})
    return state


# ─── Node 5.5: QNA ───────────────────────────────────────────────────
async def qna_node(state: dict) -> dict:
    """Generate Q&A pairs from data summaries."""
    meta_str = state.get("file_summaries", {}).get("meta_str", "{}")
    graphs = [os.path.basename(g) for g in state.get("generated_graphs", [])]
    user_msg = ""
    for m in reversed(state.get("messages", [])):
        if m["role"] == "user":
            user_msg = m["content"]
            break

    prompt = QNA_PROMPT.format(
        data_summary=meta_str[:5000],
        graph_descriptions=", ".join(graphs) if graphs else "none",
        user_message=user_msg,
    )
    result = _llm_json(prompt)

    state["qa_pairs"] = result.get("qa_pairs", [])

    # Add assistant message to conversation
    summary = (
        f"I've generated {len(state['qa_pairs'])} Q&A pairs based on the data. "
        f"Check the Key Findings section below."
    )
    state["messages"].append({"role": "assistant", "content": summary})
    return state


# ─── Node 6: Question ────────────────────────────────────────────────
async def question_node(state: dict) -> dict:
    """Answer a user question using existing data context."""
    meta_str = state.get("file_summaries", {}).get("meta_str", "{}")
    existing_insights = state.get("insights", [])
    messages = state.get("messages", [])
    user_msg = messages[-1]["content"] if messages else ""

    history_str = "\\n".join(
        f"{m['role'].upper()}: {m['content']}" for m in messages[-6:]
    )

    all_files = state.get("uploaded_files", []) + state.get("cleaned_files", [])
    file_vars = get_file_vars(all_files) if all_files else {}
    workspace_context = build_workspace_context(state, file_vars)

    prompt = QUESTION_PROMPT.format(
        workspace_context=workspace_context,
        file_metadata=meta_str[:4000] or "No files uploaded yet.",
        existing_insights=json.dumps(existing_insights),
        messages=history_str,
        user_message=user_msg,
    )
    answer = _llm_text(prompt, temperature=0.4)
    state["messages"].append({"role": "assistant", "content": answer})
    return state


# ─── Node 7: Greeting ────────────────────────────────────────────────
async def greeting_node(state: dict) -> dict:
    user_msg = state["messages"][-1]["content"] if state["messages"] else ""
    prompt = GREETING_PROMPT.format(user_message=user_msg)
    reply = _llm_text(prompt, temperature=0.6)
    state["messages"].append({"role": "assistant", "content": reply})
    return state
