# Workspace Organization Report: NANTES-EMBRYO-ASSESSMENT

**Execution Date & Time**: 2026-11-25 16:28:00+05:30  
**Operating System**: Windows (PowerShell)  
**Lead Architect / Engineer**: Antigravity Project Organization System  

---

## 1. Directory Locations

- **Source Workspace Directory**: `S:\SDP Website`
- **Destination Project Directory**: `S:\SDP Website\NANTES-EMBRYO-ASSESSMENT`

---

## 2. Selected Jupyter Notebook

- **Selected File**: `S:\SDP Website\SDP_Project.ipynb`
- **Destination**: `NANTES-EMBRYO-ASSESSMENT\reference\SDP_Project.ipynb`
- **File Size**: 6,243,058 bytes (~5.95 MB)
- **SHA-256 Checksum**: `5460d29146b3bb1dac39e9cf6dc152bc90e3e2d198e1b20b73685c23e6690bfd`
- **Cell Count & Validation**: 37 notebook nodes (18 markdown headers `***CELL 1***` through `***CELL 18***`, 18 corresponding code implementation cells, 1 trailing empty cell).
- **Architecture Validation**: Confirmed authoritative DINOv3 implementation (DINOv3 ViT-S/16 spatial encoder, 4-layer temporal transformer, gated spatial-temporal fusion, ICM/TE Grad-CAM in Cell 16, model export in Cell 17, and ZIP-based inference in Cell 18). No legacy EfficientNetV2-S files were present.

---

## 3. Trained Model Package & Weights (`backend/weights/dinov3_v1/`)

### 3.1 Primary Checkpoint
- **Filename**: `nantes_final_model.pt`
- **Size**: 98,069,995 bytes (93.53 MB)
- **SHA-256 Checksum**: `a9d30d508a0e0e9c474bd0a6ff2e25a5cc031ae78e2741839644014625f883b3`
- **Verification**: Exactly matches the authoritative checksum in `checksums_sha256.json`, `export_summary.json`, and `drive_verification_manifest.json`.

### 3.2 Secondary State Dictionary
- **Filename**: `nantes_final_model_state.pt`
- **Size**: 98,060,475 bytes (93.52 MB)
- **SHA-256 Checksum**: `bee1d20eb06fa0f502c58164694ba4c580fd80aa7b181bd0a6688f8054ff1dee`
- **Verification**: Exactly matches `checksums_sha256.json` and `drive_verification_manifest.json`.

### 3.3 Copied Configuration Files
All configuration and manifest files were verified to be valid JSON / CSV:

| Destination Path | Source File | Size (Bytes) | SHA-256 Hash |
| :--- | :--- | :---: | :--- |
| `backend/weights/dinov3_v1/architecture_config.json` | `architecture_config.json` | 3,298 | `c80b163c3e180559f48eba09d67ab48514f4a1fce0b6eb69025626f81f53e34c` |
| `backend/weights/dinov3_v1/preprocessing_config.json` | `preprocessing_config.json` | 1,661 | `33ceb5c8e68e61a03db8e3ffc8dfed01d89bfceaafe625a6150c4effe6ec6fa4` |
| `backend/weights/dinov3_v1/sampling_config.json` | `sampling_config.json` | 533 | `4d99ef67d43ba47e18ecfbadb881b77d99518cc4f55cfe37d1a9381be7ef9e6b` |
| `backend/weights/dinov3_v1/label_config.json` | `label_config.json` | 980 | `d3c8fe7a0cb7c47536cc39daf343031fc72f13d333ec7b3a966403767114127c` |
| `backend/weights/dinov3_v1/training_metadata.json` | `training_metadata.json` | 5,190 | `e61a25946417ebba2686b3dd590e1ff2881332b7f3e7deb1c0ffd5c85c46e947` |
| `backend/weights/dinov3_v1/deployment_manifest.json` | `deployment_manifest.json` | 2,973 | `9907206f63c5615b01ec087b1d3739f040b719420697b8ed2777ad9c60df7315` |
| `backend/weights/dinov3_v1/checksums_sha256.json` | `checksums_sha256.json` | 198 | `885716c7b7e4b5be085050107fae5df424b15084ec4a74744f853e2e9f1759cf` |
| `backend/weights/dinov3_v1/export_summary.json` | `export_summary.json` | 4,523 | `55c6414a496ea8f93cc5d061ed49559b4e2bcf44cb67dc448cc9025dd02d2aee` |
| `backend/weights/dinov3_v1/drive_verification_manifest.json` | `drive_verification_manifest.json` | 10,311 | `7e02973a86ecacb6a605cb6554ace96c70e8c48b1f4dc70b69c0b54ec818f215` |
| `reference/export_metadata/artifact_manifest.json` | `artifact_manifest.json` | 1,899 | `daca36ede1e4331e8bc39caf97e0831518faf325ec699f87d57743648f676ab1` |
| `reference/export_metadata/artifact_inventory.csv` | `artifact_inventory.csv` | 3,965 | `5081ffe94716eaaf1653b00741d2bf7b71cdc9189176e8bae3eb99802983fa95` |
| `reference/export_metadata/drive_verification_manifest.json` | `drive_verification_manifest.json` | 10,311 | `7e02973a86ecacb6a605cb6554ace96c70e8c48b1f4dc70b69c0b54ec818f215` |

