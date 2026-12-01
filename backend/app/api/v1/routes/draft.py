"""
/api/v1/draft — generates drafted text content (email, product descriptions, etc.).
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.models.draft import DraftRequest, DraftResponse
from app.services.gemini_service import GeminiService, UpstreamUnavailableError
from app.api.v1.routes.plan import get_gemini_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/draft", response_model=DraftResponse, summary="Generate drafted content")
async def create_draft(
    request: DraftRequest,
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
    service: GeminiService = Depends(get_gemini_service),
) -> DraftResponse:
    """
    Generates a human-sounding draft (email, Coursera request, product description)
    based on the provided context and instructions.
    """
    logger.info(
        "Draft request | type=%s humanize=%s byok=%s",
        request.type,
        request.humanize,
        bool(x_gemini_api_key),
    )

    try:
        result = await service.generate_draft(request, user_api_key=x_gemini_api_key)
    except UpstreamUnavailableError as exc:
        logger.warning("Draft generation upstream unavailable: %s", exc)
        raise HTTPException(
            status_code=exc.status_code,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("Draft generation failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Draft generation failed: {exc!s}",
        ) from exc

    logger.info("Draft ready | chars=%d", len(result.content))
    return result
