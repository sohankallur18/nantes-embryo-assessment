"""
Application configuration using Pydantic Settings.
"""

from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # App Information
    APP_NAME: str = "Embryo Vision"
    APP_VERSION: str = "1.0.0"
    ENV: str = "development"
    DEBUG: bool = True
    PORT: int = 5520
    HOST: str = "127.0.0.1"

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5220",
        "http://127.0.0.1:5220",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # Database (configured via backend/.env or environment variables)
    MONGO_URI: str = "mongodb://localhost:27017"
    MONGO_DB_NAME: str = "nantes_embryo_ai"

    # Paths
    BASE_DIR: Path = Path(__file__).resolve().parent.parent
    PROJECT_ROOT: Path = BASE_DIR.parent
    WEIGHTS_PATH: Path = BASE_DIR / "weights" / "dinov3_v1" / "nantes_final_model.pt"
    DATA_DIR: Path = BASE_DIR / "data"
    UPLOAD_DIR: Path = BASE_DIR / "data" / "uploads"
    RESULTS_DIR: Path = BASE_DIR / "data" / "results"
    RESEARCH_ASSETS_DIR: Path = PROJECT_ROOT / "research_assets"

    # Compute & GPU
    MODEL_DEVICE: str = "auto"  # "auto", "cuda", "cpu"
    GPU_REQUIRED: bool = False
    ENABLE_MIXED_PRECISION: bool = True
    ENABLE_FRAME_CHUNKING: bool = True
    FRAME_CHUNK_SIZE: int = 16
    PREFER_CUDA: bool = True

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()

# Ensure directories exist
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
settings.RESULTS_DIR.mkdir(parents=True, exist_ok=True)
