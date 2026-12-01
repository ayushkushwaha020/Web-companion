"""Health check endpoint."""

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class HealthResponse(BaseModel):
    status: str
    version: str


@router.get("/", response_model=HealthResponse, summary="Root status")
@router.get("/health", response_model=HealthResponse, summary="API health check")
async def health() -> HealthResponse:
    return HealthResponse(status="ok", version="0.1.0")
