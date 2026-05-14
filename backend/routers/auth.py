"""
Auth router — verifies Firebase ID tokens.
Supports two credential modes:
  1. File: FIREBASE_CREDENTIALS_PATH (default: ./firebase-service-account.json)
  2. Env var: FIREBASE_CREDENTIALS_JSON (JSON string) — used in production (EC2/Docker)
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import firebase_admin
from firebase_admin import credentials, auth as firebase_auth
import os
import json
import logging

from config import settings

logger = logging.getLogger(__name__)
router = APIRouter()
bearer = HTTPBearer(auto_error=False)

# ─── Firebase Admin init (singleton) ─────────────────────────────────
_firebase_initialized = False


def _init_firebase():
    """
    Initialize Firebase Admin SDK.
    Priority:
      1. FIREBASE_CREDENTIALS_JSON env var (JSON string) — ideal for EC2/Docker
      2. File at FIREBASE_CREDENTIALS_PATH — local dev
      3. Neither found → mock mode (dev only, auth will be skipped)
    """
    global _firebase_initialized
    if _firebase_initialized:
        return

    # Mode 1: Inline JSON string from environment variable
    cred_json_str = os.environ.get("FIREBASE_CREDENTIALS_JSON", "").strip()
    if cred_json_str:
        try:
            cred_dict = json.loads(cred_json_str)
            cred = credentials.Certificate(cred_dict)
            firebase_admin.initialize_app(cred)
            _firebase_initialized = True
            logger.info("Firebase Admin initialized from FIREBASE_CREDENTIALS_JSON env var.")
            return
        except Exception as e:
            logger.error(f"Failed to parse FIREBASE_CREDENTIALS_JSON: {e}")

    # Mode 2: Service account JSON file
    cred_path = settings.firebase_credentials_path
    if os.path.exists(cred_path):
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred)
        _firebase_initialized = True
        logger.info("Firebase Admin initialized from service account file.")
        return

    # Mode 3: Dev mock — no credentials found
    logger.warning(
        "No Firebase credentials found (file or env var). "
        "Auth verification will be mocked — DO NOT use in production."
    )
    _firebase_initialized = True  # mark so we don't retry every request


_init_firebase()


def _is_firebase_ready() -> bool:
    """Check if Firebase was initialized with real credentials (not mock mode)."""
    cred_json_str = os.environ.get("FIREBASE_CREDENTIALS_JSON", "").strip()
    cred_path = settings.firebase_credentials_path
    return bool(cred_json_str) or os.path.exists(cred_path)


# ─── Dependency: get current user from Bearer token ──────────────────
async def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(bearer),
) -> dict:
    if creds is None:
        raise HTTPException(status_code=401, detail="Missing Authorization header")
    token = creds.credentials

    if not _is_firebase_ready():
        # Dev mode: return mock user
        logger.warning("Firebase credentials missing — using dev mock user")
        return {"uid": "dev-user", "email": "dev@primetrade.ai"}

    try:
        decoded = firebase_auth.verify_id_token(token)
        return {"uid": decoded["uid"], "email": decoded.get("email", "")}
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {e}")


# ─── Routes ──────────────────────────────────────────────────────────
class VerifyRequest(BaseModel):
    id_token: str


@router.post("/verify")
async def verify_token(body: VerifyRequest):
    """Verify a Firebase ID token and return user info."""
    if not _is_firebase_ready():
        return {"uid": "dev-user", "email": "dev@primetrade.ai", "dev_mode": True}
    try:
        decoded = firebase_auth.verify_id_token(body.id_token)
        return {
            "uid": decoded["uid"],
            "email": decoded.get("email", ""),
            "name": decoded.get("name", ""),
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {e}")
