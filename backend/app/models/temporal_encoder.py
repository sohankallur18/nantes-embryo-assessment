"""
Nantes Elapsed-Time Embedding and Temporal Transformer.
Extracted from notebook cell 11 with exact architecture and dimension preservation.
"""

import math
from typing import Dict, Optional
import torch
import torch.nn as nn


class ElapsedTimeEmbedding(nn.Module):
    """
    Converts one normalized elapsed-time value into a feature_dim vector.
    Input:  [B, T]
    Output: [B, T, feature_dim]
    """

    def __init__(
        self,
        output_dim: int = 256,
        hidden_dim: int = 128,
        dropout: float = 0.10,
    ):
        super().__init__()
        self.network = nn.Sequential(
            nn.Linear(1, hidden_dim),
            nn.GELU(),
            nn.LayerNorm(hidden_dim),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, output_dim),
            nn.LayerNorm(output_dim),
        )

    def forward(self, normalized_times: torch.Tensor) -> torch.Tensor:
        time_input = normalized_times.unsqueeze(-1)
        return self.network(time_input)


class NantesTemporalTransformer(nn.Module):
    """
    Temporal Transformer for embryo developmental trajectory modeling.

    Inputs:
        spatial_features: [B, T, D]
        normalized_times: [B, T]
        temporal_mask:    [B, T] (bool: True=valid, False=padding)

    Outputs dict:
        frame_features:          [B, T, D]
        temporal_representation: [B, D]
        attention_valid_mask:    [B, T]
    """

    def __init__(
        self,
        feature_dim: int = 256,
        num_frames: int = 64,
        num_layers: int = 4,
        num_heads: int = 8,
        feedforward_dim: int = 512,
        dropout: float = 0.10,
        use_time_embedding: bool = True,
        use_learned_positional_embedding: bool = True,
        use_cls_token: bool = True,
    ):
        super().__init__()
        self.feature_dim = feature_dim
        self.num_frames = num_frames
        self.num_layers = num_layers
        self.num_heads = num_heads
        self.feedforward_dim = feedforward_dim
        self.dropout = dropout

        self.input_norm = nn.LayerNorm(feature_dim)

        if use_time_embedding:
            self.time_embedding = ElapsedTimeEmbedding(
                output_dim=feature_dim,
                hidden_dim=feature_dim // 2,
                dropout=dropout,
            )
        else:
            self.time_embedding = None

        sequence_length = num_frames + 1 if use_cls_token else num_frames

        if use_learned_positional_embedding:
            self.position_embedding = nn.Parameter(
                torch.zeros(1, sequence_length, feature_dim)
            )
        else:
            self.register_parameter("position_embedding", None)

        if use_cls_token:
            self.cls_token = nn.Parameter(torch.zeros(1, 1, feature_dim))
        else:
            self.register_parameter("cls_token", None)

        encoder_layer = nn.TransformerEncoderLayer(
            d_model=feature_dim,
            nhead=num_heads,
            dim_feedforward=feedforward_dim,
            dropout=dropout,
            activation="gelu",
            batch_first=True,
            norm_first=True,
        )

        self.transformer = nn.TransformerEncoder(
            encoder_layer=encoder_layer,
            num_layers=num_layers,
            norm=nn.LayerNorm(feature_dim),
            enable_nested_tensor=False,
        )

        self.output_norm = nn.LayerNorm(feature_dim)
        self._initialize_parameters()

    def _initialize_parameters(self):
        if self.position_embedding is not None:
            nn.init.trunc_normal_(self.position_embedding, std=0.02)
        if self.cls_token is not None:
            nn.init.trunc_normal_(self.cls_token, std=0.02)
        for module in self.modules():
            if isinstance(module, nn.Linear):
                nn.init.xavier_uniform_(module.weight)
                if module.bias is not None:
                    nn.init.zeros_(module.bias)

    @staticmethod
    def _masked_mean(features: torch.Tensor, valid_mask: torch.Tensor) -> torch.Tensor:
        mask = valid_mask.unsqueeze(-1).to(features.dtype)
        numerator = (features * mask).sum(dim=1)
        denominator = mask.sum(dim=1).clamp_min(1.0)
        return numerator / denominator

    def forward(
        self,
        spatial_features: torch.Tensor,
        normalized_times: torch.Tensor,
        temporal_mask: torch.Tensor,
    ) -> Dict[str, torch.Tensor]:
        batch_size, time_steps, feature_dim = spatial_features.shape

        if temporal_mask.dtype != torch.bool:
            temporal_mask = temporal_mask.bool()

        x = self.input_norm(spatial_features)

        if self.time_embedding is not None:
            x = x + self.time_embedding(normalized_times)

        if self.cls_token is not None:
            cls_token = self.cls_token.expand(batch_size, -1, -1)
            x = torch.cat([cls_token, x], dim=1)
            transformer_valid_mask = torch.cat(
                [
                    torch.ones(batch_size, 1, dtype=torch.bool, device=temporal_mask.device),
                    temporal_mask,
                ],
                dim=1,
            )
        else:
            transformer_valid_mask = temporal_mask

        if self.position_embedding is not None:
            x = x + self.position_embedding[:, : x.shape[1], :]

        # PyTorch convention: True = masked/ignored
        src_key_padding_mask = ~transformer_valid_mask

        encoded = self.transformer(x, src_key_padding_mask=src_key_padding_mask)
        encoded = self.output_norm(encoded)

        if self.cls_token is not None:
            frame_features = encoded[:, 1:, :]
            cls_representation = encoded[:, 0, :]
        else:
            frame_features = encoded
            cls_representation = None

        masked_frame_representation = self._masked_mean(frame_features, temporal_mask)

        if cls_representation is not None:
            temporal_representation = (
                0.5 * cls_representation + 0.5 * masked_frame_representation
            )
        else:
            temporal_representation = masked_frame_representation

        temporal_representation = self.output_norm(temporal_representation)
        frame_features = frame_features.masked_fill(~temporal_mask.unsqueeze(-1), 0.0)

        return {
            "frame_features": frame_features,
            "temporal_representation": temporal_representation,
            "attention_valid_mask": temporal_mask,
        }

    def total_parameter_count(self) -> int:
        return sum(p.numel() for p in self.parameters())

    def trainable_parameter_count(self) -> int:
        return sum(p.numel() for p in self.parameters() if p.requires_grad)
