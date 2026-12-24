"""
FastAPI application lifespan handler managing startup and shutdown tasks.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI

from app.config import settings
from app.database.mongo import connect_to_mongo, close_mongo_connection
from app.inference.model_loader import model_manager
from app.services.job_service import job_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("=" * 60)
    print(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    print("=" * 60)

    try:
        await connect_to_mongo()
    except Exception as e:
        print(f"⚠ Warning: Could not connect to MongoDB at startup: {e}")
        print("Backend will continue, but database features will return degraded status.")

    if settings.WEIGHTS_PATH.exists():
        try:
            model_manager.load_model(settings.WEIGHTS_PATH)
            model_manager.warmup()
        except Exception as e:
            print(f"⚠ Warning: Could not load model at startup: {e}")
    else:
        print(f"⚠ Warning: Weights file not found at {settings.WEIGHTS_PATH}")

    job_service.start()

    yield

    # Shutdown
    print("Shutting down application...")
    await job_service.stop()
    await close_mongo_connection()
    print("✓ Shutdown complete.")