---

## 4. Research Artifacts

### 4.1 Training Artifacts (`research_assets/training/`)
Source folder identified: `training-20261125T101144Z-1-001/training/`
- `epoch_performance_metrics.json` (13,759 bytes, SHA-256: `cca6e3c968cf50f77fd54cf53219556bc19da56f9cf8b979f4482de5639e38c4`)
- `spatial_encoder_config.json` (666 bytes, SHA-256: `bb7cba27fbe2a789463a4ab498e8310f6922974c4833bf53296038bca670fae0`)
- `training_config.json` (3,375 bytes, SHA-256: `13c789af098ff519a3a52d8d18f0481da5f9fcad2efe3f5e14effe2d4f6133ff`)
- `training_history.csv` (13,190 bytes, SHA-256: `a665d69e1df7a671b9aec56780a75f11e94a34edf4020cb22063e93a2b0f907f`)
- `training_history.json` (17,347 bytes, SHA-256: `5af63982ca5ddfcd455f265979a9993ec945509bc2b84366f2df5495a62ff0fc`)
- `training_state.json` (709 bytes, SHA-256: `d47fd9daa67f1b82a4fca3c3fc935f8d17b1d3d93ec0d65efe77bd64d8b734a1`)
- `training_plots/training_loss_curves.png` (98,270 bytes, SHA-256: `ad9f17149d8bea8900c073addbf500546bbc266ed17fee3472e36436cca33c20`)
- `training_plots/validation_grading_performance.png` (187,347 bytes, SHA-256: `f09d6795d401c8f52a8d5ba96dc5a2d44ead188cbe1c6d6ca13e246542525386`)

### 4.2 Evaluation Artifacts (`research_assets/evaluation/`)
Source folder identified: `evaluation-20261125T101143Z-1-001/evaluation/`
- `evaluation_summary.json` (2,704 bytes, SHA-256: `dcca95a76db91e3c10d7a232cfa44dc708895e4dfb9ef4017cc060c14f2d44b7`)
- `icm_confusion_matrix.png` (49,574 bytes, SHA-256: `1b40783da31b68059942bd9eb732caddd1e9468202275cb73e8aeceb7a1c38c6`)
- `icm_confusion_matrix_counts.csv` (86 bytes, SHA-256: `18ae98b49e55cadbaf308a12b59d3e92474b40aa00351640d26d8f28586de65b`)
- `overall_test_metrics.csv` (172 bytes, SHA-256: `605f4d902a8b07a313e25460411f109c8b6568313b87fbf63f0e5c78ff541aef`)
- `test_embryo_predictions.csv` (7,399 bytes, SHA-256: `399b8baf0b4587af5929f1b55439c49809a780638c82a23304288ee68642e5d7`)
- `te_confusion_matrix.png` (47,414 bytes, SHA-256: `9e506a785a4540f5bdcb925192562f7010c04d8bd55276f669577049690e2d3e`)
- `te_confusion_matrix_counts.csv` (87 bytes, SHA-256: `3a3731d6c90fdbc246cd69e9b18b891dfcdbb43edadf085c918ab35db1486678`)

