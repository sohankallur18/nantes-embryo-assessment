"""
Singleton model manager for loading, thread-safe access, and caching of trained weights.
"""

import asyncio
from pathlib import Path
from threading import Lock
from typing import Optional
import torch

from app.models import NantesSpatialTemporalModel, create_nantes_model
from app.config import settings


class ModelManager:
    _instance: Optional["ModelManager"] = None
    _lock = Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super().__new__(cls)
                cls._instance._initialized = False
            return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self._model: Optional[NantesSpatialTemporalModel] = None
        self._device: torch.device = torch.device(
            "cuda" if torch.cuda.is_available() else "cpu"
        )
        self._weights_path: Optional[Path] = None
        self._total_params: int = 0
        self._trainable_params: int = 0
        self._async_lock = asyncio.Lock()
        self._initialized = True

    @property
    def device(self) -> torch.device:
        return self._device

    @property
    def model(self) -> NantesSpatialTemporalModel:
        if self._model is None:
            raise RuntimeError("Model has not been loaded. Call load_model() first.")
        return self._model

    @property
    def async_lock(self) -> asyncio.Lock:
        return self._async_lock

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    def is_model_loaded(self) -> bool:
        return self._model is not None

    def get_info(self) -> dict:
        return {
            "loaded": self._model is not None,
            "device": str(self._device),
            "cuda_available": torch.cuda.is_available(),
            "device_name": (
                torch.cuda.get_device_name(0) if torch.cuda.is_available() else "CPU"
            ),
            "weights_path": str(self._weights_path) if self._weights_path else None,
            "total_parameters": self._total_params,
            "trainable_parameters": self._trainable_params,
            "architecture": "DINOv3 ViT-S/16 + Temporal Transformer + Gated Fusion",
            "backbone": "hf-hub:timm/vit_small_patch16_dinov3.lvd1689m",
        }

    def load_model(self, checkpoint_path: Optional[Path] = None) -> NantesSpatialTemporalModel:
        with self._lock:
            if self._model is not None:
                return self._model

            if checkpoint_path is None:
                checkpoint_path = settings.WEIGHTS_PATH

            checkpoint_path = Path(checkpoint_path).resolve()
            if not checkpoint_path.exists():
                raise FileNotFoundError(f"Checkpoint not found: {checkpoint_path}")

            print(f"Loading Nantes DINOv3 model on {self._device}...")
            model = create_nantes_model(pretrained_backbone=False)

            try:
                ckpt = torch.load(checkpoint_path, map_location="cpu", weights_only=False)
            except TypeError:
                ckpt = torch.load(checkpoint_path, map_location="cpu")

            state_dict = ckpt["model_state_dict"] if "model_state_dict" in ckpt else ckpt
            model.load_state_dict(state_dict, strict=True)

            model = model.to(self._device)
            model.eval()
            model.spatial_encoder.backbone.eval()

            self._model = model
            self._weights_path = checkpoint_path
            self._total_params = model.total_parameter_count()
            self._trainable_params = model.trainable_parameter_count()

            print(
                f"✓ Nantes model loaded successfully ({self._total_params:,} parameters) on {self._device}"
            )
            return self._model

    def warmup(self):
        """Warm up CUDA kernels and PyTorch caching allocator with a single dummy pass."""
        if self._model is None:
            return
        try:
            print(f"Warming up DINOv3 model on {self._device}...")
            dummy_frames = torch.zeros((1, 64, 3, 256, 256), dtype=torch.float32, device=self._device)
            dummy_times = torch.linspace(0, 1, 64, device=self._device).unsqueeze(0)
            dummy_mask = torch.ones((1, 64), dtype=torch.bool, device=self._device)
            with torch.no_grad():
                if self._device.type == "cuda":
                    with torch.amp.autocast("cuda"):
                        self._model(dummy_frames, dummy_times, dummy_mask)
                else:
                    self._model(dummy_frames, dummy_times, dummy_mask)
            print(f"✓ Model warmup complete on {self._device}.")
        except Exception as e:
            print(f"Model warmup notice: {e}")


model_manager = ModelManager()
