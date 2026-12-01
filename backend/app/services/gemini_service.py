"""
GeminiService — wraps the google-genai SDK for plan generation and drafting.
All Gemini API calls are isolated here; routes never import the SDK directly.
Supports:
  - Per-request BYOK (X-Gemini-Api-Key header) or server key pool failover
  - Compact token-efficient prompts
  - Automatic retry + model fallback on 429/503
"""

import asyncio
import base64
import json
import logging
import re
from typing import List, Optional

import google.genai as genai
from google.genai import errors as genai_errors
from google.genai import types as genai_types

from app.core.config import get_settings
from app.models.plan import AgentAction, AgentPlan, FormField, PlanRequest
from app.models.draft import DraftRequest, DraftResponse

logger = logging.getLogger(__name__)

_TRANSIENT_STATUS_CODES = {429, 500, 502, 503, 504}
_QUOTA_ROTATE_CODES = {429, 403}

_PLAN_SYSTEM_PROMPT = """\
You are OverlayAgent, a browser task planner.
Given a command and page context, output ONLY valid JSON matching:
{"summary":"1-sentence summary","confidence":0.85,"steps":[{"action":"fill|click|inject_text|scroll|highlight","selector":"CSS selector","value":"text if needed","description":"short step label"}]}
Rules:
- Prefer #id, then [name="..."], then [placeholder="..."] selectors.
- Never auto-submit forms; if submit is needed, prefix description with "⚠️ Submit (confirm): ".
- Be concise; emit only required steps."""

_DRAFT_SYSTEM_PROMPT = """\
You are OverlayAgent, a concise writing assistant. {humanize_note}
Output ONLY the requested text with no preamble.
For emails, format with Subject:, To:, and Body."""

_HUMANIZE_NOTE = "Write naturally like a real person, avoiding stiff AI phrasing."


class UpstreamUnavailableError(Exception):
    """Raised when Gemini models are temporarily unavailable or rate-limited."""

    def __init__(self, message: str, status_code: int = 503) -> None:
        super().__init__(message)
        self.status_code = status_code


