"""
Sequence-conditioned DINOv3 Grad-CAM on patch-embedding projection.
Matches notebook cell 18 implementation.
"""

from contextlib import contextmanager
from typing import Dict, Tuple
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

from app.models import NantesSpatialTemporalModel


def _resolve_gradcam_target_layer(model: NantesSpatialTemporalModel) -> Tuple[nn.Module, str]:
    """Locate DINOv3 Conv2d patch embedding projection."""
    if not hasattr(model.spatial_encoder.backbone, "patch_embed"):
        raise RuntimeError("DINOv3 backbone does not expose patch_embed.")
    patch_embed = model.spatial_encoder.backbone.patch_embed
    if not hasattr(patch_embed, "proj"):
        raise RuntimeError("DINOv3 patch_embed does not expose proj.")
    target_layer = patch_embed.proj
    if not isinstance(target_layer, nn.Conv2d):
        raise TypeError(f"Expected Conv2d patch proj, got {type(target_layer).__name__}")
    return target_layer, "spatial_encoder.backbone.patch_embed.proj"


class _DINOv3GradCAMCapture:
    """Captures chunked patch-embedding activations as differentiable leaf tensors."""

    def __init__(self, target_layer: nn.Module):
        self.activations = []
        self.handle = target_layer.register_forward_hook(self._forward_hook)

    def _forward_hook(self, module, inputs, output):
        if isinstance(output, (tuple, list)):
            output = next(item for item in output if isinstance(item, torch.Tensor))
        # Turn activation into gradient-bearing leaf
        activation_leaf = output.detach().requires_grad_(True)
        self.activations.append(activation_leaf)
        return activation_leaf

    def close(self):
        self.handle.remove()


@contextmanager
def _temporarily_enable_dinov3_attribution(spatial_encoder):
    """
    Temporarily bypasses frozen-backbone torch.no_grad() branch.
    Model parameters remain frozen; only activations receive gradients.
    """
    orig_state = getattr(spatial_encoder, "freeze_backbone", True)
    try:
        spatial_encoder.freeze_backbone = False
        yield
    finally:
        spatial_encoder.freeze_backbone = orig_state


def _normalize_cam(cam: torch.Tensor) -> torch.Tensor:
    cam = cam.clamp_min(0.0)
    maximum = cam.amax(dim=(-2, -1), keepdim=True)
    return torch.where(maximum > 0, cam / maximum.clamp_min(1e-12), torch.zeros_like(cam))


def _cam_from_activation_chunks(
    activation_chunks,
    gradient_chunks,
    output_size: Tuple[int, int],
) -> torch.Tensor:
    cam_chunks = []
    for act, grad in zip(activation_chunks, gradient_chunks):
        channel_weights = grad.mean(dim=(2, 3), keepdim=True)
        cam = F.relu((channel_weights * act).sum(dim=1, keepdim=True))
        cam = F.interpolate(cam.float(), size=output_size, mode="bilinear", align_corners=False)
        cam = _normalize_cam(cam).squeeze(1)
        cam_chunks.append(cam)
    return torch.cat(cam_chunks, dim=0)


def calculate_gradcam(
    model: NantesSpatialTemporalModel,
    frames: torch.Tensor,
    normalized_times: torch.Tensor,
    temporal_mask: torch.Tensor,
    icm_class: int,
    te_class: int,
) -> Dict:
    """
    Compute sequence-conditioned DINOv3 Grad-CAM for predicted ICM and TE classes.
    Returns:
        icm: [64, 256, 256] numpy array
        te:  [64, 256, 256] numpy array
    """
    target_layer, target_layer_name = _resolve_gradcam_target_layer(model)
    capture = _DINOv3GradCAMCapture(target_layer)
    orig_training = model.training

    model.eval()
    model.spatial_encoder.backbone.eval()

    try:
        model.zero_grad(set_to_none=True)
        with _temporarily_enable_dinov3_attribution(model.spatial_encoder):
            with torch.enable_grad():
                outputs = model(
                    frames=frames.float(),
                    normalized_times=normalized_times.float(),
                    temporal_mask=temporal_mask,
                )
                icm_logits = outputs["icm_logits"]
                te_logits = outputs["te_logits"]

                if not capture.activations:
                    raise RuntimeError("No patch activations captured for Grad-CAM.")

                # Compute ICM gradients
                icm_grads = torch.autograd.grad(
                    outputs=icm_logits[0, int(icm_class)],
                    inputs=tuple(capture.activations),
                    retain_graph=True,
                    create_graph=False,
                    allow_unused=False,
                )
                icm_cam_flat = _cam_from_activation_chunks(
                    capture.activations, icm_grads, frames.shape[-2:]
                )

                # Compute TE gradients
                te_grads = torch.autograd.grad(
                    outputs=te_logits[0, int(te_class)],
                    inputs=tuple(capture.activations),
                    retain_graph=False,
                    create_graph=False,
                    allow_unused=False,
                )
                te_cam_flat = _cam_from_activation_chunks(
                    capture.activations, te_grads, frames.shape[-2:]
                )

        seq_len = frames.shape[1]
        icm_cam = icm_cam_flat.reshape(seq_len, frames.shape[-2], frames.shape[-1])
        te_cam = te_cam_flat.reshape(seq_len, frames.shape[-2], frames.shape[-1])

        valid_pos = temporal_mask[0].detach().bool().cpu().numpy()
        icm_cam_np = icm_cam.detach().cpu().numpy().astype(np.float32)
        te_cam_np = te_cam.detach().cpu().numpy().astype(np.float32)

        icm_cam_np[~valid_pos] = 0.0
        te_cam_np[~valid_pos] = 0.0

        return {
            "icm": icm_cam_np,
            "te": te_cam_np,
            "target_layer": target_layer_name,
            "chunk_count": len(capture.activations),
        }
    finally:
        capture.close()
        model.zero_grad(set_to_none=True)
        model.eval()
        model.spatial_encoder.backbone.eval()
        if orig_training:
            model.train()
