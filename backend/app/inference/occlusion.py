"""
Temporal frame occlusion and spatial grid occlusion for model attribution.
Matches notebook cell 18.
"""

from typing import Dict, List
import numpy as np
import torch

from app.models import NantesSpatialTemporalModel


def _fixed_class_morphology_scores(
    outputs: Dict[str, torch.Tensor],
    icm_class: int,
    te_class: int,
) -> torch.Tensor:
    icm_probs = torch.softmax(outputs["icm_logits"].float(), dim=1)[:, int(icm_class)]
    te_probs = torch.softmax(outputs["te_logits"].float(), dim=1)[:, int(te_class)]
    return 0.5 * (icm_probs + te_probs)


@torch.no_grad()
def _infer_scores(
    model: NantesSpatialTemporalModel,
    frames: torch.Tensor,
    times: torch.Tensor,
    mask: torch.Tensor,
    icm_class: int,
    te_class: int,
) -> np.ndarray:
    outputs = model(frames=frames, normalized_times=times, temporal_mask=mask)
    return (
        _fixed_class_morphology_scores(outputs, icm_class, te_class)
        .detach()
        .float()
        .cpu()
        .numpy()
    )


def _build_temporal_replacement(frames: torch.Tensor, frame_index: int) -> torch.Tensor:
    seq_len = frames.shape[1]
    if frame_index == 0:
        return frames[:, 1].clone()
    if frame_index == seq_len - 1:
        return frames[:, seq_len - 2].clone()
    return 0.5 * (frames[:, frame_index - 1] + frames[:, frame_index + 1])


def calculate_temporal_occlusion(
    model: NantesSpatialTemporalModel,
    frames: torch.Tensor,
    times: torch.Tensor,
    mask: torch.Tensor,
    icm_class: int,
    te_class: int,
    max_frames: int = 32,
    batch_size: int = 2,
) -> Dict:
    """
    Calculates importance score of frames by measuring confidence drop
    when replaced with neighbor average.
    """
    valid_indices = torch.where(mask[0].bool())[0].tolist()
    baseline = float(_infer_scores(model, frames, times, mask, icm_class, te_class)[0])

    if len(valid_indices) > max_frames:
        pick = np.linspace(0, len(valid_indices) - 1, max_frames).round().astype(int)
        test_indices = sorted({valid_indices[i] for i in pick})
    else:
        test_indices = valid_indices

    importance = np.full(frames.shape[1], np.nan, dtype=np.float32)
    occluded_scores = np.full(frames.shape[1], np.nan, dtype=np.float32)

    for start in range(0, len(test_indices), batch_size):
        batch_idx = test_indices[start : start + batch_size]
        B = len(batch_idx)

        seqs = frames.repeat(B, 1, 1, 1, 1)
        r_times = times.repeat(B, 1)
        r_mask = mask.repeat(B, 1)

        for b_pos, f_idx in enumerate(batch_idx):
            replacement = _build_temporal_replacement(frames, f_idx)
            seqs[b_pos, f_idx] = replacement[0]

        scores = _infer_scores(model, seqs, r_times, r_mask, icm_class, te_class)
        for i, f_idx in enumerate(batch_idx):
            occluded_scores[f_idx] = float(scores[i])
            importance[f_idx] = baseline - float(scores[i])

    return {
        "baseline_score": baseline,
        "tested_frame_indices": test_indices,
        "occluded_scores": occluded_scores,
        "importance": importance,
    }


def calculate_spatial_occlusion(
    model: NantesSpatialTemporalModel,
    frames: torch.Tensor,
    times: torch.Tensor,
    mask: torch.Tensor,
    frame_index: int,
    icm_class: int,
    te_class: int,
    grid_size: int = 4,
    batch_size: int = 2,
) -> Dict:
    """
    Calculates spatial patch importance on a single key frame via 4x4 occlusion grid.
    """
    height, width = frames.shape[-2:]
    patch_h = max(1, height // grid_size)
    patch_w = max(1, width // grid_size)

    baseline = float(_infer_scores(model, frames, times, mask, icm_class, te_class)[0])

    positions = []
    for r in range(grid_size):
        for c in range(grid_size):
            y0 = r * patch_h
            y1 = height if r == grid_size - 1 else min(height, (r + 1) * patch_h)
            x0 = c * patch_w
            x1 = width if c == grid_size - 1 else min(width, (c + 1) * patch_w)
            positions.append((y0, y1, x0, x1))

    drops: List[float] = []
    for start in range(0, len(positions), batch_size):
        cur_pos = positions[start : start + batch_size]
        B = len(cur_pos)

        seqs = frames.repeat(B, 1, 1, 1, 1)
        r_times = times.repeat(B, 1)
        r_mask = mask.repeat(B, 1)

        for b_pos, (y0, y1, x0, x1) in enumerate(cur_pos):
            seqs[b_pos, frame_index, :, y0:y1, x0:x1] = 0.0  # Zero = ImageNet mean

        scores = _infer_scores(model, seqs, r_times, r_mask, icm_class, te_class)
        drops.extend([baseline - float(s) for s in scores])

    heatmap = np.zeros((height, width), dtype=np.float32)
    for val, (y0, y1, x0, x1) in zip(drops, positions):
        heatmap[y0:y1, x0:x1] = max(0.0, float(val))

    maximum = float(heatmap.max())
    if maximum > 0:
        heatmap /= maximum

    return {
        "raw_map": heatmap,
        "baseline_score": baseline,
        "grid_size": grid_size,
    }
