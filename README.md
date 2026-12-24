# Embryo Vision — Time-Lapse Human Embryo Assessment System
### Deep Learning Spatial-Temporal Analysis Platform (DINOv3 ViT-S/16 + Temporal Transformer)

[![Python: 3.12](https://img.shields.io/badge/Python-3.12-blue.svg)](https://www.python.org/)
[![PyTorch: 2.6.0+cu124](https://img.shields.io/badge/PyTorch-2.6.0%2Bcu124-red.svg)](https://pytorch.org/)
[![CUDA: 12.4 / RTX 3050](https://img.shields.io/badge/GPU-RTX_3050_Laptop_GPU-green.svg)](https://developer.nvidia.com/cuda-zone)
[![FastAPI: 0.110+](https://img.shields.io/badge/FastAPI-0.110%2B-009688.svg)](https://fastapi.tiangolo.com/)
[![React: 18.2](https://img.shields.io/badge/React-18.2-61DAFB.svg)](https://react.dev/)
[![TypeScript: 5.3](https://img.shields.io/badge/TypeScript-5.3-3178C6.svg)](https://www.typescriptlang.org/)
[![Vite: 5.4](https://img.shields.io/badge/Vite-5.4-646CFF.svg)](https://vitejs.dev/)
[![MongoDB Atlas: Cloud](https://img.shields.io/badge/MongoDB-Atlas_Cloud-47A248.svg)](https://www.mongodb.com/cloud/atlas)

---

## 1. System Overview

**Embryo Vision** is a medical-grade full-stack artificial intelligence application engineered to evaluate continuous incubation time-lapse image sequences of developing human blastocysts.

Built around an authentic 24,485,671-parameter spatial-temporal neural network trained across 25 complete epochs on clinical embryology cohorts, the platform integrates:
* **Spatial Encoder**: Pretrained Vision Transformer (`timm/vit_small_patch16_dinov3.lvd1689m`) extracting 384-dimensional morphological patch features projected to 256 dimensions.
* **Temporal Transformer**: 4-layer, 8-head multi-head self-attention Temporal Transformer with continuous elapsed-time sinusoidal embeddings ($1 \to 128 \to 256$).
* **Gated Fusion & Prediction Heads**: Masked spatial attention pooling coupled with gated spatial-temporal fusion, driving four multi-task prediction heads:
  1. **Inner Cell Mass (ICM)** morphological quality grade (`A`, `B`, `C`).
  2. **Trophectoderm (TE)** morphological quality grade (`A`, `B`, `C`).
  3. **16-Class Frame-Level Developmental Milestone Trajectories** (`tPB2`, `tPNa`, `tPNf`, `t2`, `t3`, `t4`, `t5`, `t6`, `t7`, `t8`, `t9+`, `tM`, `tSB`, `tB`, `tEB`, `tHB`).
  4. **Embryo-Level Milestone Presence Probabilities** (16 binary sigmoid heads).
* **Explainability Engine**: Sequence-conditioned DINOv3 Grad-CAM hooking the convolutional patch-embedding projection layer (`patch_embed.proj`), temporal occlusion analysis, and spatial attention heatmaps.
* **GPU Hardware Acceleration**: Native CUDA mixed precision (`torch.amp.autocast('cuda')`) executing on NVIDIA GeForce RTX 3050 Laptop GPU for sub-18-second complete sequence evaluations.
* **Dual-Layer Processing Telemetry**: A streamlined **7-stage clinical checklist** on the interface with live progress telemetry, backed by 19 granular operations logged and persisted to MongoDB Atlas.
* **MongoDB Atlas Persistence**: Cloud storage preserving all evaluations, stage timings, and predictions.
* **Clinical Medical Interface**: White, coral, and medical-blue design system (`#F7FAFD` canvas, `#397FC5` medblue, `#F07870` coral, `#20A77A` success).

---

## 2. Quick Start & Execution

### Prerequisites
* **Operating System**: Windows 11 / Windows 10 (or Linux/macOS)
* **Python**: Python 3.12 (in `backend/.venv`)
* **Node.js**: v18+ and `npm`
* **GPU**: NVIDIA GPU with CUDA drivers (NVIDIA GeForce RTX 3050 Laptop GPU supported and verified)
* **MongoDB Atlas**: Cloud cluster (or local MongoDB) configured in `backend/.env` via `MONGO_URI` and `MONGO_DB_NAME`

---

### Setup After Cloning

> **Note:** Model weights in `backend/weights/dinov3_v1/*.pt` (~187 MB total) are stored with **Git LFS**.

```powershell
# 1. Pull Git LFS model weights (if not already downloaded during clone)
git lfs install
git lfs pull

# 2. Configure backend environment variables
Copy-Item backend\.env.example backend\.env
# Edit backend\.env and set MONGO_URI / MONGO_DB_NAME

# 3. Set up Python backend environment
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
cd ..

# 4. Install frontend dependencies
cd frontend
npm install
cd ..
```

*(For GPU acceleration on NVIDIA hardware, install the CUDA-enabled PyTorch build matching your driver inside `backend/.venv`.)*

---

### Option A: Automated One-Click Development Launch (Recommended)

From PowerShell in the project directory, run:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
.\start_dev.ps1
```

This automated script:
1. Validates MongoDB Atlas connectivity with ping test.
2. Verifies the dedicated Python 3.12 CUDA virtual environment (`backend\.venv`).
3. Confirms Node.js and frontend dependencies.
4. Spawns the FastAPI backend (`http://127.0.0.1:5520`) and Vite frontend (`http://localhost:5220`).
5. Performs service liveness verification and automatically opens `http://localhost:5220` in your browser.

---

### Option B: Manual Service Startup

#### 1. Backend Service (FastAPI + PyTorch CUDA)
Open a terminal in the project root:
```powershell
cd backend
$env:PYTHONPATH = "."
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 5520 --reload
```
* **Swagger OpenAPI Docs**: `http://127.0.0.1:5520/docs`
* **Health Check & Compute Status**: `http://127.0.0.1:5520/api/health`
* **Model Readiness Status**: `http://127.0.0.1:5520/api/model/ready`

#### 2. Frontend Application (React 18 + Vite)
Open a second terminal in the project root:
```powershell
cd frontend
npm run dev
```
* **Web Application**: `http://localhost:5220`

---

## 3. The 7-Stage Clinical Processing Pipeline

The clinical user interface visualizes 7 core developmental assessment stages with rich contextual badges and live countdown timers:

```
[1] Upload Validation & Image Preparation   [Target: 15%]
    ↳ Validates ZIP archive headers & decompresses image sequence
[2] Frame Sampling and Preprocessing        [Target: 35%]
    ↳ 64 frames • 256×256 BICUBIC • ImageNet normalization
[3] DINOv3 Spatial Feature Extraction       [Target: 55%]
    ↳ ViT-S/16 (21.4M params) • 16×16 patches • GPU Accelerated (RTX 3050)
[4] Temporal Analysis and Feature Fusion    [Target: 70%]
    ↳ 4-layer Temporal Transformer • 64 sequence steps • 384-d fusion
[5] Embryo Morphology Assessment            [Target: 82%]
    ↳ Live ICM & TE Grade classification (A, B, C) with probability metrics
[6] Developmental Event Analysis            [Target: 92%]
    ↳ 16-Milestone trajectory (tPB2 through tB) with frame-level activations
[7] Explainability & Report Generation      [Target: 100%]
    ↳ Sequence Grad-CAM overlays, 5 analytical charts & portable results ZIP
```

Upon completion, the progress bar reaches strictly **100%** with a **"7 / 7 Completed"** status badge, presenting instant action buttons:
* **View Results**
* **Download Report (.zip)**
* **Return to Dashboard**

---

## 4. Key Medical UI Highlights

### ICM & TE Confidence Probability Color Coding
Confidence badges on the Results Dashboard strictly adhere to clinical probability thresholds:
* **> 50% Probability**: Soft medical green (`bg-[#E8F7EF]`, `text-[#19865B]`, `border-[#BFE8D0]`).
* **< 50% Probability**: Mild coral/red (`bg-[#FFF0ED]`, `text-[#D96B63]`, `border-[#F4CFC9]`).
* **== 50% Probability**: Neutral amber (`bg-[#FFFBEB]`, `text-[#B45309]`, `border-[#FDE68A]`).

The Gardner letter grade (`GRADE A`, `GRADE B`, `GRADE C`) is displayed as a distinct clinical category, visually separated from the class probability.

### Explainability Gallery
Accessible via `/explainability`, featuring:
1. **Section A — Latest Analysis Explainability**: Dynamically queries the most recently analyzed patient sequence, displaying high-resolution Grad-CAM heatmaps, composite overlays, and original frame crops with an interactive full-screen zoom modal and download action.
2. **Section B — Held-Out Research Cohort Examples**: Curated clinical benchmarks (`AAL839-6`, `AL884-2`, `AM365-7`) with detailed biological annotations and layer attention maps (`blocks.11.norm1`).

---

## 5. Verification & Test Execution

### Backend Unit & Integration Tests (15/15 Passed)
```powershell
cd backend
$env:PYTHONPATH = "."
.\.venv\Scripts\python.exe -m pytest tests/ -v
```

### Frontend Production Build
```powershell
cd frontend
npm run build
```
*(Zero TypeScript compilation errors; production bundle built in ~9.7s)*

---

## 6. Project Structure

```text
NANTES-EMBRYO-ASSESSMENT/
├── backend/
│   ├── app/                 # FastAPI backend, model loader, inference & Grad-CAM pipeline
│   ├── scripts/             # Utility scripts (reads MONGO_URI from env / backend/.env)
│   ├── tests/               # Unit, integration, and GPU inference tests
│   ├── weights/dinov3_v1/   # Trained DINOv3 model weights (Git LFS) & config manifests
│   ├── .env.example         # Environment variable template
│   └── requirements.txt
├── frontend/                # React 18 + TypeScript + Vite + Tailwind clinical UI
├── docs/                    # Architecture, API, design, testing & diagnostic docs
├── research_assets/         # Training curves, evaluation matrices & Grad-CAM examples
├── reference/               # SDP_Project.ipynb training notebook & export metadata
├── sample_test/             # Sample time-lapse ZIP archive (SS527-8.zip)
├── start_dev.ps1            # One-click Windows dev startup script
├── ORGANIZATION_REPORT.md   # Workspace verification & SHA-256 inventory report
└── README.md
```

---

## 7. Documentation Suite
* [Processing Tracker Architecture](docs/PROCESSING_TRACKER.md)
* [Explainability Asset Loading Diagnosis](docs/EXPLAINABILITY_ASSET_DIAGNOSIS.md)
* [Result Download Architecture](docs/RESULT_DOWNLOAD_TESTING.md)
* [GPU Hardware Acceleration Diagnosis](docs/GPU_ACCELERATION_DIAGNOSIS.md)
* [Processing Performance & Telemetry](docs/PROCESSING_PERFORMANCE.md)
* [Results Flow Diagnosis](docs/RESULTS_FLOW_DIAGNOSIS.md)
* [Frontend Medical Design System](docs/FRONTEND_DESIGN_SYSTEM.md)
* [Complete REST API Reference](docs/API_DOCUMENTATION.md)
* [Verification & Testing Report](docs/TESTING_REPORT.md)

Additional numbered guides (`01_SYSTEM_ARCHITECTURE.md` through `15_FAQ.md`) are also available inside [`docs/`](docs/).

---

## 8. Disclaimer

This project is developed for academic research and educational demonstration purposes only. It is **not** a certified medical device and must not be used as a substitute for professional clinical embryology judgment or diagnostic decision-making.
