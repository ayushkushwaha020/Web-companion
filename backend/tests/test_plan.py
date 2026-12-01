"""
Tests for the /api/v1/plan endpoint.
Run with: pytest backend/tests/ -v
"""

import json
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from fastapi.testclient import TestClient

from app.main import app
from app.models.plan import AgentPlan, AgentAction
from app.services.gemini_service import UpstreamUnavailableError


SAMPLE_PAGE_CONTEXT = {
    "text": "Meesho product listing page. Enter product title, description, price.",
    "url": "https://supplier.meesho.com/listing/new",
    "title": "New Listing | Meesho Supplier",
    "forms": [
        {
            "tag": "input",
            "type": "text",
            "name": "product_title",
            "id": "product-title",
            "placeholder": "Enter product title",
            "value": None,
            "label": "Product Title",
        }
    ],
}

SAMPLE_PLAN = AgentPlan(
    summary="Fill product title on the Meesho listing form.",
    confidence=0.90,
    steps=[
        AgentAction(
            action="fill",
            selector="#product-title",
            value="Beautiful Floral Kurti — Size M",
            description="Fill product title field",
        )
    ],
)


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


@patch("app.api.v1.routes.plan._get_gemini_service")
def test_plan_success(mock_service_factory, client):
    mock_service = MagicMock()
    mock_service.generate_plan = AsyncMock(return_value=SAMPLE_PLAN)
    mock_service_factory.return_value = mock_service

    payload = {
        "command": "Fill the product title with a catchy name for a floral kurti",
        "page_context": SAMPLE_PAGE_CONTEXT,
        "humanize": True,
    }

    response = client.post("/api/v1/plan", json=payload)
    assert response.status_code == 200

    data = response.json()
    assert "plan" in data
    assert data["plan"]["confidence"] == 0.90
    assert len(data["plan"]["steps"]) == 1
    assert data["plan"]["steps"][0]["action"] == "fill"


def test_plan_missing_command(client):
    payload = {
        "command": "",
        "page_context": SAMPLE_PAGE_CONTEXT,
    }
    response = client.post("/api/v1/plan", json=payload)
    assert response.status_code == 422  # Pydantic validation error


def test_plan_invalid_screenshot(client):
    payload = {
        "command": "Fill the form",
        "page_context": SAMPLE_PAGE_CONTEXT,
        "screenshot": "not-a-data-url",
    }
    response = client.post("/api/v1/plan", json=payload)
    assert response.status_code == 422


@patch("app.api.v1.routes.plan._get_gemini_service")
def test_plan_upstream_unavailable(mock_service_factory, client):
    mock_service = MagicMock()
    mock_service.generate_plan = AsyncMock(
        side_effect=UpstreamUnavailableError(
            "Gemini models are temporarily experiencing high demand.",
            status_code=503,
        )
    )
    mock_service_factory.return_value = mock_service

    payload = {
        "command": "Fill the form",
        "page_context": SAMPLE_PAGE_CONTEXT,
    }
    response = client.post("/api/v1/plan", json=payload)
    assert response.status_code == 503
    assert "high demand" in response.json()["detail"].lower()
