"""
FastAPI application entry point.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os
import logging
import warnings

# Suppress library deprecation warnings for cleaner logs
warnings.filterwarnings("ignore", category=FutureWarning, module="langchain_google_genai")
warnings.filterwarnings("ignore", category=DeprecationWarning)

from config import settings
from routers import homepage, workspace, auth

logging.basicConfig(
    level=logging.INFO,
    format="%(levelname)-8s %(name)s - %(message)s",
)
logger = logging.getLogger("primetrade")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Primetrade.ai API starting up…")
    yield
    logger.info("Primetrade.ai API shutting down…")


app = FastAPI(
    title="Primetrade.ai API",
    version="1.0.0",
    description="AI-powered trading data analysis platform",
    lifespan=lifespan,
)

# ─── CORS ────────────────────────────────────────────────────────────
origins = settings.cors_origins_list
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Static file mounts ──────────────────────────────────────────────
# Workspace-generated graphs and cleaned CSVs
app.mount(
    "/static",
    StaticFiles(directory=settings.static_dir),
    name="static",
)

# Pre-computed homepage graphs and data
if os.path.isdir(settings.precomputed_dir):
    app.mount(
        "/precomputed",
        StaticFiles(directory=settings.precomputed_dir),
        name="precomputed",
    )

# ─── Routers ─────────────────────────────────────────────────────────
app.include_router(homepage.router, prefix="/api/homepage", tags=["homepage"])
app.include_router(workspace.router, prefix="/api/workspace", tags=["workspace"])
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])


@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "ok", "version": "1.0.0"}
