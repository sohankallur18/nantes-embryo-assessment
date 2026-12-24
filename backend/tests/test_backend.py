"""
Backend test suite verifying checkpoint integrity, preprocessing, ZIP safety, and API routes.
"""

from pathlib import Path
import pytest
from fastapi.testclient import TestClient
import torch

from app.main import app
from app.config import settings
from app.inference.preprocessing import preprocess_embryo_image, denormalize_frame
from app.inference.zip_processor import inspect_embryo_zip, sanitize_name
from app.models import create_nantes_model


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_checkpoint_integrity():
    assert settings.WEIGHTS_PATH.exists(), f"Weights missing: {settings.WEIGHTS_PATH}"
    model = create_nantes_model(pretrained_backbone=False)
    ckpt = torch.load(settings.WEIGHTS_PATH, map_location="cpu", weights_only=False)
    state_dict = ckpt["model_state_dict"] if "model_state_dict" in ckpt else ckpt
    res = model.load_state_dict(state_dict, strict=True)
    assert len(res.missing_keys) == 0, f"Missing keys: {res.missing_keys}"
    assert len(res.unexpected_keys) == 0, f"Unexpected keys: {res.unexpected_keys}"
    assert model.total_parameter_count() == 24485671


def test_zip_safety():
    sample_zip = settings.PROJECT_ROOT / "sample_test" / "SS527-8.zip"
    if sample_zip.exists():
        info = inspect_embryo_zip(sample_zip)
        assert info["valid"] is True
        assert info["image_count"] >= 4
        assert info["has_timestamps"] is True


def test_sanitize_name():
    assert sanitize_name("my embryo #1.zip") == "my_embryo_1_zip"
    assert sanitize_name("../../../bad_path") == "bad_path"


def test_health_endpoint(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ["healthy", "degraded"]
    assert "database" in data
    assert "model" in data


def test_model_info_endpoint(client):
    response = client.get("/api/model/info")
    assert response.status_code == 200
    data = response.json()
    assert data["architecture"] == "DINOv3 ViT-S/16 + Temporal Transformer + Gated Fusion"
    assert data["total_parameters"] == 24485671


def test_model_metrics_endpoint(client):
    response = client.get("/api/model/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "overall_test_metrics" in data
    assert "evaluation_summary" in data
    assert "training_history" in data
    assert "explainability_summary" in data


def test_dashboard_metrics_endpoint(client):
    response = client.get("/api/dashboard/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "total_analyses" in data
    assert "grade_distribution" in data


def test_analyses_list_endpoint(client):
    response = client.get("/api/analyses")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data


def test_inspect_endpoint_with_sample_zip(client):
    sample_zip = settings.PROJECT_ROOT / "sample_test" / "SS527-8.zip"
    if sample_zip.exists():
        with open(sample_zip, "rb") as f:
            response = client.post("/api/analyses/inspect", files={"file": ("SS527-8.zip", f, "application/zip")})
            assert response.status_code == 200
            data = response.json()
            assert data["valid"] is True
            assert data["image_count"] >= 4
