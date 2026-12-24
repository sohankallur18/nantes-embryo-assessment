# Embryo Vision — Complete API Reference

## 1. Base Configuration
* **Base URL**: `http://localhost:5520` (or `http://127.0.0.1:5520`)
* **Interactive OpenAPI Docs**: `http://localhost:5520/docs`
* **Content Type**: `application/json` (except file uploads: `multipart/form-data`, and archive downloads: `application/zip`)

---

## 2. Model & System Health Endpoints

### 2.1 Model Readiness Check
```http
GET /api/model/ready
```
Returns model loading status, total parameters, and compute device without initiating inference.
```json
{
  "ready": true,
  "device": "cuda",
  "device_name": "NVIDIA GeForce RTX 3050 Laptop GPU",
  "total_parameters": 24485671,
  "cuda_available": true
}
```

### 2.2 System Health & Compute Diagnostics
```http
GET /api/health
```
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "timestamp": "2026-11-26T05:20:00.000Z",
  "model_loaded": true,
  "compute": {
    "selected_device": "cuda",
    "cuda_available": true,
    "model_on_gpu": true,
    "gpu_name": "NVIDIA GeForce RTX 3050 Laptop GPU",
    "device_count": 1,
    "current_device": 0,
    "memory_allocated_mb": 98.45,
    "memory_reserved_mb": 142.00
  },
  "database": {
    "connected": true,
    "cluster": "embryo-cluster.uhq2q9g.mongodb.net",
    "database": "nantes_embryo_ai"
  }
}
```

---

## 3. Analysis Lifecycle Endpoints

### 3.1 Upload & Queue Assessment
```http
POST /api/analyses/upload
Content-Type: multipart/form-data
```
**Form Fields**:
* `file`: ZIP archive of raw embryo time-lapse images.
* `ground_truth` (optional): JSON string containing true clinical ICM/TE labels.

**Response** (`202 Accepted`):
```json
{
  "analysis_id": "SS527-8",
  "status": "queued",
  "message": "Archive validated and analysis queued successfully."
}
```

### 3.2 Live Progress & Stage Telemetry
```http
GET /api/analyses/{analysis_id}/progress
```
Returns the **7 main clinical stages** for UI rendering, alongside internal stage mapping and percentage completion.
```json
{
  "analysis_id": "SS527-8",
  "status": "completed",
  "progress_pct": 100,
  "current_stage": 7,
  "stage_name": "Explainability and Report Generation",
  "total_stages": 7,
  "stages": [
    {
      "id": 1,
      "name": "Upload Validation and Image Preparation",
      "status": "completed",
      "target_pct": 15,
      "duration_seconds": 0.42
    },
    {
      "id": 2,
      "name": "Frame Sampling and Preprocessing",
      "status": "completed",
      "target_pct": 35,
      "duration_seconds": 0.88
    },
    {
      "id": 3,
      "name": "DINOv3 Spatial Feature Extraction",
      "status": "completed",
      "target_pct": 55,
      "duration_seconds": 0.94
    },
    {
      "id": 4,
      "name": "Temporal Analysis and Feature Fusion",
      "status": "completed",
      "target_pct": 70,
      "duration_seconds": 0.12
    },
    {
      "id": 5,
      "name": "Embryo Morphology Assessment",
      "status": "completed",
      "target_pct": 82,
      "duration_seconds": 0.04
    },
    {
      "id": 6,
      "name": "Developmental Event Analysis",
      "status": "completed",
      "target_pct": 92,
      "duration_seconds": 0.35
    },
    {
      "id": 7,
      "name": "Explainability and Report Generation",
      "status": "completed",
      "target_pct": 100,
      "duration_seconds": 15.85
    }
  ]
}
```

### 3.3 Get Analysis Detail & Predictions
```http
GET /api/analyses/{analysis_id}
```
Returns comprehensive analysis metrics, Gardner grades, event probabilities, explainability URLs, and execution device metadata.

### 3.4 Get Latest Completed Analysis
```http
GET /api/analyses/latest
```
Returns the most recently completed analysis for dynamic explainability display.

### 3.5 Results Archive Download
```http
GET /api/analyses/{analysis_id}/download
GET /api/analyses/{analysis_id}/results_zip
```
**Response Headers**:
* `Content-Type: application/zip`
* `Content-Disposition: attachment; filename="{analysis_id}_results.zip"`

---

## 4. Static Asset Endpoints

* `/research_assets/...`: Static access to explainability heatmaps, overlays, and original frames for held-out research cohorts (`AAL839-6`, `AL884-2`, `AM365-7`).
* `/sample_test/...`: Static access to test archives and clinical ground truth metadata.
