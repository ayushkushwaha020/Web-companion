"""
Pydantic models (request/response schemas) for the agent plan endpoint.
Keeping schemas in models/ decouples them from route logic.
"""

from typing import List, Literal, Optional
from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator


# ── Request ───────────────────────────────────────────────────────────────────

class FormField(BaseModel):
    tag: str
    type: Optional[str] = None
    name: Optional[str] = None
    id: Optional[str] = None
    placeholder: Optional[str] = None
    value: Optional[str] = None
    label: Optional[str] = None


class PageContext(BaseModel):
    text: str = Field(..., max_length=8000)
    url: str
    title: str
    forms: List[FormField] = Field(default_factory=list)


class PlanRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    command: str = Field(..., min_length=1, max_length=2000)
    page_context: PageContext = Field(
        ...,
        validation_alias=AliasChoices("page_context", "pageContext"),
    )
    screenshot: Optional[str] = None  # base64 PNG data URL
    humanize: bool = False

    @field_validator("screenshot")
    @classmethod
    def validate_screenshot(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.startswith("data:image/"):
            raise ValueError("screenshot must be a data URL (data:image/png;base64,...)")
        return v


# ── Response ──────────────────────────────────────────────────────────────────

ActionType = Literal["fill", "click", "inject_text", "scroll", "highlight"]


class AgentAction(BaseModel):
    action: ActionType
    selector: Optional[str] = None
    value: Optional[str] = None
    description: str


class AgentPlan(BaseModel):
    steps: List[AgentAction]
    summary: str
    confidence: float = Field(ge=0.0, le=1.0)


class PlanResponse(BaseModel):
    plan: AgentPlan
    drafted_content: Optional[str] = None
