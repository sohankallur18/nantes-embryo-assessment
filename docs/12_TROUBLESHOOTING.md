# 12 — Troubleshooting & Failure Modes

## 1. Common Issues & Solutions

### 1.1 MongoDB Connection Refused (`[Errno 111]` or `WinError 10061`)
- **Symptoms**: Backend starts with status `degraded`, analyses cannot be saved, or `GET /api/dashboard/metrics` returns errors.
- **Cause**: Local MongoDB service is stopped.
- **Resolution**:
  ```powershell
  # Check MongoDB service status on Windows
  Get-Service -Name MongoDB

  # Start MongoDB service
  Start-Service -Name MongoDB
  ```
  Alternatively, update `MONGO_URI` in `backend/.env` to point to a running MongoDB Atlas cluster.

### 1.2 "ZIP Contains Fewer Than 4 Images"
- **Symptoms**: `POST /api/analyses/upload` returns HTTP 400 with invalid archive message.
- **Cause**: The archive has fewer than 4 valid microscopic images (`.png`, `.jpg`, `.tiff`), or images are placed in nested unsupported formats.
- **Resolution**: Ensure the archive contains sequential frames. Use `sample_test/SS527-8.zip` as a verified benchmark reference.

### 1.3 Out-Of-Memory (OOM) During Grad-CAM on GPU
- **Symptoms**: PyTorch CUDA error during stage 12: `CUDA out of memory`.
- **Cause**: VRAM exhaustion while computing backward gradients across 64 frames.
- **Resolution**:
  The system automatically caps chunk sizes to 16 frames. If running on a GPU with $\le 4\text{ GB}$ VRAM, the backend cleanly defaults to CPU fallback for Grad-CAM without crashing the ASGI server. You can also enforce CPU execution by setting `PREFER_CUDA=false` in `backend/.env`.

### 1.4 Frontend Shows "Network Error" on API Calls
- **Symptoms**: React dashboard fails to load analyses or inspection fails.
- **Cause**: Backend server on port 5520 is not running.
- **Resolution**: Verify backend is listening:
  ```powershell
  Test-NetConnection -ComputerName 127.0.0.1 -Port 5520
  ```
  Start backend via `start_dev.ps1` or `uvicorn app.main:app --port 5520`.

### 1.5 Missing Checkpoint File
- **Symptoms**: Startup error: `Checkpoint not found: .../nantes_final_model.pt`.
- **Cause**: Weights file missing from `backend/weights/dinov3_v1/`.
- **Resolution**: Verify `nantes_final_model.pt` exists in `backend/weights/dinov3_v1/`.
