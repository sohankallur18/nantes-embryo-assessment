# 14 — Export Formats & Scientific Reproducibility

## 1. Reproducibility Statement

The Nantes deployment preserves 100% reproducibility with the original Jupyter notebook experiment (`reference/SDP_Project.ipynb`). Every tensor transformation, layer configuration, and numerical constant is verified against the training checkpoint.

---

## 2. Checksum Verification

The core model checkpoint and configuration files are cryptographically verified using SHA-256:

- **Checkpoint**: `backend/weights/dinov3_v1/nantes_final_model.pt`
- **Architecture Config**: `backend/weights/dinov3_v1/architecture_config.json`
- **Sampling Config**: `backend/weights/dinov3_v1/sampling_config.json`
- **Preprocessing Config**: `backend/weights/dinov3_v1/preprocessing_config.json`
- **Label Config**: `backend/weights/dinov3_v1/label_config.json`
- **Training Metadata**: `backend/weights/dinov3_v1/training_metadata.json`

Verification is cataloged in `backend/weights/dinov3_v1/checksums_sha256.json`.

---

## 3. Analysis Results ZIP Package

When an analysis is completed, a portable archive is generated at:
`backend/data/results/<analysis_id>/<analysis_id>_results.zip`

### Contents of Portable Package:
```text
<analysis_id>_results/
├── prediction_summary.json         # Complete structured prediction payload
├── frame_predictions.csv           # 64-frame table with stage probabilities
├── event_presence.csv              # 16 developmental event binary predictions
├── gradcam_heatmaps.npz            # Raw float32 Grad-CAM arrays & attention weights
└── figures/
    ├── morphology_probabilities.png    # ICM & TE bar chart
    ├── event_presence.png              # 16-event horizontal bar plot
    ├── event_timeline_heatmap.png      # Frame-by-event probability heatmap
    ├── event_trajectories.png          # Top developmental event trajectory curves
    ├── temporal_importance.png         # Temporal occlusion drop plot
    └── gradcam/
        ├── gradcam_frame_000.png       # Frame 0 3-panel comparison
        ├── gradcam_frame_016.png       # Frame 16 3-panel comparison
        ├── gradcam_frame_032.png       # Frame 32 3-panel comparison
        └── gradcam_frame_063.png       # Frame 63 3-panel comparison
```

Raw extracted images from the original upload are intentionally excluded from the results archive to minimize file size and avoid data duplication.

---

## 4. Re-Running Evaluation on Sample Benchmark

Any researcher can independently re-verify the pipeline by uploading the included sample archive `sample_test/SS527-8.zip`:
1. Navigate to `http://localhost:5220/analysis/new`.
2. Click **Load Research Sample Benchmark (SS527-8.zip)**.
3. Click **Begin AI Model Assessment**.
4. Confirm identical outputs: ICM Grade B, TE Grade B, Mean Confidence ~63%, 13 developmental events present.
