"""
Pydantic schemas for dashboard metrics.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class GradeDistributionItem(BaseModel):
    grade: str
    count: int
    avg_confidence: float


class DashboardMetricsResponse(BaseModel):
    total_analyses: int
    completed_analyses: int
    failed_analyses: int
    processing_analyses: int
    grade_distribution: List[Dict[str, Any]]
    recent_analyses: List[Dict[str, Any]]
