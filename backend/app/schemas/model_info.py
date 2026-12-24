"""
Pydantic schemas for model information and research performance.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class ModelInfoResponse(BaseModel):
    loaded: bool
    device: str
    cuda_available: bool
    device_name: str
    weights_path: Optional[str]
    total_parameters: int
    trainable_parameters: int
    architecture: str
    backbone: str


class ResearchMetricsResponse(BaseModel):
    overall_test_metrics: List[Dict[str, Any]]
    evaluation_summary: Dict[str, Any]
    training_history: List[Dict[str, Any]]
    explainability_summary: Dict[str, Any]
