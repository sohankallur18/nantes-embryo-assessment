"""
Deterministic preprocessing and denormalization matching training evaluation pipeline.
"""

from pathlib import Path
from typing import Tuple
import numpy as np
from PIL import Image, ImageFile
import torch

ImageFile.LOAD_TRUNCATED_IMAGES = True

IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

INFERENCE_IMAGE_SIZE = 256
INFERENCE_RESIZE_INTERPOLATION = Image.Resampling.BICUBIC


def preprocess_embryo_image(
    image_path: Path,
    image_size: int = INFERENCE_IMAGE_SIZE,
) -> torch.Tensor:
    """
    Preprocess single embryo frame:
    1. Open and convert to grayscale ('L')
    2. Resize to (image_size, image_size) with BILINEAR
    3. Convert to 3-channel RGB ('RGB')
    4. Normalize [0, 1] then apply ImageNet mean and std
    Returns: Tensor [3, image_size, image_size]
    """
    image_path = Path(image_path)
    if not image_path.exists():
        raise FileNotFoundError(f"Image not found: {image_path}")

    with Image.open(image_path) as img:
        img.load()
        img_gray = img.convert("L")
        img_resized = img_gray.resize(
            (image_size, image_size),
            resample=INFERENCE_RESIZE_INTERPOLATION,
        )
        img_rgb = img_resized.convert("RGB")
        arr = np.asarray(img_rgb, dtype=np.float32) / 255.0

    arr = (arr - IMAGENET_MEAN.reshape(1, 1, 3)) / IMAGENET_STD.reshape(1, 1, 3)

    if not np.isfinite(arr).all():
        raise RuntimeError(f"Non-finite values during preprocessing of {image_path.name}")

    tensor = torch.from_numpy(arr).permute(2, 0, 1).contiguous()
    return tensor


def denormalize_frame(frame_tensor: torch.Tensor) -> np.ndarray:
    """
    Denormalize [3, H, W] tensor back to RGB [H, W, 3] in [0, 1] for visualization.
    """
    arr = frame_tensor.detach().float().cpu().permute(1, 2, 0).numpy()
    arr = arr * IMAGENET_STD.reshape(1, 1, 3) + IMAGENET_MEAN.reshape(1, 1, 3)
    return np.clip(arr, 0.0, 1.0)