class GeminiService:
    def __init__(self) -> None:
        settings = get_settings()
        self._server_keys: List[str] = settings.all_gemini_keys
        self._model = settings.gemini_model
        self._vision_model = settings.gemini_vision_model
        self._fallback_models = settings.gemini_fallback_models
        self._clients: dict[str, genai.Client] = {}
        self._key_cursor = 0

    def _get_client(self, api_key: str) -> genai.Client:
        if api_key not in self._clients:
            self._clients[api_key] = genai.Client(api_key=api_key)
        return self._clients[api_key]

    def _resolve_keys(self, user_api_key: Optional[str]) -> List[str]:
        """
        Orders keys to try: user-supplied BYOK key first (if provided),
        then server keys rotated by cursor so load spreads evenly.
        """
        keys: List[str] = []
        if user_api_key and user_api_key.strip():
            keys.append(user_api_key.strip())

        if self._server_keys:
            idx = self._key_cursor % len(self._server_keys)
            rotated = self._server_keys[idx:] + self._server_keys[:idx]
            self._key_cursor = (self._key_cursor + 1) % len(self._server_keys)
            for k in rotated:
                if k not in keys:
                    keys.append(k)

        if not keys:
            raise UpstreamUnavailableError(
                "No Gemini API key configured. Add one in Extension Settings or server env.",
                status_code=503,
            )
        return keys

    async def generate_plan(
        self, request: PlanRequest, user_api_key: Optional[str] = None
    ) -> AgentPlan:
        """
        Calls Gemini with compact page context (and optional screenshot) to
        produce a structured action plan.
        """
        contents = self._build_plan_contents(request)
        preferred = self._vision_model if request.screenshot else self._model

        response = await self._generate_with_fallback(
            contents=contents,
            config=genai_types.GenerateContentConfig(
                system_instruction=_PLAN_SYSTEM_PROMPT,
                response_mime_type="application/json",
                temperature=0.2,
                max_output_tokens=800,
            ),
            preferred_model=preferred,
            user_api_key=user_api_key,
        )

        raw = response.text or ""
        logger.debug("Raw plan response: %s", raw[:400])
        return self._parse_plan(raw)

    async def generate_draft(
        self, request: DraftRequest, user_api_key: Optional[str] = None
    ) -> DraftResponse:
        """Generates drafted text content with compact token limits."""
        humanize_note = _HUMANIZE_NOTE if request.humanize else ""
        system = _DRAFT_SYSTEM_PROMPT.format(humanize_note=humanize_note)

        prompt = (
            f"Type: {request.type}\n"
            f"Context:\n{request.context[:2500]}\n\n"
            f"Instructions: {request.instructions}"
        )

        response = await self._generate_with_fallback(
            contents=[prompt],
            config=genai_types.GenerateContentConfig(
                system_instruction=system,
                temperature=0.7 if request.humanize else 0.3,
                max_output_tokens=700,
            ),
            preferred_model=self._model,
            user_api_key=user_api_key,
        )

        content = response.text or ""
        metadata = self._extract_email_metadata(content) if request.type == "email" else {}
        return DraftResponse(content=content, metadata=metadata)

    # ── Private Helpers ───────────────────────────────────────────────────────

    async def _generate_with_fallback(
        self,
        *,
        contents: list,
        config: genai_types.GenerateContentConfig,
        preferred_model: str,
        user_api_key: Optional[str] = None,
    ):
        """
        Rotates through available API keys and fallback models when hitting
        rate limits (429) or transient high-demand errors (503).
        """
        keys = self._resolve_keys(user_api_key)
        models: List[str] = list(
            dict.fromkeys([preferred_model, self._model, *self._fallback_models])
        )
        last_exc: Optional[genai_errors.APIError] = None

        for api_key in keys:
            client = self._get_client(api_key)
            for model_name in models:
                for attempt in range(2):
                    try:
                        return await client.aio.models.generate_content(
                            model=model_name,
                            contents=contents,
                            config=config,
                        )
                    except genai_errors.APIError as exc:
                        last_exc = exc
                        code = getattr(exc, "code", None)
                        if code in _QUOTA_ROTATE_CODES:
                            logger.warning(
                                "Key/quota error (%s) on model=%s; switching key/model",
                                code,
                                model_name,
                            )
                            break  # switch model or next key
                        if code in _TRANSIENT_STATUS_CODES:
                            logger.warning(
                                "Gemini transient error | model=%s attempt=%d code=%s",
                                model_name,
                                attempt + 1,
                                code,
                            )
                            if attempt == 0:
                                await asyncio.sleep(0.4)
                                continue
                            break
                        if code == 404:
                            logger.warning(
                                "Gemini model unavailable (%s), trying fallback",
                                model_name,
                            )
                            break
                        raise

        code = getattr(last_exc, "code", 503) or 503
        status_code = code if code in (429, 503) else 503
        if status_code == 429:
            msg = (
                "Free-tier API quota reached. Wait a few seconds, or add your own "
                "free Gemini API key in Settings."
            )
        else:
            msg = (
                "Gemini models are temporarily busy (high demand). "
                "Please try again in a few seconds."
            )
        raise UpstreamUnavailableError(msg, status_code=status_code) from last_exc

    def _build_plan_contents(self, request: PlanRequest) -> list:
        """Constructs a token-lean prompt from page context and optional screenshot."""
        ctx = request.page_context
        has_forms = len(ctx.forms) > 0
        text_budget = 1200 if has_forms else 2200

        lines = [
            f"Cmd: {request.command}",
            f"URL: {ctx.url}",
            f"Title: {ctx.title}",
        ]

        trimmed_text = " ".join(ctx.text[:text_budget].split())
        if trimmed_text:
            lines.append(f"Text: {trimmed_text}")

        if has_forms:
            lines.append(f"Fields ({min(len(ctx.forms), 25)}):")
            for i, f in enumerate(ctx.forms[:25]):
                lines.append(f"  [{i}] {self._format_field(f)}")

        parts: list = ["\n".join(lines)]

        if request.screenshot:
            try:
                header, encoded = request.screenshot.split(",", 1)
                mime = "image/jpeg" if "jpeg" in header or "jpg" in header else "image/png"
                image_bytes = base64.b64decode(encoded)
                parts.insert(
                    0,
                    genai_types.Part.from_bytes(data=image_bytes, mime_type=mime),
                )
            except Exception as exc:
                logger.warning("Failed to decode screenshot: %s", exc)

        return parts

    @staticmethod
    def _format_field(f: FormField) -> str:
        """Formats only non-empty attributes to minimise prompt tokens."""
        attrs = [f.tag]
        if f.type and f.type != "text":
            attrs.append(f"type={f.type}")
        if f.id:
            attrs.append(f"id={f.id}")
        if f.name:
            attrs.append(f"name={f.name}")
        if f.label:
            attrs.append(f"label={f.label[:40]}")
        if f.placeholder:
            attrs.append(f"ph={f.placeholder[:40]}")
        if f.value:
            attrs.append(f"val={f.value[:40]}")
        return " ".join(attrs)

    @staticmethod
    def _parse_plan(raw: str) -> AgentPlan:
        """Parses the LLM JSON output into a typed AgentPlan."""
        try:
            data = json.loads(raw)
        except json.JSONDecodeError as exc:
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
