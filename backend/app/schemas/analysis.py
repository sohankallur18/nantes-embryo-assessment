"""
Pydantic schemas for analysis requests, inspections, and responses.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class InspectionResponse(BaseModel):
    valid: bool
    total_entries: int
    image_count: int
    total_uncompressed_bytes: int
    has_timestamps: bool
    has_ground_truth: bool
    sample_image_names: List[str]
    min_images_required: int
    filename: str


class AnalysisCreateResponse(BaseModel):
    analysis_id: str
    status: str
    filename: str
    created_at: str
    message: str


class AnalysisProgressResponse(BaseModel):
    analysis_id: str
    status: str
    current_stage: int
    stage_name: str
    progress_pct: int
    stages: Optional[List[Dict[str, Any]]] = None
    logs: List[str]
    error: Optional[str] = None
    created_at: str
    updated_at: str


class AnalysisListItem(BaseModel):
    analysis_id: str
    filename: str
    status: str
    progress_pct: int
    created_at: str
    completed_at: Optional[str] = None
    icm_prediction: Optional[str] = None
    te_prediction: Optional[str] = None
    mean_confidence: Optional[float] = None
    error: Optional[str] = None


class AnalysisListResponse(BaseModel):
    items: List[AnalysisListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class AnalysisDetailResponse(BaseModel):
    analysis_id: str
    filename: str
    status: str
    current_stage: int
    stage_name: str
    progress_pct: int
    stages: Optional[List[Dict[str, Any]]] = None
    logs: List[str]
    error: Optional[str] = None
    created_at: str
    completed_at: Optional[str] = None
    results: Optional[Dict[str, Any]] = None