### 4.3 Explainability Artifacts (`research_assets/explainability/`)
Source folder identified: `explainability-20261125T101143Z-1-001/explainability/`
Full folder hierarchy preserved under `icm_te_gradcam/` and summarized at the root:
- `explainability_manifest.json` (4,574 bytes, SHA-256: `c907a9e563c27a69b8ade5de0af69f315d2e302b0ee03fd384307f0bb9c61911`)
- `explainability_summary.csv` (2,342 bytes, SHA-256: `0a26be9fae9c1d6c4ffca197f9ae123925507df6f4a607a4cd11132591c9ab40`)
- `explainability_summary.json` (5,603 bytes, SHA-256: `c402605341c5cd2543219e443d7154f0cb815ec59549ea2540160c839f55916f`)

Embryo Grad-CAM Visualization Assets:
- **`AAL839-6`**:
  - `combined_figures/frame_032_gradcam_comparison.png` (344,130 bytes, SHA-256: `b143b70543966e7980698f17bb15bda40e7529001a9883b27e0e773c2d751de0`)
  - `icm_gradcam/frame_032_icm_gradcam.png` (129,075 bytes, SHA-256: `d3de1e0247b12c99e545abb5fd0f5752817556928d7ff47628867127cbfcac37`)
  - `original_frames/frame_032_original.png` (101,210 bytes, SHA-256: `43ad7488f09f6dd4f700f89b2cd16d2cec6bf7b80032b7c82449abbe5610f2e9`)
  - `te_gradcam/frame_032_te_gradcam.png` (124,246 bytes, SHA-256: `66fb6a67e1cd68e96f1658eb9acf898b4513ef376a704b82a8e6afd66fa13ba0`)
- **`AL884-2`**:
  - `combined_figures/frame_032_gradcam_comparison.png` (335,015 bytes, SHA-256: `c58a71a290adabec5cc350810e72466f9acd8e3c9e5c273794b79b3f07ea95a1`)
  - `icm_gradcam/frame_032_icm_gradcam.png` (127,136 bytes, SHA-256: `39da707374bf22c64ab6522f77cc8fe9c11c82a49f74722e1148adf2f0200e04`)
  - `original_frames/frame_032_original.png` (99,866 bytes, SHA-256: `aef77dc2b46892e8899e23a3e4fc65d8e5919ef5016997d963f4ce5990e3c9ed`)
  - `te_gradcam/frame_032_te_gradcam.png` (123,648 bytes, SHA-256: `37521fb80d0857a3d2239793aafe8ca770e122f6d206e3a9f9565d71a83dee33`)
- **`AM365-7`**:
  - `combined_figures/frame_032_gradcam_comparison.png` (370,985 bytes, SHA-256: `6845b7a999b5d33313945138cd7b77bc47a3bd3c3c6773978bf07c3ea4012bac`)
  - `icm_gradcam/frame_032_icm_gradcam.png` (134,133 bytes, SHA-256: `73f3f1b58ce1d536948ed449e2a439f53100c7283ca07b6401f27a4d026fb557`)
  - `original_frames/frame_032_original.png` (82,817 bytes, SHA-256: `134eaeec3e287bff11283549dacd0b35ffe6fdce8c7894bd38c2fe1477c8dce1`)
  - `te_gradcam/frame_032_te_gradcam.png` (127,563 bytes, SHA-256: `fe4ebdc9dcdf870f5ff4e90cd9e3bfbf42169151bd2cd38374bfdfe434f53618`)

---

## 5. Sample Test Archive Status

- **Archive Name**: `SS527-8.zip`
- **Expected Destination**: `NANTES-EMBRYO-ASSESSMENT/sample_test/SS527-8.zip`
- **Current Status**: **NOT PRESENT in workspace**
- **Action Taken**: The dedicated directory `NANTES-EMBRYO-ASSESSMENT/sample_test/` was successfully created and stands ready to receive the sample ZIP. Per strict safety protocols, no substitute archives or raw training sets were placed here.

---

## 6. Discrepancies, Missing Files & Ambiguities

1. **Missing Files**:
   - `SS527-8.zip`: Missing from the workspace download. Staging directory created.
   - `best_training_checkpoint.pth` (121,359,787 bytes): Listed in `drive_verification_manifest.json` and `artifact_inventory.csv` under `checkpoints/`, but not included in the downloaded archive files. This is a `.pth` intermediate training checkpoint and is not required for inference deployment.
