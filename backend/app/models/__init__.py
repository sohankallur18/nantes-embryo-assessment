"""
Models package initialization.
"""

from .spatial_encoder import NantesSpatialEncoder
from .temporal_encoder import ElapsedTimeEmbedding, NantesTemporalTransformer
from .fusion import (
    MaskedSpatialAttentionPooling,
    GatedSpatialTemporalFusion,
    ClassificationHead,
    TemporalEventHead,
    EventPresenceHead,
    NantesFusionPredictionModel,
)
from .full_model import NantesSpatialTemporalModel, create_nantes_model

__all__ = [
    "NantesSpatialEncoder",
    "ElapsedTimeEmbedding",
    "NantesTemporalTransformer",
    "MaskedSpatialAttentionPooling",
    "GatedSpatialTemporalFusion",
    "ClassificationHead",
    "TemporalEventHead",
    "EventPresenceHead",
    "NantesFusionPredictionModel",
    "NantesSpatialTemporalModel",
    "create_nantes_model",
]
