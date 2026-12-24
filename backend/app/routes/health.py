"""
Health check and system diagnostics endpoint.
"""

from datetime import datetime, timezone
from fastapi import APIRouter
import torch

from app.config import settings
from app.inference.model_loader import model_manager
from app.database.mongo import get_db

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
async def health_check():
    db_status = "connected"
    try:
        db = get_db()
        await db.command("ping")
    except Exception as e:
        db_status = f"disconnected: {e}"

    model_info = model_manager.get_info()

    return {
        "status": "healthy" if db_status == "connected" and model_info["loaded"] else "degraded",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "app_name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENV,
        "model_loaded": model_info["loaded"],
        "database": {
            "status": db_status,
            "database_name": settings.MONGO_DB_NAME,
        },
        "model": {
            "loaded": model_info["loaded"],
            "device": model_info["device"],
            "device_name": model_info["device_name"],
            "total_parameters": model_info["total_parameters"],
        },
        "compute": {
            "selected_device": model_info["device"],
            "device": model_info["device"],
            "gpu_name": model_info["device_name"],
            "cuda_available": model_info["cuda_available"],
            "model_on_gpu": "cuda" in str(model_info["device"]),
            "mixed_precision_enabled": settings.ENABLE_MIXED_PRECISION and model_info["cuda_available"],
        },
    }
