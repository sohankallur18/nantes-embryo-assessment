"""
Dashboard metrics and statistics aggregation endpoint.
"""

from fastapi import APIRouter
from app.database.repositories.analysis_repository import analysis_repo
from app.schemas.dashboard import DashboardMetricsResponse

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/metrics", response_model=DashboardMetricsResponse)
async def get_dashboard_metrics():
    """Returns real-time aggregated metrics for the overview dashboard."""
    return await analysis_repo.get_metrics()
