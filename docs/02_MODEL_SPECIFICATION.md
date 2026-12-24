# 02 — DINOv3 Model Specification & Architecture

## 1. Model Overview

The Nantes assessment model is a hybrid **Spatial-Temporal Vision Transformer** designed specifically for time-lapse embryo imaging. It combines high-resolution single-frame morphological representations with long-range developmental trajectory modeling.

```text
INPUT SEQUENCE: [Batch, 64 Frames, 3 Channels, 256 Height, 256 Width]
  │
  ├───► SPATIAL ENCODER: DINOv3 ViT-S/16 Backbone (Frozen, 384 Native Dim)
  │       │
  │       ▼ Chunked Patch Extraction (batch_size=16)
  │     Linear Projection (384 -> 256) + LayerNorm + GELU + Dropout(0.1)
  │       │
  │       ▼
  │     Spatial Frame Embeddings: [Batch, 64, 256]
  │
  ├───► TEMPORAL ENCODER: 4-Layer Transformer Encoder (8 Heads, 512 FF Dim)
  │       │
  │       ├─── Input Normalization (LayerNorm 256)
  │       ├─── Elapsed-Time MLP Embedding (1 -> 128 -> 256)
  │       ├─── Learned CLS Token + Learned Positional Embeddings (1..65)
  │       └─── Key Padding Masking (~valid_mask)
  │       │
  │       ▼
  │     Frame Temporal Features: [Batch, 64, 256]
  │     Embryo Temporal Rep:    [Batch, 256] (0.5 * CLS + 0.5 * Masked Mean)
  │
  ├───► GATED SPATIAL-TEMPORAL FUSION
  │       │
  │       ├─── Masked Spatial Attention Pooling -> Spatial Rep [Batch, 256]
  │       ├─── Feature-Wise Gate: Sigmoid(MLP([Spatial, Temporal]))
  │       ├─── Fused = Gate * Spatial + (1 - Gate) * Temporal
  │       └─── Residual Refinement MLP -> Final Rep [Batch, 256]
  │
  └───► FOUR PREDICTION HEADS
          ├─── ICM Head:        Linear(256->256) -> GELU -> Linear(256->3)  [A, B, C]
          ├─── TE Head:         Linear(256->256) -> GELU -> Linear(256->3)  [A, B, C]
          ├─── Frame Event Head: Linear(256->256) -> GELU -> Linear(256->16) [64, 16]
          └─── Presence Head:   Linear(256->256) -> GELU -> Linear(256->16) [16]
```

---

## 2. Parameter Audit & Layer Verification

The restored model (`nantes_final_model.pt`) contains **274 state dictionary keys** and **24,485,671 total parameters**, distributed as follows:

| Component | Submodule | Parameter Count | Trainable at Deployment | Role |
| :--- | :--- | :--- | :--- | :--- |
| **Spatial Backbone** | `spatial_encoder.backbone.*` | 21,586,944 | No (Frozen) | Native DINOv3 ViT-S/16 patch representations |
| **Spatial Projection** | `spatial_encoder.projection.*` | 99,072 | Yes | Adapts 384-dim native features to 256-dim model space |
| **Elapsed-Time Embedding** | `temporal_encoder.time_embedding.*` | 33,280 | Yes | Converts continuous elapsed time into temporal bias |
| **Temporal Transformer** | `temporal_encoder.transformer.*` | 2,106,624 | Yes | 4 layers of self-attention modeling trajectory |
| **Spatial Attention Pooling** | `fusion_model.spatial_attention.*` | 33,025 | Yes | Learns frame-level morphological attention weights |
| **Gated Fusion** | `fusion_model.fusion.*` | 394,496 | Yes | Dynamic feature-wise spatial/temporal gate |
| **ICM Head** | `fusion_model.icm_head.*` | 66,819 | Yes | 3-class Inner Cell Mass classifier |
| **TE Head** | `fusion_model.te_head.*` | 66,819 | Yes | 3-class Trophectoderm classifier |
| **Frame Event Head** | `fusion_model.event_frame_head.*` | 70,160 | Yes | Multi-label 16-stage frame classifier |
| **Event Presence Head** | `fusion_model.event_presence_head.*`| 70,160 | Yes | Multi-label 16-stage embryo classifier |
| **Position / CLS Tokens** | `temporal_encoder.position_embedding` | 16,640 | Yes | Learned temporal sequence coordinates |
| **TOTAL** | — | **24,485,671** | — | Fully verified against PyTorch state dict |

---

## 3. Mathematical Formulation

### 3.1 Gated Spatial-Temporal Fusion
Let $\mathbf{s} \in \mathbb{R}^{256}$ be the spatial representation from masked attention pooling, and $\mathbf{t} \in \mathbb{R}^{256}$ be the temporal representation from the Transformer encoder:

$$\mathbf{g} = \sigma\left(\mathbf{W}_g [\text{LN}(\mathbf{s}) \,\|\, \text{LN}(\mathbf{t})] + \mathbf{b}_g\right) \in (0, 1)^{256}$$

$$\mathbf{f}_{\text{fused}} = \mathbf{g} \odot \mathbf{s} + (1 - \mathbf{g}) \odot \mathbf{t}$$

$$\mathbf{f}_{\text{out}} = \text{LN}\left(\mathbf{f}_{\text{fused}} + \text{MLP}(\mathbf{f}_{\text{fused}})\right)$$

### 3.2 Spatial Attention Pooling
Given spatial frame features $\mathbf{X}_s \in \mathbb{R}^{64 \times 256}$ and temporal validity mask $\mathbf{m} \in \{0, 1\}^{64}$:

$$a_i = \mathbf{w}_a^\top \tanh(\mathbf{W}_a \mathbf{x}_{s,i} + \mathbf{b}_a)$$

$$\alpha_i = \frac{\exp(a_i) \cdot m_i}{\sum_{j=1}^{64} \exp(a_j) \cdot m_j + \epsilon}$$

$$\mathbf{s} = \sum_{i=1}^{64} \alpha_i \mathbf{x}_{s,i}$$

---

## 4. Output Labels & Classes

- **Inner Cell Mass (ICM)**: `["A", "B", "C"]` (Softmax probability distribution)
- **Trophectoderm (TE)**: `["A", "B", "C"]` (Softmax probability distribution)
- **Developmental Events (16)**:
  `["tPB2", "tPNa", "tPNf", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9+", "tM", "tSB", "tB", "tEB", "tHB"]`
  (Multi-label Sigmoid probabilities evaluated at frame and embryo levels).
