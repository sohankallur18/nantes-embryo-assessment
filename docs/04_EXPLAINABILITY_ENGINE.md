# 04 — Explainability & Attribution Engine

## 1. Scientific Rationale

Deep learning models deployed in embryology must provide interpretable visual evidence so embryologists can verify that predictions rely on biological morphology (such as cell compaction, blastocoel expansion, and trophectoderm cohesion) rather than imaging artifacts (such as petri dish markings or debris).

The Nantes system implements three complementary explainability modalities:
1. **Sequence-Conditioned DINOv3 Grad-CAM** (Spatial attention)
2. **Temporal Frame Occlusion** (Time-point sensitivity)
3. **Spatial Grid Occlusion** (Regional sensitivity verification)

---

## 2. Sequence-Conditioned DINOv3 Grad-CAM

### 2.1 Hook Target Layer
Standard Vision Transformers lack late convolutional layers. In the DINOv3 ViT-S/16 backbone, spatial localization is captured at the initial patch embedding layer:
```python
target_layer = model.spatial_encoder.backbone.patch_embed.proj  # Conv2d(3, 384, kernel_size=16, stride=16)
```

### 2.2 Analytical Formulation
Let $A^k \in \mathbb{R}^{16 \times 16}$ be the spatial activation map of the $k$-th patch embedding channel for frame $t$, and let $y^c$ be the model logit for class $c \in \{\text{ICM}, \text{TE}\}$.

Gradients are pooled to obtain channel importance weights $\alpha_k^c$:
$$\alpha_k^c = \frac{1}{Z} \sum_{i=1}^{16} \sum_{j=1}^{16} \frac{\partial y^c}{\partial A_{i,j}^k}$$

The Grad-CAM heatmap $L_{\text{Grad-CAM}}^c$ is computed via rectified linear combination:
$$L_{\text{Grad-CAM}}^c(t) = \text{ReLU}\left(\sum_{k=1}^{384} \alpha_k^c A^k\right)$$

The resulting $16 \times 16$ map is bilinearly upsampled to $256 \times 256$ and normalized to $[0, 1]$.

### 2.3 Safe Attribution Protocol
During Grad-CAM calculation, model parameters are **never unfrozen** and no optimizer steps occur:
- Activations are detached into temporary gradient leaves (`requires_grad_(True)`).
- The spatial encoder's `no_grad()` branch is temporarily bypassed solely to propagate gradients backward to the patch activations.
- Gradients are immediately purged after heatmap generation.

---

## 3. Temporal Occlusion Analysis

Temporal occlusion measures the sensitivity of morphology grading to specific time points:
1. A target frame $i$ is replaced by the average of its adjacent neighbors:
   $$\tilde{\mathbf{x}}_i = \frac{1}{2}(\mathbf{x}_{i-1} + \mathbf{x}_{i+1})$$
2. The model re-evaluates the occluded sequence to obtain new morphology score $\tilde{S}_i$.
3. The temporal importance $I_{\text{temporal}}(i)$ is the confidence drop:
   $$I_{\text{temporal}}(i) = S_{\text{baseline}} - \tilde{S}_i$$

Positive values identify critical developmental milestones (e.g. initial cleavage or cavitation) where frame alteration significantly reduces model confidence.

---

## 4. Spatial Grid Occlusion

To provide non-gradient verification of Grad-CAM heatmaps:
- The highest-attention frame is partitioned into a $4 \times 4$ grid (16 rectangular patches).
- Each patch is sequentially masked to the ImageNet mean (value 0.0 in normalized space).
- The drop in morphology confidence is mapped to a spatial heatmap, corroborating that cellular regions drive classification.
