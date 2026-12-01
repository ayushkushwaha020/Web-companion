"""
Pydantic models for the draft endpoint.
"""

from typing import Dict, Literal, Optional
from pydantic import BaseModel, Field


DraftType = Literal["email", "coursera_request", "product_description", "generic"]


class DraftRequest(BaseModel):
    type: DraftType
    context: str = Field(..., min_length=1, max_length=5000)
    instructions: str = Field(..., min_length=1, max_length=1000)
    humanize: bool = True


class DraftResponse(BaseModel):
    content: str
    metadata: Dict[str, str] = {}
