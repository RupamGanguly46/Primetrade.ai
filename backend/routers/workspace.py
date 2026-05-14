"""
Workspace router — file uploads, chat with AI agents, file management.
"""
from fastapi import APIRouter, HTTPException, UploadFile, File, Depends, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel
import os, uuid, shutil, json
from typing import Optional
import logging

from config import settings
from routers.auth import get_current_user
from agents.graph import run_agent

logger = logging.getLogger(__name__)
router = APIRouter()

# In-memory session store (use Redis/DB in production for multi-instance)
_sessions: dict[str, dict] = {}


def _user_upload_dir(uid: str) -> str:
    d = os.path.join(settings.upload_dir, uid)
    os.makedirs(d, exist_ok=True)
    return d


def _user_graph_dir(uid: str) -> str:
    d = os.path.join(settings.static_dir, "graphs", uid)
    os.makedirs(d, exist_ok=True)
    return d


def _user_cleaned_dir(uid: str) -> str:
    d = os.path.join(settings.static_dir, "cleaned", uid)
    os.makedirs(d, exist_ok=True)
    return d


def _get_session(uid: str) -> dict:
    if uid not in _sessions:
        _sessions[uid] = {
            "messages": [],
            "uploaded_files": [],
            "file_summaries": {},
            "generated_graphs": [],
            "generated_code": [],
            "insights": [],
            "conclusions": "",
            "qa_pairs": [],
            "cleaned_files": [],
            "error": None,
        }
    return _sessions[uid]


# ─── Upload ──────────────────────────────────────────────────────────
@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    uid = user["uid"]
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    content = await file.read()
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds {settings.max_upload_mb}MB limit",
        )

    file_id = str(uuid.uuid4())
    safe_name = f"{file_id}_{file.filename}"
    dest = os.path.join(_user_upload_dir(uid), safe_name)
    with open(dest, "wb") as f:
        f.write(content)

    session = _get_session(uid)
    session["uploaded_files"].append(dest)

    return {
        "file_id": file_id,
        "filename": file.filename,
        "path": dest,
        "size_bytes": len(content),
    }


# ─── List files ──────────────────────────────────────────────────────
@router.get("/files")
async def list_files(user: dict = Depends(get_current_user)):
    uid = user["uid"]
    session = _get_session(uid)

    def _file_info(path: str, file_type: str) -> dict:
        name = os.path.basename(path)
        size = os.path.getsize(path) if os.path.exists(path) else 0
        return {"name": name, "path": path, "size_bytes": size, "type": file_type}

    uploaded = [_file_info(p, "uploaded") for p in session["uploaded_files"] if os.path.exists(p)]
    
    # Read cleaned files directly from disk to ensure immediate UI updates mid-graph execution
    cleaned_dir = _user_cleaned_dir(uid)
    cleaned = []
    if os.path.exists(cleaned_dir):
        for fname in os.listdir(cleaned_dir):
            if fname.endswith(".csv"):
                cleaned.append(_file_info(os.path.join(cleaned_dir, fname), "cleaned"))
                
    return {"uploaded": uploaded, "cleaned": cleaned}


# ─── Delete file ─────────────────────────────────────────────────────
@router.delete("/files/{filename}")
async def delete_file(filename: str, type: Optional[str] = Query(None), user: dict = Depends(get_current_user)):
    uid = user["uid"]
    session = _get_session(uid)
    
    if type == "cleaned":
        target_dir = _user_cleaned_dir(uid)
        path = os.path.join(target_dir, filename)
        if not os.path.exists(path):
            raise HTTPException(status_code=404, detail="File not found")
        os.remove(path)
        session["cleaned_files"] = [p for p in session.get("cleaned_files", []) if p != path]
    else:
        target_dir = _user_upload_dir(uid)
        path = os.path.join(target_dir, filename)
        if not os.path.exists(path):
            raise HTTPException(status_code=404, detail="File not found")
        os.remove(path)
        session["uploaded_files"] = [p for p in session.get("uploaded_files", []) if p != path]
        
    return {"deleted": filename}


# ─── Download file ───────────────────────────────────────────────────
@router.get("/files/{filename}/download")
async def download_file(filename: str, user: dict = Depends(get_current_user)):
    uid = user["uid"]
    # Search in both upload and cleaned dirs
    for search_dir in [_user_upload_dir(uid), _user_cleaned_dir(uid)]:
        path = os.path.join(search_dir, filename)
        if os.path.exists(path):
            return FileResponse(path, filename=filename, media_type="text/csv")
    raise HTTPException(status_code=404, detail="File not found")


# ─── Chat ────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    message: str
    session_reset: bool = False


@router.post("/chat")
async def chat(body: ChatRequest, user: dict = Depends(get_current_user)):
    uid = user["uid"]
    if body.session_reset:
        _sessions.pop(uid, None)

    session = _get_session(uid)

    # Set output directories in session for agent use
    session["_graph_dir"] = _user_graph_dir(uid)
    session["_cleaned_dir"] = _user_cleaned_dir(uid)
    session["_uid"] = uid

    try:
        updated_session = await run_agent(session, body.message)
        _sessions[uid] = updated_session
        return {
            "messages": updated_session["messages"],
            "generated_graphs": [
                f"/static/graphs/{uid}/{os.path.basename(g)}"
                for g in updated_session["generated_graphs"]
                if os.path.exists(g)
            ],
            "insights": updated_session["insights"],
            "conclusions": updated_session["conclusions"],
            "qa_pairs": updated_session["qa_pairs"],
            "cleaned_files": [
                {
                    "name": os.path.basename(p),
                    "download_url": f"/api/workspace/files/{os.path.basename(p)}/download",
                }
                for p in updated_session["cleaned_files"]
                if os.path.exists(p)
            ],
            "generated_code": updated_session["generated_code"],
            "error": updated_session.get("error"),
        }
    except Exception as e:
        logger.exception("Agent error")
        raise HTTPException(status_code=500, detail=str(e))


# ─── List graphs ─────────────────────────────────────────────────────
@router.get("/graphs")
async def list_graphs(user: dict = Depends(get_current_user)):
    uid = user["uid"]
    session = _get_session(uid)
    return {
        "graphs": [
            f"/static/graphs/{uid}/{os.path.basename(g)}"
            for g in session["generated_graphs"]
            if os.path.exists(g)
        ]
    }


# ─── Reset session ───────────────────────────────────────────────────
@router.post("/reset")
async def reset_session(user: dict = Depends(get_current_user)):
    _sessions.pop(user["uid"], None)
    return {"reset": True}
