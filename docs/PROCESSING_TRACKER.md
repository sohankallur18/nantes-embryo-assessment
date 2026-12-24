# Live Processing Tracker Architecture & Specification

## 1. Overview & Architecture Philosophy
The **Embryo Vision Live Processing Tracker** provides deterministic, real-time feedback during time-lapse embryo assessment. 

Previous revisions exposed all 19 technical pipeline operations directly on the user screen, which created visual clutter and cognitive fatigue for clinical embryologists. 

The refined system implements a **Dual-Layer Architecture**:
1. **Frontend Presentation Layer**: Displays **7 high-level clinical stages** designed for clarity, with rich contextual badges and execution telemetry.
2. **Backend Engine Layer**: Executes, logs, times, and persists all **19 granular technical operations** in MongoDB Atlas for complete clinical auditability.

---

## 2. The 7 Clinical Stages vs. 19 Backend Operations

The table below details how the 19 internal operations map seamlessly into the 7 visible clinical stages:

| Stage # | Clinical Stage Name | Aggregated Technical Operations | Visible Metrics & Badges | Target % |
| :---: | :--- | :--- | :--- | :---: |
| **1** | **Upload Validation and Image Preparation** | • Op 1: Upload Received<br>• Op 2: ZIP Archive Validation<br>• Op 3: Image Extraction | Total raw images extracted, archive integrity confirmation | 15% |
| **2** | **Frame Sampling and Preprocessing** | • Op 4: Timestamp & Metadata Detection<br>• Op 5: Chronological Ordering<br>• Op 6: Time-Aware Frame Sampling<br>• Op 7: Image Preprocessing | Sequence length: **64 frames**, Image resolution: **256×256 BICUBIC**, Normalization parameters: ImageNet | 35% |
| **3** | **DINOv3 Spatial Feature Extraction** | • Op 8: DINOv3 ViT-S/16 Feature Extraction | Model: **DINOv3 ViT-S/16** (21.4M params), Patch size: **16×16**, Device: **GPU Accelerated (NVIDIA RTX 3050)** | 55% |
| **4** | **Temporal Analysis and Feature Fusion** | • Op 9: Temporal Transformer Processing<br>• Op 10: Spatial-Temporal Fusion | Multi-head self-attention, Temporal sequence length: **64 steps**, Spatial-temporal fusion dimension: **384-d** | 70% |
| **5** | **Embryo Morphology Assessment** | • Op 11: ICM Grade Prediction<br>• Op 12: TE Grade Prediction | Live ICM classification (Grade A/B/C) & TE classification (Grade A/B/C) with class probabilities | 82% |
| **6** | **Developmental Event Analysis** | • Op 13: Frame-Level Event Prediction<br>• Op 14: Embryo-Level Event-Presence | Comprehensive tracking across **16 developmental milestones** (tPB2 through tB) | 92% |
| **7** | **Explainability and Report Generation** | • Op 15: Grad-CAM Explainability<br>• Op 16: Occlusion Analysis<br>• Op 17: Report Generation<br>• Op 18: Saving Results<br>• Op 19: Analysis Completed | Grad-CAM activation overlays, probability distributions, heatmaps, portable results ZIP | 100% |

---

## 3. Progress Percentage & State Contract

### 3.1 Strict 100% Completion Resolution
A previous bug caused completed analyses to stall at 97% or 99% progress because Stage 17/19 was the last step recorded prior to final cleanup. 

This is now strictly enforced at both backend and frontend layers:
* In `backend/app/routes/analyses.py` (`GET /api/analyses/{id}/progress`):
  ```python
  if status == "completed":
      progress_pct = 100
      stage_num = 7
  ```
* In `frontend/src/pages/ProcessingPage.tsx`:
  When the analysis status reaches `completed`, the progress bar immediately animates to **100%** and displays **"7 / 7 Completed"**, replacing the polling spinner with direct action buttons:
  - **View Results**
  - **Download Report (.zip)**
  - **Return to Dashboard**

### 3.2 Polling & Network Optimization
* Initial polling interval reduced from 1500ms to **600ms** to provide immediate visual progression.
* Polling halts automatically upon status reaching `completed` or `failed`.
* Live stage duration timers sum the elapsed times of all sub-operations in real time.

---

## 4. Acceptance Test Coverage
Automated test `test_seven_stage_progress_contract` in `backend/tests/test_refinements_acceptance.py`:
* Verifies `total_stages == 7` in the progress response payload.
* Verifies exactly 7 items are returned in the `stages` list.
* Validates `progress_pct == 100` when `status == "completed"`.
