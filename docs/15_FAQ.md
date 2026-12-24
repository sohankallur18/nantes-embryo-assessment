# 15 — Frequently Asked Questions (FAQ)

## 1. General & Architecture Questions

### Q: Why DINOv3 ViT-S/16 instead of a standard ResNet or EfficientNet?
**A**: DINOv3 provides self-supervised visual representations trained on massive image collections. Its self-attention mechanism captures fine cellular boundaries, blastocoel expansion, and zona pellucida thickness without requiring millions of manually segmented medical labels.

### Q: Why is the spatial backbone frozen during initial training?
**A**: Freezing the 21.6M-parameter backbone preserves generic visual features, prevents catastrophic forgetting on small clinical cohorts, and reduces GPU training memory to fit within standard GPUs (such as the 16 GB Tesla T4 or 4 GB laptop GPUs). The 384-to-256 projection layer adapts features specifically to the embryo domain.

### Q: Why does the model sample exactly 64 frames?
**A**: 64 frames balance temporal resolution across the ~120 hours of embryonic culture with GPU memory and Transformer sequence length limits. It aligns with standard video Transformer architectures.

---

## 2. Clinical & Interpretability Questions

### Q: Can this system tell an embryologist which embryo to transfer?
**A**: **No.** The system is strictly a research and exploratory grading tool. Embryo transfer decisions involve clinical history, patient age, endometrial receptivity, and genetic findings (PGT-A) that this model does not evaluate.

### Q: How should the "Mean Morphology Confidence" be interpreted?
**A**: It is simply the arithmetic mean of the model's top predicted class probability for ICM and TE. It is an internal certainty metric, not a clinical implantation rate or viability score.

### Q: Why are ICM and TE evaluated independently?
**A**: Biological blastocysts frequently exhibit discordant grades (e.g. Grade A ICM with Grade B TE, or vice versa). Independent heads allow specialized feature pooling for the inner cell cluster versus the outer trophectoderm ring.

---

## 3. Technical & Operational Questions

### Q: Does the application require an active internet connection?
**A**: **No.** The complete application runs 100% offline. Pretrained model weights are stored locally in `backend/weights/dinov3_v1/nantes_final_model.pt`. The timm architecture is instantiated with `pretrained=False` to prevent network requests to Hugging Face during runtime.

### Q: Can I run this system on a machine without a dedicated GPU?
**A**: **Yes.** The inference engine automatically detects hardware. If no CUDA-capable GPU is found, it runs on CPU. Full 14-stage inference on CPU takes approximately 10 to 20 seconds per 64-frame sequence.

### Q: How do I export or backup assessment data?
**A**: Every assessment produces a self-contained results ZIP archive downloadable directly from the Results Dashboard (`/api/files/{id}/download`). MongoDB data can be backed up using standard `mongodump`.
