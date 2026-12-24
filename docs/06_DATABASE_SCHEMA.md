# 06 — Database Schema & Data Models

## 1. Database Overview

The Nantes assessment system uses **MongoDB Atlas Cloud Cluster** as its primary document store, connected via the official asynchronous driver (`pymongo.AsyncMongoClient`).

- **Cluster Host**: `embryo-cluster.uhq2q9g.mongodb.net`
- **Database Name**: `nantes_embryo_ai`
- **Primary Collection**: `analyses`
- **Network Security**: IP Access List configured for global cloud connectivity (`0.0.0.0/0`)
- **Connection Protocol**: `mongodb+srv://` with `retryWrites=true&w=majority`

---

## 2. Collection Schema: `analyses`

Each document in `analyses` represents a single embryo assessment job lifecycle from upload to completion.

```json
{
  "_id": "ObjectId('...')",
  "analysis_id": "analysis_20261125_171500_a1b2c3",
  "filename": "SS527-8.zip",
  "custom_name": "Patient 402 - Embryo 1",
  "status": "completed",
  "current_stage": 14,
  "stage_name": "Completed successfully",
  "progress_pct": 100,
  "zip_path": "S:\\SDP Website\\NANTES-EMBRYO-ASSESSMENT\\backend\\data\\uploads\\...zip",
  "zip_size_bytes": 3130542,
  "logs": [
    "[17:15:00] File uploaded and queued for assessment.",
    "[17:15:01] Stage 1/14 (5%): Validating embryo time-lapse ZIP archive",
    "[17:15:15] Analysis completed successfully."
  ],
  "created_at": "2026-11-25T17:15:00.000Z",
  "updated_at": "2026-11-25T17:15:15.000Z",
  "completed_at": "2026-11-25T17:15:15.000Z",
  "results": {
    "analysis_id": "analysis_20261125_171500_a1b2c3",
    "filename": "SS527-8.zip",
    "timestamp": "2026-11-25 17:15:15 UTC",
    "duration_seconds": 14.82,
    "source_image_count": 64,
    "valid_frames": 64,
    "time_source": "metadata timestamps (seconds)",
    "metadata_source": "timestamps.csv (elapsed time in seconds)",
    "model_architecture": "DINOv3 ViT-S/16 + Temporal Transformer + Gated Fusion",
    "predictions": {
      "icm": {
        "predicted_class": "B",
        "confidence": 0.5963,
        "probabilities": { "A": 0.1058, "B": 0.5963, "C": 0.2979 }
      },
      "te": {
        "predicted_class": "B",
        "confidence": 0.6633,
        "probabilities": { "A": 0.0338, "B": 0.6633, "C": 0.3029 }
      },
      "mean_confidence": 0.6298,
      "developmental_events": {
        "tPB2": { "probability": 0.88, "predicted_present": true },
        "t2": { "probability": 0.94, "predicted_present": true },
        "tB": { "probability": 0.72, "predicted_present": true }
      }
    },
    "explainability": {
      "gradcam_target_layer": "spatial_encoder.backbone.patch_embed.proj",
      "selected_frames": [0, 16, 32, 63],
      "highest_attention_frame": 32,
      "temporal_occlusion_tested": 16,
      "artifacts": {
        "npz_heatmaps": "gradcam_heatmaps.npz",
        "morphology_chart": "morphology_probabilities.png",
        "event_presence_chart": "event_presence.png",
        "timeline_heatmap": "event_timeline_heatmap.png",
        "event_trajectories": "event_trajectories.png",
        "temporal_importance": "temporal_importance.png",
        "gradcam_figures": [
          "gradcam_frame_000.png",
          "gradcam_frame_016.png",
          "gradcam_frame_032.png",
          "gradcam_frame_063.png"
        ]
      }
    },
    "result_archive_path": "S:\\...\\test_ss527_8_results.zip",
    "result_archive_size_bytes": 22516011
  }
}
```

---

## 3. Database Indexes

To maintain millisecond response times during high-volume query and dashboard loads, the following indexes are initialized at application startup:

```python
# Unique constraint on primary analysis identifier
await analyses_col.create_index("analysis_id", unique=True)

# Descending index for fast history sorting and pagination
await analyses_col.create_index([("created_at", -1)])

# Index on status for pipeline worker queue polling and filtering
await analyses_col.create_index("status")
```

---

## 4. Aggregation Pipelines

### Grade Distribution Query
Used by the Overview Dashboard to chart morphology combinations:
```python
pipeline = [
    {"$match": {"status": "completed", "results.predictions": {"$exists": True}}},
    {
        "$group": {
            "_id": {
                "icm": "$results.predictions.icm.predicted_class",
                "te": "$results.predictions.te.predicted_class",
            },
            "count": {"$sum": 1},
            "avg_confidence": {"$avg": "$results.predictions.mean_confidence"},
        }
    }
]
```
