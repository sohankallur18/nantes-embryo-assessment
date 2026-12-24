# 03 — 14-Stage Inference Pipeline

## 1. Overview

The inference pipeline executes 14 discrete, deterministic stages to ingest continuous time-lapse embryo images, preprocess them to exact training specifications, perform deep inference, and export explainable diagnostics.

```text
[Stage 1: Validation] ──► [Stage 2: Safe Extraction] ──► [Stage 3: Timestamps]
                                                                │
[Stage 6: Preprocessing] ◄── [Stage 5: 64-Frame Sampling] ◄── [Stage 4: Ordering]
       │
       ▼
[Stage 7: Model Check] ──► [Stage 8: Spatial Extr.] ──► [Stage 9: Temporal Extr.]
                                                                │
[Stage 12: Grad-CAM] ◄── [Stage 11: 4 Heads] ◄── [Stage 10: Gated Fusion]
       │
       ▼
[Stage 13: Rendering] ──► [Stage 14: Package ZIP] ──► COMPLETE
```

---

## 2. Detailed Stage Specifications

### Stage 1: Archive Validation
- Validates that the submitted file exists, is non-empty, and has a `.zip` extension.
- Executes `ZipFile.testzip()` to ensure CRC32 checksum integrity.

### Stage 2: Safe Extraction
- Enforces strict security bounds: rejects symlinks (`stat.S_ISLNK`), prevents path traversal (`..` and leading `/`), restricts total entries to 20,000, and caps uncompressed byte size at 4 GiB.
- Extracts supported image extensions (`.png`, `.jpg`, `.jpeg`, `.bmp`, `.tif`, `.tiff`, `.webp`).

### Stage 3: Metadata Parsing
- Searches for `timestamps.csv`, `metadata.csv`, or `frame_timestamps.csv`.
- Parses continuous time representations (seconds, hours, minutes, MM:SS, HH:MM:SS) and maps them to extracted filenames.

### Stage 4: Chronological Frame Ordering
- If metadata exists, orders frames strictly by elapsed seconds.
- If missing, applies natural alphanumeric sorting (`frame2.png` before `frame10.png`).

### Stage 5: Time-Aware 64-Frame Sampling
- **Sequences $\ge 64$ frames**: Computes 64 target timestamps uniformly spaced between $t_{\text{start}}$ and $t_{\text{end}}$. Maps each target time to the nearest available frame index via `np.searchsorted`.
- **Sequences $< 64$ frames**: Preserves all real frames, pads the remainder of the 64 positions by repeating the final frame, and assigns `valid_mask = False` to padded positions.

### Stage 6: Deterministic Preprocessing
1. Open image as grayscale (`convert("L")`).
2. Resize to $256 \times 256$ using `Image.Resampling.BILINEAR`.
3. Convert to 3-channel RGB (`convert("RGB")`).
4. Divide pixel values by $255.0$.
5. Standardize using ImageNet constants:
   - Mean: `[0.485, 0.456, 0.406]`
   - Std: `[0.229, 0.224, 0.225]`
6. Produce PyTorch tensor with shape `[1, 64, 3, 256, 256]`.

### Stage 7: Model Verification
- Acquires async inference lock (`job_service`).
- Verifies model presence on target device (`cuda:0` or `cpu`).
- Ensures evaluation state (`model.eval()`, `backbone.eval()`).

### Stage 8: Spatial Feature Extraction
- Flattens tensor to `[64, 3, 256, 256]`.
- Processes frames in chunks of 16 to conserve VRAM.
- Extracts 384-dimensional DINOv3 tokens and projects them to 256 dimensions.

### Stage 9: Temporal Transformer Encoding
- Applies LayerNorm and injects continuous normalized elapsed times via MLP.
- Prepends learned CLS token and adds learned positional embeddings.
- Passes through 4 Transformer encoder layers using inverted padding masks.

### Stage 10: Gated Spatial-Temporal Fusion
- Computes spatial attention pooling weights over valid frames.
- Calculates feature-wise gate vector $\mathbf{g}$ and produces fused representation $\mathbf{f}$.

### Stage 11: Multi-Task Predictions
- Generates ICM logits $\in \mathbb{R}^3$, TE logits $\in \mathbb{R}^3$, frame-level stage logits $\in \mathbb{R}^{64 \times 16}$, and presence logits $\in \mathbb{R}^{16}$.
- Converts morphology logits to Softmax probabilities and developmental stages to Sigmoid probabilities.

### Stage 12: Explainability Engine
- Hook-based Grad-CAM calculates analytical gradients through patch embeddings for predicted ICM and TE classes.
- Temporal occlusion computes confidence drop across representative frames.
- Spatial 4x4 grid occlusion computes image region importance on the highest-attention frame.

### Stage 13: Visual Diagnostics Rendering
- Matplotlib (Agg backend) renders 5 publication-ready diagnostic charts:
  1. `morphology_probabilities.png`
  2. `event_presence.png`
  3. `event_timeline_heatmap.png`
  4. `event_trajectories.png`
  5. `temporal_importance.png`
- Generates 3-panel Grad-CAM comparison figures for 4 key developmental frames.

### Stage 14: Report Generation & Export Packaging
- Generates `prediction_summary.json`, `frame_predictions.csv`, and `event_presence.csv`.
- Compiles all artifacts (excluding raw extracted images) into a compressed portable archive: `analysis_<id>_results.zip`.
