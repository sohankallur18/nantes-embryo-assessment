"""
Full Nantes Spatial-Temporal Multi-Task Model Wrapper.
Extracted from notebook cell 13 with exact architecture and dimension preservation.
"""

from typing import Dict
import torch
import torch.nn as nn

from .spatial_encoder import NantesSpatialEncoder
from .temporal_encoder import NantesTemporalTransformer
from .fusion import NantesFusionPredictionModel


class NantesSpatialTemporalModel(nn.Module):
    """
    Complete Nantes spatial-temporal model wrapper.

    Pipeline:
        frames [B, T, C, H, W]
          ↓
        DINOv3 Spatial Encoder -> spatial_features [B, T, D]
          ↓
        Temporal Transformer   -> frame_features [B, T, D], temporal_representation [B, D]
          ↓
        Gated Fusion & Heads   -> ICM logits, TE logits, frame event logits, presence logits
    """

    def __init__(
        self,
        spatial_encoder: nn.Module,
        temporal_encoder: nn.Module,
        fusion_model: nn.Module,
    ):
        super().__init__()
        self.spatial_encoder = spatial_encoder
        self.temporal_encoder = temporal_encoder
        self.fusion_model = fusion_model

    def forward(
        self,
        frames: torch.Tensor,
        normalized_times: torch.Tensor,
        temporal_mask: torch.Tensor,
    ) -> Dict[str, torch.Tensor]:
        if frames.ndim != 5:
            raise ValueError(f"frames must have shape [B, T, C, H, W], got {tuple(frames.shape)}")

        if temporal_mask.dtype != torch.bool:
            temporal_mask = temporal_mask.bool()

        # Spatial branch
        spatial_features = self.spatial_encoder(frames)

        # Temporal branch
        temporal_outputs = self.temporal_encoder(
            spatial_features=spatial_features,
            normalized_times=normalized_times,
            temporal_mask=temporal_mask,
        )

        # Fusion + prediction heads
        outputs = self.fusion_model(
            spatial_features=spatial_features,
            temporal_outputs=temporal_outputs,
            temporal_mask=temporal_mask,
        )

        # Retain intermediate features for explainability and diagnostics
        outputs["spatial_features"] = spatial_features
        outputs["temporal_frame_features"] = temporal_outputs["frame_features"]

        return outputs

    def total_parameter_count(self) -> int:
        return sum(p.numel() for p in self.parameters())

    def trainable_parameter_count(self) -> int:
        return sum(p.numel() for p in self.parameters() if p.requires_grad)


def create_nantes_model(
    pretrained_backbone: bool = False,
    encoder_batch_size: int = 16,
) -> NantesSpatialTemporalModel:
    """Instantiate a complete NantesSpatialTemporalModel with default architecture."""
    spatial_encoder = NantesSpatialEncoder(
        backbone_name="hf-hub:timm/vit_small_patch16_dinov3.lvd1689m",
        feature_dim=256,
        freeze_backbone=True,
        encoder_batch_size=encoder_batch_size,
        pretrained=pretrained_backbone,
    )
    temporal_encoder = NantesTemporalTransformer(
        feature_dim=256,
        num_frames=64,
        num_layers=4,
        num_heads=8,
        feedforward_dim=512,
        dropout=0.10,
    )
    fusion_model = NantesFusionPredictionModel(
        feature_dim=256,
        num_events=16,
        icm_classes=3,
        te_classes=3,
    )
    return NantesSpatialTemporalModel(
        spatial_encoder=spatial_encoder,
        temporal_encoder=temporal_encoder,
        fusion_model=fusion_model,
    )
