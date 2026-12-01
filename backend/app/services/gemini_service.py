"""
GeminiService — wraps the google-genai SDK for plan generation and drafting.
All Gemini API calls are isolated here; routes never import the SDK directly.
"""

import base64
import json
import logging
import re
from typing import Optional

import google.genai as genai
from google.genai import types as genai_types

from app.core.config import get_settings
from app.models.plan import AgentAction, AgentPlan, PageContext, PlanRequest
from app.models.draft import DraftRequest, DraftResponse

logger = logging.getLogger(__name__)

_PLAN_SYSTEM_PROMPT = """\
You are OverlayAgent, an AI that helps users automate tasks in their browser.
Given a user command and the current page context (URL, title, visible text, and form fields),
produce a JSON action plan to fulfil the command.

Rules:
- Output ONLY valid JSON — no markdown fences, no commentary.
- Each step must have: action, description, and optionally selector and/or value.
- Valid actions: fill, click, inject_text, scroll, highlight.
- Use CSS selectors (prefer id > name > placeholder-based selectors).
- Never auto-submit forms. If a submit action is needed, include it but mark description as "⚠️ Submit — user must confirm".
- Keep steps minimal and targeted.
- confidence must be between 0.0 and 1.0.

Output schema:
{
  "summary": "One sentence describing what will happen.",
  "confidence": 0.85,
  "steps": [
    {"action": "fill", "selector": "#product-title", "value": "...", "description": "Fill product title"},
    ...
  ]
}
"""

_DRAFT_SYSTEM_PROMPT = """\
You are OverlayAgent, an AI writing assistant.
Write clear, professional, human-sounding text based on the user's context and instructions.
{humanize_note}
Output ONLY the final text — no preamble, no labels, no markdown unless it's part of the requested content.
For emails: include Subject, To, and Body separated by newlines with labels.
For product descriptions: use the platform's expected format.
"""

_HUMANIZE_NOTE = "Make the output sound authentically human — natural sentence flow, mild imperfections, conversational where appropriate."


class GeminiService:
    def __init__(self) -> None:
        settings = get_settings()
        if not settings.has_gemini_key:
            raise EnvironmentError(
                "GEMINI_API_KEY is not set. Add it to your .env file."
            )
        self._client = genai.Client(api_key=settings.gemini_api_key)
        self._model = settings.gemini_model

    async def generate_plan(self, request: PlanRequest) -> AgentPlan:
        """
        Calls Gemini with page context (and optionally a screenshot) to produce
        a structured action plan.
        """
        contents = self._build_plan_contents(request)

        response = await self._client.aio.models.generate_content(
            model=self._model,
            contents=contents,
            config=genai_types.GenerateContentConfig(
                system_instruction=_PLAN_SYSTEM_PROMPT,
                response_mime_type="application/json",
                temperature=0.2,
                max_output_tokens=2048,
            ),
        )

        raw = response.text or ""
        logger.debug("Raw plan response: %s", raw[:500])

        return self._parse_plan(raw)

    async def generate_draft(self, request: DraftRequest) -> DraftResponse:
        """
        Generates drafted text content (email, product description, etc.).
        """
        humanize_note = _HUMANIZE_NOTE if request.humanize else ""
        system = _DRAFT_SYSTEM_PROMPT.format(humanize_note=humanize_note)

        prompt = (
            f"Type: {request.type}\n"
            f"Context:\n{request.context}\n\n"
            f"Instructions: {request.instructions}"
        )

        response = await self._client.aio.models.generate_content(
            model=self._model,
            contents=[prompt],
            config=genai_types.GenerateContentConfig(
                system_instruction=system,
                temperature=0.7 if request.humanize else 0.3,
                max_output_tokens=2048,
            ),
        )

        content = response.text or ""
        metadata = self._extract_email_metadata(content) if request.type == "email" else {}

        return DraftResponse(content=content, metadata=metadata)

    # ── Private Helpers ───────────────────────────────────────────────────────

    def _build_plan_contents(self, request: PlanRequest) -> list:
        """Constructs the multimodal content list for the planning call."""
        ctx = request.page_context
        text_part = (
            f"Command: {request.command}\n\n"
            f"Page URL: {ctx.url}\n"
            f"Page title: {ctx.title}\n\n"
            f"Visible text (truncated):\n{ctx.text[:4000]}\n\n"
            f"Form fields ({len(ctx.forms)} found):\n"
            + "\n".join(
                f"  [{i}] tag={f.tag} id={f.id!r} name={f.name!r} "
                f"placeholder={f.placeholder!r} label={f.label!r}"
                for i, f in enumerate(ctx.forms[:30])
            )
        )

        parts: list = [text_part]

        if request.screenshot:
            # Strip the data URL prefix to get raw base64
            try:
                _, encoded = request.screenshot.split(",", 1)
                image_bytes = base64.b64decode(encoded)
                parts.insert(
                    0,
                    genai_types.Part.from_bytes(
                        data=image_bytes, mime_type="image/png"
                    ),
                )
            except Exception as exc:
                logger.warning("Failed to decode screenshot: %s", exc)

        return parts

    @staticmethod
    def _parse_plan(raw: str) -> AgentPlan:
        """Parses the LLM JSON output into a typed AgentPlan."""
        try:
            data = json.loads(raw)
        except json.JSONDecodeError as exc:
            # Try extracting JSON from prose (belt-and-suspenders)
            match = re.search(r"\{.*\}", raw, re.DOTALL)
            if match:
                try:
                    data = json.loads(match.group())
                except json.JSONDecodeError:
                    raise ValueError(f"Cannot parse plan JSON: {exc}") from exc
            else:
                raise ValueError(f"Cannot parse plan JSON: {exc}") from exc

        steps = [AgentAction(**step) for step in data.get("steps", [])]
        return AgentPlan(
            steps=steps,
            summary=data.get("summary", "Agent plan generated."),
            confidence=float(data.get("confidence", 0.7)),
        )

    @staticmethod
    def _extract_email_metadata(content: str) -> dict[str, str]:
        """Extracts Subject:, To: lines from a drafted email into a dict."""
        metadata: dict[str, str] = {}
        for line in content.splitlines():
            for key in ("Subject", "To", "CC", "BCC"):
                if line.strip().lower().startswith(f"{key.lower()}:"):
                    metadata[key.lower()] = line.split(":", 1)[-1].strip()
        return metadata
