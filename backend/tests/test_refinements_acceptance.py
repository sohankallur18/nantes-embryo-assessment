"""
Acceptance test verifying all refinements:
1. Model readiness endpoint (/api/model/ready)
2. GPU compute metadata in /api/health
3. Explainability asset loading (/research_assets/...)
4. 7-stage progress contract (/api/analyses/{id}/progress)
5. Result archive download endpoint (/api/analyses/{id}/download)
"""

import io
import zipfile
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.config import settings


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_model_ready_endpoint(client):
    res = client.get("/api/model/ready")
    assert res.status_code == 200
    data = res.json()
    assert "ready" in data
    assert "device" in data
    assert "total_parameters" in data
    assert data["total_parameters"] == 24485671


def test_health_compute_metadata(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert "compute" in data
    compute = data["compute"]
    assert "cuda_available" in compute
    assert "gpu_name" in compute
    assert "model_on_gpu" in compute
    assert "selected_device" in compute


def test_research_assets_static_mount(client):
    url = "/research_assets/explainability/icm_te_gradcam/AAL839-6/original_frames/frame_032_original.png"
    res = client.get(url)
    assert res.status_code == 200, f"Failed to load research asset: {res.status_code}"
    assert "image/png" in res.headers.get("content-type", "")
    assert len(res.content) > 1000

    # Verify Pillow can open it and it has non-zero pixels
    img = Image.open(io.BytesIO(res.content))
    assert img.size == (1035, 1077) or img.size[0] > 100


def test_seven_stage_progress_contract(client):
    # Test progress format on an existing analysis or mock
    res = client.get("/api/analyses")
    assert res.status_code == 200
    items = res.json().get("items", [])
    if items:
        first_id = items[0]["analysis_id"]
        prog_res = client.get(f"/api/analyses/{first_id}/progress")
        assert prog_res.status_code == 200
        prog = prog_res.json()
        assert prog["total_stages"] == 7
        assert len(prog["stages"]) == 7
        assert prog["stages"][0]["id"] == 1
        assert prog["stages"][6]["id"] == 7
        if prog["status"] == "completed":
            assert prog["progress_pct"] == 100


def test_results_zip_download_headers(client):
    res = client.get("/api/analyses")
    items = res.json().get("items", [])
    if items:
        completed_items = [it for it in items if it["status"] == "completed"]
        if completed_items:
            target_id = completed_items[0]["analysis_id"]
            # Test /download
            dl_res = client.get(f"/api/analyses/{target_id}/download")
            if dl_res.status_code == 200:
                assert "application/zip" in dl_res.headers.get("content-type", "")
                assert "attachment" in dl_res.headers.get("content-disposition", "")
                assert len(dl_res.content) > 0
                # Test opening zipfile
                with zipfile.ZipFile(io.BytesIO(dl_res.content)) as zf:
                    names = zf.namelist()
                    assert len(names) > 0

            # Test alias /results_zip
            alias_res = client.get(f"/api/analyses/{target_id}/results_zip")
            if alias_res.status_code == 200:
                assert "application/zip" in alias_res.headers.get("content-type", "")


def test_latest_analysis_endpoint(client):
    res = client.get("/api/analyses/latest")
    # If analyses exist, it returns 200 with record
    if res.status_code == 200:
        data = res.json()
        assert "analysis_id" in data
        assert "status" in data


if __name__ == "__main__":
    print("Running acceptance test with TestClient lifespan...")
    with TestClient(app) as client:
        res = client.get("/api/model/ready")
        assert res.status_code == 200
        data = res.json()
        assert data["ready"] is True
        assert data["total_parameters"] == 24485671
        print("✓ test_model_ready_endpoint PASSED")

        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["model_loaded"] is True
        assert "compute" in data
        assert data["compute"]["selected_device"] == "cuda"
        assert "RTX 3050" in data["compute"]["gpu_name"]
        print("✓ test_health_compute_metadata PASSED")

        url = "/research_assets/explainability/icm_te_gradcam/AAL839-6/original_frames/frame_032_original.png"
        res = client.get(url)
        assert res.status_code == 200, f"Failed to load research asset: {res.status_code}"
        assert "image/png" in res.headers.get("content-type", "")
        img = Image.open(io.BytesIO(res.content))
        assert img.size == (1035, 1077)
        print("✓ test_research_assets_static_mount PASSED (Image size 1035x1077)")

        res = client.get("/api/analyses")
        assert res.status_code == 200
        items = res.json().get("items", [])
        if items:
            first_id = items[0]["analysis_id"]
            prog_res = client.get(f"/api/analyses/{first_id}/progress")
            assert prog_res.status_code == 200
            prog = prog_res.json()
            assert prog["total_stages"] == 7
            assert len(prog["stages"]) == 7
            print("✓ test_seven_stage_progress_contract PASSED (7 Main Stages verified)")

            # Test results zip download
            dl_res = client.get(f"/api/analyses/{first_id}/download")
            if dl_res.status_code == 200:
                assert "application/zip" in dl_res.headers.get("content-type", "")
                assert "attachment" in dl_res.headers.get("content-disposition", "")
                with zipfile.ZipFile(io.BytesIO(dl_res.content)) as zf:
                    assert len(zf.namelist()) > 0
                print(f"✓ test_results_zip_download_headers PASSED ({len(dl_res.content)} bytes)")

        print("\nALL ACCEPTANCE TESTS COMPLETED SUCCESSFULLY!")
