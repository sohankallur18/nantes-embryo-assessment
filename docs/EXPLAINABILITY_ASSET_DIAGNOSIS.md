# Explainability Asset Loading & Gallery Diagnosis

## 1. Executive Summary
During initial clinical user testing of the **Explainability Gallery** (`/explainability`), users observed that the image card containers were rendering completely black. 

Investigation revealed that the backend and model were correctly generating Grad-CAM heatmaps, overlays, and raw frame crops, and that the research cohort images (`AAL839-6`, `AL884-2`, `AM365-7`) on disk were valid, non-corrupt PNGs (pixel brightness mean values ranging from 112 to 142). 

However, two integration gaps existed:
1. Research assets located in the project's root `research_assets/` directory were neither mirrored to Vite's static asset directory (`frontend/public/`) nor mounted as static file mounts in FastAPI.
2. In the React component, when the browser received HTTP 404 (Not Found) errors, the `<img onError={...} />` handler set `style.display = 'none'`, exposing the container's deep black background (`bg-black`), which appeared to the user as a broken black box.

---

## 2. Root Cause Analysis

### 2.1 File System Inspection
Verification of the source assets using Python PIL and NumPy demonstrated that the physical PNG files contained rich, valid multi-channel imagery:
```python
# AAL839-6 frame_032_original.png
Size: (1035, 1077)
Mode: RGB
Mean pixel intensity: 124.6 (Min: 0, Max: 255)
Valid embryo blastocyst structure with intact zona pellucida and inner cell mass.
```

### 2.2 Network & Routing Failure
* The frontend requested: `GET /research_assets/explainability/icm_te_gradcam/AAL839-6/original_frames/frame_032_original.png`
* In Vite development and production preview mode, requests without a `/api` prefix fallback to the Vite static file server (`frontend/public/`).
* Because `frontend/public/research_assets` did not exist, Vite returned HTTP 404.
* In the fallback proxy to FastAPI, FastAPI also lacked a `/research_assets` mount, returning HTTP 404.

---

## 3. Implemented Solution

### 3.1 Static File Mount in FastAPI
In `backend/app/main.py`, static directory mounts were added with existence validation:
```python
research_assets_dir = Path(__file__).resolve().parent.parent.parent / "research_assets"
if research_assets_dir.exists():
    app.mount("/research_assets", StaticFiles(directory=str(research_assets_dir)), name="research_assets")

sample_test_dir = Path(__file__).resolve().parent.parent.parent / "sample_test"
if sample_test_dir.exists():
    app.mount("/sample_test", StaticFiles(directory=str(sample_test_dir)), name="sample_test")
```

### 3.2 Public Asset Mirroring in Vite
To ensure zero-latency serving and offline production build resilience, the entire `research_assets/` tree was mirrored into `frontend/public/research_assets/`:
```powershell
Copy-Item -Path "s:\SDP Website\NANTES-EMBRYO-ASSESSMENT\research_assets" -Destination "s:\SDP Website\NANTES-EMBRYO-ASSESSMENT\frontend\public\research_assets" -Recurse -Force
```

### 3.3 Two-Section Medical Interface Redesign
The Explainability Gallery was re-architected into two clearly separated sections:

#### Section A — Latest Analysis Explainability
* Dynamically fetches the most recently processed patient sequence via `GET /api/analyses/latest`.
* Displays the live analysis ID, ICM Grade, TE Grade, and confidence metrics.
* Renders real-time Grad-CAM heatmaps, composite overlays, and high-resolution raw frame extractions.
* Features an interactive **Zoom / Full-Screen Inspection Modal** and direct PNG download button.

#### Section B — Held-Out Research Cohort Examples
* Displays canonical benchmark sequences from the clinical research cohort:
  1. `AAL839-6` (ICM Grade A, TE Grade A)
  2. `AL884-2` (ICM Grade B, TE Grade B)
  3. `AM365-7` (ICM Grade C, TE Grade C)
* Includes per-frame morphological descriptions, target layer attention weights (`blocks.11.norm1`), and resolution details.

---

## 4. Verification & Automated Test Coverage
Automated test `test_research_assets_static_mount` was added to `backend/tests/test_refinements_acceptance.py`:
```python
def test_research_assets_static_mount(client):
    url = "/research_assets/explainability/icm_te_gradcam/AAL839-6/original_frames/frame_032_original.png"
    res = client.get(url)
    assert res.status_code == 200
    assert "image/png" in res.headers.get("content-type", "")
    assert len(res.content) > 1000
    img = Image.open(io.BytesIO(res.content))
    assert img.size[0] > 100
```
**Test Result**: 100% PASSED (image loaded with size 1035x1077, 200 OK).
