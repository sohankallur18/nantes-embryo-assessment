# 08 — Local & Production Deployment Guide

## 1. Prerequisites

- **Operating System**: Windows 10/11, Ubuntu 20.04+, or macOS (Apple Silicon).
- **Python**: Version 3.10 to 3.14 (Python 3.12 or 3.14 recommended).
- **Node.js**: Version 18.x or 20.x+ (tested on Node v24.11).
- **MongoDB**: Community Server running locally on port 27017 or MongoDB Atlas connection string.
- **Hardware**:
  - Minimum: 8 GB RAM, dual-core CPU.
  - Recommended: 16 GB RAM, NVIDIA RTX GPU (4 GB+ VRAM) with CUDA 12.x.

---

## 2. Quick-Start Local Development (Windows)

A unified PowerShell script is provided in the project root: `start_dev.ps1`.

### Step 1: Run Development Environment
```powershell
# Open PowerShell in NANTES-EMBRYO-ASSESSMENT
.\start_dev.ps1
```

This script:
1. Pings the local MongoDB service on `localhost:27017`.
2. Validates the existence of `backend/weights/dinov3_v1/nantes_final_model.pt`.
3. Starts the FastAPI backend on port `5520` in a dedicated console window.
4. Starts the Vite frontend on port `5220` in a second console window.
5. Opens the browser at `http://localhost:5220`.

---

## 3. Manual Component Execution

### Backend Setup & Execution
```powershell
cd backend

# Create & activate virtual environment (optional)
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Start backend ASGI server
uvicorn app.main:app --host 127.0.0.1 --port 5520 --reload
```

### Frontend Setup & Execution
```powershell
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

---

## 4. Production Build & Deployment

### Build React Frontend
```powershell
cd frontend
npm run build
```
This produces optimized production assets in `frontend/dist/`.

### Serving Frontend with Backend (Single-Host Mode)
The FastAPI backend can optionally mount `frontend/dist` as a static directory for unified hosting on a single port:
```python
from fastapi.staticfiles import StaticFiles
app.mount("/", StaticFiles(directory="../frontend/dist", html=True), name="static")
```

### Production Uvicorn Configuration
```powershell
uvicorn app.main:app --host 0.0.0.0 --port 5520 --workers 1 --limit-concurrency 10
```
> [!NOTE]
> Keep worker count to `1` when using GPU acceleration to prevent duplicate VRAM allocation of the 24.5M DINOv3 model. Concurrency is handled cleanly via FastAPI's async event loop and `JobService` lock.
