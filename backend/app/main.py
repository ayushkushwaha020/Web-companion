"""
OverlayAgent — FastAPI Backend
Entry point. Wires up CORS, routers, and global exception handling.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.routes import plan, draft, health
from app.core.config import get_settings
from app.core.logging import setup_logging

settings = get_settings()
setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle hook."""
    yield
    # Add cleanup (e.g., close DB connections) here if needed.


app = FastAPI(
    title="OverlayAgent API",
    version="0.1.0",
    description="Backend for the OverlayAgent Chrome extension — screen-aware task automation via Gemini.",
    lifespan=lifespan,
)

# ── CORS ─────────────────────────────────────────────────────────────────────
# Chrome extensions call from chrome-extension:// origins.
# In production, lock this down to your extension's specific origin.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Global Exception Handler ─────────────────────────────────────────────────

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {exc!s}"},
    )

# ── Routers ───────────────────────────────────────────────────────────────────

app.include_router(health.router, tags=["Health"])
app.include_router(plan.router, prefix="/api/v1", tags=["Agent"])
app.include_router(draft.router, prefix="/api/v1", tags=["Draft"])
