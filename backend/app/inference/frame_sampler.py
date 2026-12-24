"""
Time-aware 64-frame sampling matching notebook cell 8 and cell 18.
"""

import math
from pathlib import Path
from typing import Dict, List, Tuple
import numpy as np
import torch

from .preprocessing import preprocess_embryo_image
from .zip_processor import natural_sort_key


def order_images(
    image_paths: List[Path],
    timestamp_mapping: Dict[str, float],
) -> Tuple[List[Path], np.ndarray, str]:
    """
    Sort images chronologically by metadata timestamp or natural filename sorting.
    """
    if timestamp_mapping:
        def get_t(p: Path) -> float:
            val = timestamp_mapping.get(p.name.lower(), timestamp_mapping.get(p.as_posix().lower()))
            if val is None:
                raise ValueError(f"No timestamp for {p.name}")
            return float(val)

        sorted_paths = sorted(image_paths, key=lambda p: (get_t(p), natural_sort_key(p.as_posix())))
        timestamps = np.array([get_t(p) for p in sorted_paths], dtype=np.float64)

        # Enforce strict monotonicity for ties
        for i in range(1, len(timestamps)):
            if timestamps[i] <= timestamps[i - 1]:
                timestamps[i] = timestamps[i - 1] + 1e-6

        return sorted_paths, timestamps, "metadata timestamps (seconds)"

    sorted_paths = sorted(image_paths, key=lambda p: natural_sort_key(p.as_posix()))
    timestamps = np.arange(len(sorted_paths), dtype=np.float64)
    return sorted_paths, timestamps, "natural filename order (relative frame positions)"


def sample_images(
    image_paths: List[Path],
    source_times: np.ndarray,
    target_frames: int = 64,
) -> Dict:
    """
    Sample exactly 64 frames.
    - If source_count < 64: repeat final frame, valid_mask False for repeated frames.
    - If source_count >= 64: uniform sampling across elapsed time, nearest neighbor lookup.
    """
    source_count = len(image_paths)
    if source_count < 4:
        raise ValueError(f"At least 4 frames are required, found {source_count}.")

    source_times = np.asarray(source_times, dtype=np.float64)

    if source_count < target_frames:
        indices = np.concatenate([
            np.arange(source_count, dtype=np.int64),
            np.full(target_frames - source_count, source_count - 1, dtype=np.int64),
        ])
        valid_mask = np.zeros(target_frames, dtype=bool)
        valid_mask[:source_count] = True
    else:
        start_t = float(source_times[0])
        end_t = float(source_times[-1])

        if math.isclose(start_t, end_t, abs_tol=1e-12):
            positions = np.linspace(0, source_count - 1, target_frames)
            indices = np.rint(positions).astype(np.int64)
        else:
            target_times = np.linspace(start_t, end_t, target_frames)
            indices_list = []
            for target_t in target_times:
                right = int(np.searchsorted(source_times, target_t, side="left"))
                if right <= 0:
                    chosen = 0
                elif right >= source_count:
                    chosen = source_count - 1
                else:
                    left = right - 1
                    if abs(source_times[left] - target_t) <= abs(source_times[right] - target_t):
                        chosen = left
                    else:
                        chosen = right
                indices_list.append(chosen)
            indices = np.array(indices_list, dtype=np.int64)

        valid_mask = np.ones(target_frames, dtype=bool)

    sampled_times = source_times[indices].astype(np.float64)
    valid_times = sampled_times[valid_mask]
    first_t = float(valid_times.min())
    last_t = float(valid_times.max())

    if len(valid_times) > 1 and not math.isclose(first_t, last_t, abs_tol=1e-12):
        normalized_times = (sampled_times - first_t) / (last_t - first_t)
    else:
        normalized_times = np.zeros(target_frames, dtype=np.float64)

    normalized_times = np.clip(normalized_times, 0.0, 1.0).astype(np.float32)

    # Padding replicates final valid time
    if valid_mask.any():
        last_valid_idx = np.where(valid_mask)[0][-1]
        sampled_times[~valid_mask] = sampled_times[last_valid_idx]
        normalized_times[~valid_mask] = normalized_times[last_valid_idx]

    return {
        "source_count": int(source_count),
        "source_indices": indices,
        "image_paths": [image_paths[int(i)] for i in indices],
        "raw_times": sampled_times,
        "normalized_times": normalized_times,
        "valid_mask": valid_mask,
    }


def build_model_inputs(sampled_data: Dict) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
    """
    Stack preprocessed frames and create model tensors:
    - frames:           [1, 64, 3, 256, 256]
    - normalized_times: [1, 64]
    - temporal_mask:    [1, 64]
    """
    processed = [
        preprocess_embryo_image(p) for p in sampled_data["image_paths"]
    ]
    frame_tensor = torch.stack(processed, dim=0).unsqueeze(0)  # [1, 64, 3, 256, 256]

    normalized_times = torch.tensor(
        sampled_data["normalized_times"], dtype=torch.float32
    ).unsqueeze(0)

    temporal_mask = torch.tensor(
        sampled_data["valid_mask"], dtype=torch.bool
    ).unsqueeze(0)

    return frame_tensor, normalized_times, temporal_mask
