# 01 — System Architecture & Overview

## 1. Executive Summary

The **Nantes Human Embryo Time-Lapse Assessment System** is an end-to-end, deep learning-powered medical AI application designed to evaluate continuous time-lapse microscopic image sequences of developing human embryos. Built around an authentic, pretrained **DINOv3 ViT-S/16** spatial vision transformer and a 4-layer temporal Transformer encoder, the platform automates the assessment of:

1. **Inner Cell Mass (ICM)** morphology: Classes A, B, and C.
2. **Trophectoderm (TE)** morphology: Classes A, B, and C.
3. **Frame-Level Developmental Events**: 16 morphokinetic events across the time sequence.
4. **Embryo-Level Event Presence**: Binary classification indicating whether each of the 16 stages occurred.

The platform provides a sequence-conditioned explainability engine (DINOv3 patch-embedding Grad-CAM, temporal occlusion, and spatial patch occlusion), a persistent MongoDB storage layer, and an interactive 9-page React dashboard adhering to an ergonomic dark navy MedAI visual design.

---

## 2. High-Level System Architecture

```text
+-----------------------------------------------------------------------------------+
|                                 USER BROWSER                                      |
|  React 18 + TypeScript + Tailwind CSS Dashboard (http://localhost:5220)          |
|  [Overview] [New Analysis] [Processing] [Results] [History] [Performance] [Status] |
+-----------------------------------------+-----------------------------------------+
                                          | HTTP / JSON / Multipart
                                          v
+-----------------------------------------------------------------------------------+
|                              FASTAPI BACKEND SERVICE                              |
|                              (http://127.0.0.1:5520)                              |
|                                                                                   |
|  +--------------------+   +-----------------------+   +------------------------+  |
|  | /api/analyses      |   | /api/dashboard        |   | /api/model             |  |
|  | /api/files         |   | /api/health           |   | Background Job Service |  |
|  +--------------------+   +-----------------------+   +------------------------+  |
+-----------------------------------------+-----------------------------------------+
                                          |
        +---------------------------------+---------------------------------+
        |                                                                   |
        v                                                                   v
+-----------------------------+                           +-----------------------------+
|    PERSISTENCE LAYER        |                           |    AI INFERENCE ENGINE      |
|    MongoDB (Port 27017)     |                           |    PyTorch 2.x + DINOv3     |
|                             |                           |                             |
|  - Database:                |                           |  1. Safe ZIP Extraction     |
|    nantes_embryo_ai         |                           |  2. 64-Frame Sampling       |
|  - Collection:              |                           |  3. DINOv3 ViT-S/16 (384d)  |
|    analyses                 |                           |  4. Projection Layer (256d) |
|  - Indexes:                 |                           |  5. Temporal Transformer   |
|    analysis_id (unique),    |                           |  6. Gated Feature Fusion    |
|    status, created_at       |                           |  7. 4 Prediction Heads      |
|                             |                           |  8. Patch-Embedding GradCAM |
|                             |                           |  9. Portable Result Archive |
+-----------------------------+                           +-----------------------------+
```

---

## 3. Subsystem Breakdown

### 3.1 Client Tier (React Frontend)
- **Scaffold**: Vite 5 + React 18 + TypeScript + Tailwind CSS.
- **Port**: `5220` (`http://localhost:5220`).
- **State Management**: TanStack React Query v5 for server state, optimistic caching, and auto-polling during processing.
- **Visual Palette**: Dark Navy MedAI design (`#070D18` base, `#0A1322` cards, `#20D6C5` cyan, `#46BCEB` sky blue, `#8B7CF6` violet).
- **Visualization**: Recharts for dynamic bar/line plots; customized canvas overlays for Grad-CAM.

### 3.2 Application Tier (FastAPI Backend)
- **Framework**: FastAPI with Uvicorn ASGI server.
- **Port**: `5520` (`http://127.0.0.1:5520`).
- **Worker Architecture**: Asynchronous background queue (`JobService`) serializing GPU/CPU model inference to avoid memory saturation while providing instant upload acknowledgment.
- **Validation**: Pydantic v2 schemas for all requests, responses, and settings.

### 3.3 Intelligence Tier (PyTorch DINOv3 Spatial-Temporal Model)
- **Model Checkpoint**: `backend/weights/dinov3_v1/nantes_final_model.pt` (24,485,671 parameters).
- **Execution Mode**: Evaluation mode (`eval()`) with frozen native ViT-S/16 weights.
- **Attribution**: Gradient-based Grad-CAM hooked directly into `spatial_encoder.backbone.patch_embed.proj`.

### 3.4 Storage Tier (MongoDB & Local File System)
- **Database**: MongoDB 4.x / 6.x / 7.x at `mongodb://localhost:27017`.
- **Database Name**: `nantes_embryo_ai`.
- **File System**: Local filesystem storage for uploaded ZIP archives (`backend/data/uploads`) and generated analysis artifacts (`backend/data/results/<analysis_id>`).

---

## 4. End-to-End Dataflow Lifecycle

1. **Submission**: User uploads a ZIP archive containing continuous microscopic time-lapse images.
2. **Pre-Inspection**: Backend unpacks archive headers, verifies CRC checksums, checks against path traversal attacks, and inspects image counts.
3. **Queueing**: Analysis metadata is stored in MongoDB with status `queued`, returning an `analysis_id` to the client.
4. **Execution**: The background worker picks up the job and executes the 14-stage inference pipeline.
5. **Progress Streaming**: Client polls `/api/analyses/{analysis_id}`, receiving live percentage, stage titles, and timestamped execution logs.
6. **Completion**: Upon reaching 100%, the backend saves full predictions, figures, CSVs, and a portable result ZIP archive, updating MongoDB status to `completed`.
7. **Interactive Review**: Frontend redirects to the Results Dashboard, rendering interactive morphology grade cards, event timelines, Grad-CAM overlays, and export options.
