"""
Routes package initialization.
"""

from .health import router as health_router
from .model import router as model_router
from .analyses import router as analyses_router
from .dashboard import router as dashboard_router
from .files import router as files_router

__all__ = [
    "health_router",
    "model_router",
    "analyses_router",
    "dashboard_router",
    "files_router",
]