2. **Duplicate Files Detected in Workspace**: **0 duplicates**. Every source file was unique.
3. **Ambiguous Candidates**: **0 ambiguous candidates**. The notebook, checkpoint weights, and configuration manifests matched all target contracts unequivocally.
4. **Copy Errors**: **0 errors**. All 48 scheduled file copies completed with verified bitwise integrity.

---

## 7. SHA-256 Verification Summary

Every destination file was verified by computing its SHA-256 hash immediately post-copy and comparing against the source hash and published manifest checksums. **Verification Pass Rate: 100% (48/48 files verified)**.

---

## 8. Files Intentionally Preserved Outside Project Directory

In accordance with file safety rules (never deleting or moving original files):
- `S:\SDP Website\training-20261125T101144Z-1-001/` (Complete original training download)
- `S:\SDP Website\evaluation-20261125T101143Z-1-001/` (Complete original evaluation download)
- `S:\SDP Website\explainability-20261125T101143Z-1-001/` (Complete original explainability download)
- Root original downloads: `SDP_Project.ipynb`, `nantes_final_model.pt`, `nantes_final_model_state.pt`, and all 10 root configuration JSON/CSV files remain intact in `S:\SDP Website`.

---

## 9. Final Target Directory Tree

```text
NANTES-EMBRYO-ASSESSMENT/
├── README.md
├── ORGANIZATION_REPORT.md
│
├── reference/
│   ├── SDP_Project.ipynb
│   └── export_metadata/
│       ├── artifact_inventory.csv
│       ├── artifact_manifest.json
│       └── drive_verification_manifest.json
│
├── backend/
│   └── weights/
│       └── dinov3_v1/
│           ├── architecture_config.json
│           ├── checksums_sha256.json
│           ├── deployment_manifest.json
│           ├── drive_verification_manifest.json
│           ├── export_summary.json
│           ├── label_config.json
│           ├── nantes_final_model.pt
│           ├── nantes_final_model_state.pt
│           ├── preprocessing_config.json
│           ├── sampling_config.json
│           └── training_metadata.json
│
├── research_assets/
│   ├── training/
│   │   ├── epoch_performance_metrics.json
│   │   ├── spatial_encoder_config.json
│   │   ├── training_config.json
│   │   ├── training_history.csv
│   │   ├── training_history.json
│   │   ├── training_state.json
│   │   └── training_plots/
│   │       ├── training_loss_curves.png
│   │       └── validation_grading_performance.png
│   │
│   ├── evaluation/
│   │   ├── evaluation_summary.json
│   │   ├── icm_confusion_matrix.png
│   │   ├── icm_confusion_matrix_counts.csv
│   │   ├── overall_test_metrics.csv
│   │   ├── test_embryo_predictions.csv
│   │   ├── te_confusion_matrix.png
│   │   └── te_confusion_matrix_counts.csv
│   │
│   └── explainability/
│       ├── explainability_manifest.json
│       ├── explainability_summary.csv
│       ├── explainability_summary.json
│       └── icm_te_gradcam/
│           ├── explainability_manifest.json
│           ├── explainability_summary.csv
│           ├── explainability_summary.json
│           ├── AAL839-6/
│           │   ├── combined_figures/
│           │   │   └── frame_032_gradcam_comparison.png
│           │   ├── icm_gradcam/
│           │   │   └── frame_032_icm_gradcam.png
│           │   ├── original_frames/
│           │   │   └── frame_032_original.png
│           │   └── te_gradcam/
│           │       └── frame_032_te_gradcam.png
│           ├── AL884-2/
│           │   ├── combined_figures/
│           │   │   └── frame_032_gradcam_comparison.png
│           │   ├── icm_gradcam/
│           │   │   └── frame_032_icm_gradcam.png
│           │   ├── original_frames/
│           │   │   └── frame_032_original.png
│           │   └── te_gradcam/
│           │       └── frame_032_te_gradcam.png
│           └── AM365-7/
│               ├── combined_figures/
│               │   └── frame_032_gradcam_comparison.png
│               ├── icm_gradcam/
│               │   └── frame_032_icm_gradcam.png
│               ├── original_frames/
│               │   └── frame_032_original.png
│               └── te_gradcam/
│                   └── frame_032_te_gradcam.png
│
└── sample_test/
```
