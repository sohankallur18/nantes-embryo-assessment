# 05 — REST API Specification & Reference

## 1. Overview & Base URL

The Nantes backend provides a standard RESTful API over HTTP+JSON with CORS enabled.

- **Base URL**: `http://127.0.0.1:5520/api`
- **Interactive Documentation**: Swagger UI at `http://127.0.0.1:5520/docs`
- **OpenAPI Schema**: `http://127.0.0.1:5520/openapi.json`

---

## 2. Endpoints Summary

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health, PyTorch device, and MongoDB ping |
| `GET` | `/api/model/info` | Runtime DINOv3 model metadata and parameter stats |
| `GET` | `/api/model/metrics` | Research benchmark metrics (evaluation, training history) |
| `POST`| `/api/analyses/inspect`| Pre-inspects uploaded ZIP archive without database persistence |
| `POST`| `/api/analyses/upload` | Uploads ZIP archive, registers analysis, enqueues pipeline job |
| `GET` | `/api/analyses` | Paginated list of analyses with optional status/search filters |
| `GET` | `/api/analyses/{id}` | Full analysis details, live progress %, logs, and predictions |
| `DELETE`| `/api/analyses/{id}` | Deletes analysis database record and on-disk files |
| `GET` | `/api/dashboard/metrics`| Aggregated metrics (grade distribution, counts) |
| `GET` | `/api/files/{id}/download` | Downloads portable results ZIP archive |
| `GET` | `/api/files/{id}/{path}` | Serves individual generated figures or reports |

---

## 3. Detailed Endpoint Contracts

### 3.1 Pre-Inspect Archive
`POST /api/analyses/inspect`
- **Request**: Multipart Form Data (`file: UploadFile`)
- **Response `200 OK`**:
```json
{
  "valid": true,
  "total_entries": 66,
  "image_count": 64,
  "total_uncompressed_bytes": 3276680,
  "has_timestamps": true,
  "has_ground_truth": true,
  "sample_image_names": ["images/frame_000.png", "images/frame_001.png"],
  "min_images_required": 4,
  "filename": "SS527-8.zip"
}
```

### 3.2 Upload & Queue Assessment
`POST /api/analyses/upload`
- **Request**: Multipart Form Data (`file: UploadFile`, optional `custom_name: str`)
- **Response `200 OK`**:
```json
{
  "analysis_id": "analysis_20261125_171500_a1b2c3",
  "status": "queued",
  "filename": "SS527-8.zip",
  "created_at": "2026-11-25T17:15:00.000Z",
  "message": "Embryo time-lapse sequence uploaded and queued for AI analysis."
}
```

### 3.3 Get Analysis Status & Results
`GET /api/analyses/{analysis_id}`
- **Response `200 OK` (when processing)**:
```json
{
  "analysis_id": "analysis_20261125_171500_a1b2c3",
  "status": "processing",
  "current_stage": 8,
  "stage_name": "Spatial patch feature extraction (DINOv3 ViT-S/16 chunks)",
  "progress_pct": 55,
  "logs": [
    "[17:15:01] Stage 1/14 (5%): Validating embryo time-lapse ZIP archive",
    "[17:15:03] Stage 8/14 (55%): Spatial patch feature extraction"
  ]
}
```
- **Response `200 OK` (when completed)**:
Includes `results` object containing `predictions.icm`, `predictions.te`, `predictions.developmental_events`, `explainability.artifacts`, and `result_archive_path`.

### 3.4 Aggregated Dashboard Metrics
`GET /api/dashboard/metrics`
- **Response `200 OK`**:
```json
{
  "total_analyses": 12,
  "completed_analyses": 11,
  "failed_analyses": 0,
  "processing_analyses": 1,
  "grade_distribution": [
    {
      "_id": { "icm": "A", "te": "B" },
      "count": 5,
      "avg_confidence": 0.812
    }
  ],
  "recent_analyses": [...]
}
```
