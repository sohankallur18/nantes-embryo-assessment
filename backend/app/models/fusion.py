"""
Masked Spatial Attention Pooling, Gated Spatial-Temporal Fusion, and Prediction Heads.
Extracted from notebook cell 12 with exact architecture and dimension preservation.
"""

from typing import Dict, Tuple
import torch
import torch.nn as nn


class MaskedSpatialAttentionPooling(nn.Module):
    """
    Learns which sampled frames contain the most useful spatial/morphological
    information and produces one spatial representation per embryo.

    Input:
        spatial_features : [B, T, D]
        temporal_mask    : [B, T]
    Output:
        pooled_features  : [B, D]
        attention_weights: [B, T]
    """

    def __init__(self, feature_dim: int = 256, hidden_dim: int = 128):
        super().__init__()
        self.score_network = nn.Sequential(
            nn.Linear(feature_dim, hidden_dim),
            nn.Tanh(),
            nn.Linear(hidden_dim, 1),
        )

    def forward(
        self, spatial_features: torch.Tensor, temporal_mask: torch.Tensor
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        if temporal_mask.dtype != torch.bool:
            temporal_mask = temporal_mask.bool()

        scores = self.score_network(spatial_features).squeeze(-1)
        scores = scores.masked_fill(~temporal_mask, torch.finfo(scores.dtype).min)
        attention_weights = torch.softmax(scores, dim=1)
        attention_weights = attention_weights.masked_fill(~temporal_mask, 0.0)
        normalization = attention_weights.sum(dim=1, keepdim=True).clamp_min(1e-8)
        attention_weights = attention_weights / normalization

        pooled_features = torch.sum(
            spatial_features * attention_weights.unsqueeze(-1), dim=1
        )
        return pooled_features, attention_weights


class GatedSpatialTemporalFusion(nn.Module):
    """
    Learns feature-wise importance between spatial and temporal information.
    fused = gate * spatial + (1 - gate) * temporal
    """

    def __init__(
        self,
        feature_dim: int = 256,
        hidden_dim: int = 256,
        dropout: float = 0.10,
    ):
        super().__init__()
        self.feature_dim = feature_dim

        self.spatial_norm = nn.LayerNorm(feature_dim)
        self.temporal_norm = nn.LayerNorm(feature_dim)

        self.gate_network = nn.Sequential(
            nn.Linear(feature_dim * 2, hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, feature_dim),
        )

        nn.init.zeros_(self.gate_network[-1].weight)
        nn.init.zeros_(self.gate_network[-1].bias)

        self.fusion_projection = nn.Sequential(
            nn.LayerNorm(feature_dim),
            nn.Linear(feature_dim, hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, feature_dim),
        )

        self.output_norm = nn.LayerNorm(feature_dim)

    def forward(
        self,
        spatial_representation: torch.Tensor,
        temporal_representation: torch.Tensor,
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        spatial = self.spatial_norm(spatial_representation)
        temporal = self.temporal_norm(temporal_representation)
        combined = torch.cat([spatial, temporal], dim=-1)

        gate = torch.sigmoid(self.gate_network(combined))
        fused = gate * spatial + (1.0 - gate) * temporal
        refined = self.fusion_projection(fused)
        fused_representation = self.output_norm(fused + refined)

        return fused_representation, gate


class ClassificationHead(nn.Module):
    """MLP classifier for ICM and TE morphology prediction."""

    def __init__(
        self,
        input_dim: int = 256,
        hidden_dim: int = 256,
        num_classes: int = 3,
        dropout: float = 0.10,
    ):
        super().__init__()
        self.network = nn.Sequential(
            nn.LayerNorm(input_dim),
            nn.Linear(input_dim, hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, num_classes),
        )

    def forward(self, features: torch.Tensor) -> torch.Tensor:
        return self.network(features)


class TemporalEventHead(nn.Module):
    """Predicts developmental events at each sampled temporal position."""

    def __init__(
        self,
        input_dim: int = 256,
        hidden_dim: int = 256,
        num_events: int = 16,
        dropout: float = 0.10,
    ):
        super().__init__()
        self.network = nn.Sequential(
            nn.LayerNorm(input_dim),
            nn.Linear(input_dim, hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, num_events),
        )

    def forward(self, frame_features: torch.Tensor) -> torch.Tensor:
        return self.network(frame_features)


class EventPresenceHead(nn.Module):
    """Predicts whether each developmental event occurs anywhere in the embryo sequence."""

    def __init__(
        self,
        input_dim: int = 256,
        hidden_dim: int = 256,
        num_events: int = 16,
        dropout: float = 0.10,
    ):
        super().__init__()
        self.network = nn.Sequential(
            nn.LayerNorm(input_dim),
            nn.Linear(input_dim, hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, num_events),
        )

    def forward(self, features: torch.Tensor) -> torch.Tensor:
        return self.network(features)


class NantesFusionPredictionModel(nn.Module):
    """
    Combines spatial and temporal branches and generates all supervised outputs.
    """

    def __init__(
        self,
        feature_dim: int = 256,
        num_events: int = 16,
        icm_classes: int = 3,
        te_classes: int = 3,
    ):
        super().__init__()
        self.feature_dim = feature_dim
        self.num_events = num_events
        self.icm_classes = icm_classes
        self.te_classes = te_classes

        self.spatial_attention = MaskedSpatialAttentionPooling(
            feature_dim=feature_dim,
            hidden_dim=feature_dim // 2,
        )

        self.fusion = GatedSpatialTemporalFusion(
            feature_dim=feature_dim,
            hidden_dim=feature_dim,
        )

        self.icm_head = ClassificationHead(
            input_dim=feature_dim,
            hidden_dim=feature_dim,
            num_classes=icm_classes,
        )

        self.te_head = ClassificationHead(
            input_dim=feature_dim,
            hidden_dim=feature_dim,
            num_classes=te_classes,
        )

        self.event_frame_head = TemporalEventHead(
            input_dim=feature_dim,
            hidden_dim=feature_dim,
            num_events=num_events,
        )

        self.event_presence_head = EventPresenceHead(
            input_dim=feature_dim,
            hidden_dim=feature_dim,
            num_events=num_events,
        )

    def forward(
        self,
        spatial_features: torch.Tensor,
        temporal_outputs: Dict[str, torch.Tensor],
        temporal_mask: torch.Tensor,
    ) -> Dict[str, torch.Tensor]:
        temporal_frame_features = temporal_outputs["frame_features"]
        temporal_representation = temporal_outputs["temporal_representation"]

        spatial_representation, spatial_attention = self.spatial_attention(
            spatial_features, temporal_mask
        )

        fused_representation, fusion_gate = self.fusion(
            spatial_representation, temporal_representation
        )

        icm_logits = self.icm_head(fused_representation)
        te_logits = self.te_head(fused_representation)

        event_frame_logits = self.event_frame_head(temporal_frame_features)
        event_frame_logits = event_frame_logits.masked_fill(
            ~temporal_mask.unsqueeze(-1), 0.0
        )

        event_presence_logits = self.event_presence_head(fused_representation)

        return {
            "spatial_representation": spatial_representation,
            "temporal_representation": temporal_representation,
            "fused_representation": fused_representation,
            "spatial_attention": spatial_attention,
            "fusion_gate": fusion_gate,
            "icm_logits": icm_logits,
            "te_logits": te_logits,
            "event_frame_logits": event_frame_logits,
            "event_presence_logits": event_presence_logits,
        }

    def total_parameter_count(self) -> int:
        return sum(p.numel() for p in self.parameters())

    def trainable_parameter_count(self) -> int:
        return sum(p.numel() for p in self.parameters() if p.requires_grad)
