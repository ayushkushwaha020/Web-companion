"""
/api/v1/plan — generates a structured action plan from page context + command.
"""

import logging
from functools import lru_cache
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.models.plan import PlanRequest, PlanResponse
from app.services.gemini_service import GeminiService, UpstreamUnavailableError

logger = logging.getLogger(__name__)
router = APIRouter()


@lru_cache(maxsize=1)
def _get_gemini_service() -> GeminiService:
    """Lazily initialised singleton."""
    return GeminiService()


def get_gemini_service() -> GeminiService:
    return _get_gemini_service()


@router.post("/plan", response_model=PlanResponse, summary="Generate agent action plan")
async def create_plan(
    request: PlanRequest,
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
    service: GeminiService = Depends(get_gemini_service),
) -> PlanResponse:
    """
    Accepts the user's command and current page context (optionally with a
    screenshot), returns a structured step-by-step action plan.
    """
    logger.info(
        "Planning request | url=%s command=%r has_screenshot=%s byok=%s",
        request.page_context.url,
        request.command[:80],
        bool(request.screenshot),
        bool(x_gemini_api_key),
    )

    try:
        plan = await service.generate_plan(request, user_api_key=x_gemini_api_key)
    except UpstreamUnavailableError as exc:
        logger.warning("Plan generation upstream unavailable: %s", exc)
        raise HTTPException(
            status_code=exc.status_code,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("Plan generation failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Plan generation failed: {exc!s}",
        ) from exc

    logger.info("Plan ready | steps=%d confidence=%.2f", len(plan.steps), plan.confidence)
    return PlanResponse(plan=plan)
