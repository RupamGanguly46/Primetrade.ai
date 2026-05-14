"""
Auth router — verifies Firebase ID tokens.
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import firebase_admin
from firebase_admin import credentials, auth as firebase_auth
import os
import logging

from config import settings

logger = logging.getLogger(__name__)
router = APIRouter()
bearer = HTTPBearer(auto_error=False)

# ─── Firebase Admin init (singleton) ─────────────────────────────────
_firebase_initialized = False


def _init_firebase():
    global _firebase_initialized
    if _firebase_initialized:
        return
    cred_path = settings.firebase_credentials_path
    if os.path.exists(cred_path):
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred)
        _firebase_initialized = True
        logger.info("Firebase Admin initialized with service account.")
    else:
        logger.warning(
            f"Firebase credentials not found at {cred_path}. "
            "Auth verification will be mocked in development."
        )
        _firebase_initialized = True  # mark so we don't retry every request


_init_firebase()


# ─── Dependency: get current user from Bearer token ──────────────────
async def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(bearer),
) -> dict:
    if creds is None:
        raise HTTPException(status_code=401, detail="Missing Authorization header")
    token = creds.credentials
    cred_path = settings.firebase_credentials_path
    if not os.path.exists(cred_path):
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
    cred_path = settings.firebase_credentials_path
    if not os.path.exists(cred_path):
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
