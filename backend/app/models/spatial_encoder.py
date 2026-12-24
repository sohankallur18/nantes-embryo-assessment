"""
Nantes DINOv3 Spatial Encoder
Extracted from notebook cell 10 with exact architecture and dimension preservation.
"""

from typing import Optional
import torch
import torch.nn as nn
import timm


class NantesSpatialEncoder(nn.Module):
    """
    Spatial encoder for individual embryo frames.

    Input:  x: [B, T, 3, H, W]
    Output: [B, T, feature_dim] (256-dim)
    """

    def __init__(
        self,
        backbone_name: str = "hf-hub:timm/vit_small_patch16_dinov3.lvd1689m",
        feature_dim: int = 256,
        freeze_backbone: bool = True,
        encoder_batch_size: int = 16,
        pretrained: bool = False,
    ):
        super().__init__()
        self.backbone_name = backbone_name
        self.feature_dim = feature_dim
        self.freeze_backbone = bool(freeze_backbone)
        self.encoder_batch_size = int(encoder_batch_size)

        # Create model using timm.
        # When pretrained=False, model is initialized with correct architecture
        # so trained checkpoint weights can be loaded cleanly without external network calls.
        self.backbone = timm.create_model(
            backbone_name,
            pretrained=pretrained,
            num_classes=0,
            global_pool="avg",
        )

        self.backbone_output_dim = int(self.backbone.num_features)
        if self.backbone_output_dim != 384:
            raise RuntimeError(
                f"Unexpected DINOv3 feature dimension. Expected 384, got {self.backbone_output_dim}"
            )

        self.projection = nn.Sequential(
            nn.Linear(self.backbone_output_dim, feature_dim),
            nn.LayerNorm(feature_dim),
            nn.GELU(),
            nn.Dropout(0.10),
        )

        if self.freeze_backbone:
            for parameter in self.backbone.parameters():
                parameter.requires_grad = False
            self.backbone.eval()

        for parameter in self.projection.parameters():
            parameter.requires_grad = True

    def train(self, mode: bool = True):
        super().train(mode)
        if self.freeze_backbone:
            self.backbone.eval()
        return self

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        if x.ndim != 5:
            raise ValueError(f"Spatial encoder expects [B, T, C, H, W], got {tuple(x.shape)}")

        batch_size, time_steps, channels, height, width = x.shape
        if not torch.is_floating_point(x):
            x = x.float()

        # [B, T, C, H, W] -> [B*T, C, H, W]
        x_flat = x.reshape(batch_size * time_steps, channels, height, width)

        feature_chunks = []
        for frame_chunk in torch.split(x_flat, self.encoder_batch_size, dim=0):
            if self.freeze_backbone:
                with torch.no_grad():
                    chunk_features = self.backbone(frame_chunk)
            else:
                chunk_features = self.backbone(frame_chunk)
            feature_chunks.append(chunk_features)

        backbone_features = torch.cat(feature_chunks, dim=0)
        projected_features = self.projection(backbone_features)

        # [B*T, feature_dim] -> [B, T, feature_dim]
        return projected_features.reshape(batch_size, time_steps, self.feature_dim)

    def total_parameter_count(self) -> int:
        return sum(p.numel() for p in self.parameters())

    def trainable_parameter_count(self) -> int:
        return sum(p.numel() for p in self.parameters() if p.requires_grad)
