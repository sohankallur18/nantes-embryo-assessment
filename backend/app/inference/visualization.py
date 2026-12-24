"""
Headless visualization generator for predictions, timelines, and Grad-CAM overlays.
Matches notebook cell 18 using the matplotlib Agg backend.
"""

from pathlib import Path
from typing import Dict, List, Optional
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

GRADCAM_OVERLAY_ALPHA = 0.45
EVENT_DECISION_THRESHOLD = 0.5
ICM_LABELS = ["A", "B", "C"]
TE_LABELS = ["A", "B", "C"]


def save_fig(fig: plt.Figure, path: Path, dpi: int = 180) -> Path:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.tight_layout()
    fig.savefig(path, dpi=dpi, bbox_inches="tight")
    plt.close(fig)
    return path


def plot_prediction_probabilities(
    icm_probs: np.ndarray,
    te_probs: np.ndarray,
    path: Path,
) -> Path:
    """Plot ICM and TE classification probabilities."""
    x = np.arange(3)
    fig, axes = plt.subplots(1, 2, figsize=(10, 4.2))

    axes[0].bar(x, icm_probs, color="#20D6C5", edgecolor="#0e625a")
    axes[0].set_xticks(x, labels=ICM_LABELS)
    axes[0].set_ylim(0, 1.0)
    axes[0].set_title("Inner Cell Mass (ICM)")
    axes[0].set_ylabel("Probability")
    axes[0].grid(axis="y", linestyle="--", alpha=0.3)

    axes[1].bar(x, te_probs, color="#46BCEB", edgecolor="#135b7a")
    axes[1].set_xticks(x, labels=TE_LABELS)
    axes[1].set_ylim(0, 1.0)
    axes[1].set_title("Trophectoderm (TE)")
    axes[1].set_ylabel("Probability")
    axes[1].grid(axis="y", linestyle="--", alpha=0.3)

    fig.suptitle("Morphology Grade Probabilities", fontsize=13, fontweight="bold")
    return save_fig(fig, path)


def plot_event_presence(
    event_names: List[str],
    probabilities: np.ndarray,
    path: Path,
) -> Path:
    """Horizontal bar plot of embryo-level event presence probabilities."""
    order = np.argsort(probabilities)
    fig, ax = plt.subplots(figsize=(9, 5.5))

    y_pos = np.arange(len(event_names))
    colors = ["#20D6C5" if p >= EVENT_DECISION_THRESHOLD else "#64748B" for p in probabilities[order]]
    ax.barh(y_pos, probabilities[order], color=colors, edgecolor="#1e293b")
    ax.axvline(
        EVENT_DECISION_THRESHOLD,
        color="#EF4444",
        linestyle="--",
        linewidth=1.2,
        label=f"Decision threshold ({EVENT_DECISION_THRESHOLD})",
    )
    ax.set_yticks(y_pos, labels=np.asarray(event_names)[order])
    ax.set_xlim(0, 1.0)
    ax.set_xlabel("Predicted Probability")
    ax.set_title("Embryo-Level Developmental-Event Presence", fontweight="bold")
    ax.legend(loc="lower right")
    ax.grid(axis="x", linestyle="--", alpha=0.3)

    return save_fig(fig, path)


def plot_event_timeline(
    event_names: List[str],
    frame_probs: np.ndarray,
    valid_mask: np.ndarray,
    raw_times: np.ndarray,
    time_label: str,
    path: Path,
) -> Path:
    """Heatmap of 16 developmental events across the 64-frame sequence."""
    valid_indices = np.where(valid_mask)[0]
    if len(valid_indices) == 0:
        valid_indices = np.arange(len(raw_times))

    matrix = frame_probs[valid_indices].T
    x_values = raw_times[valid_indices]

    fig, ax = plt.subplots(figsize=(max(10, len(valid_indices) * 0.16), 6.5))
    im = ax.imshow(
        matrix,
        aspect="auto",
        origin="lower",
        cmap="viridis",
        vmin=0.0,
        vmax=1.0,
        extent=[0, max(len(valid_indices) - 1, 1), -0.5, len(event_names) - 0.5],
    )
    ax.set_yticks(np.arange(len(event_names)), labels=event_names)

    if len(valid_indices) > 1:
        tick_pos = np.linspace(0, len(valid_indices) - 1, min(8, len(valid_indices))).round().astype(int)
        ax.set_xticks(tick_pos, labels=[f"{x_values[i]:.2g}" for i in tick_pos])
    else:
        ax.set_xticks([0], labels=[f"{x_values[0]:.2g}"])

    ax.set_xlabel(time_label)
    ax.set_ylabel("Developmental Event")
    ax.set_title("Frame-Level Developmental Event Heatmap", fontweight="bold")
    fig.colorbar(im, ax=ax, label="Probability", fraction=0.025, pad=0.02)

    return save_fig(fig, path)


def plot_event_probability_lines(
    event_names: List[str],
    frame_probs: np.ndarray,
    valid_mask: np.ndarray,
    raw_times: np.ndarray,
    time_label: str,
    path: Path,
) -> Path:
    """Line trajectories of highest-probability events across time."""
    valid_indices = np.where(valid_mask)[0]
    if len(valid_indices) == 0:
        valid_indices = np.arange(len(raw_times))

    top_events = np.argsort(frame_probs[valid_indices].max(axis=0))[::-1][:6]
    fig, ax = plt.subplots(figsize=(10, 4.5))

    for idx in top_events:
        ax.plot(
            raw_times[valid_indices],
            frame_probs[valid_indices, idx],
            linewidth=1.8,
            label=event_names[idx],
        )

    ax.axhline(EVENT_DECISION_THRESHOLD, linestyle="--", color="#94A3B8", linewidth=1, label="Threshold")
    ax.set_ylim(0, 1.0)
    ax.set_xlabel(time_label)
    ax.set_ylabel("Predicted Probability")
    ax.set_title("Key Developmental Event Trajectories", fontweight="bold")
    ax.legend(ncol=3, fontsize=9)
    ax.grid(alpha=0.3)

    return save_fig(fig, path)


def plot_temporal_importance(
    temporal_result: Dict,
    raw_times: np.ndarray,
    valid_mask: np.ndarray,
    time_label: str,
    path: Path,
) -> Path:
    """Confidence decrease from frame-level occlusion."""
    importance = temporal_result["importance"]
    valid_idx = np.where(valid_mask & np.isfinite(importance))[0]

    fig, ax = plt.subplots(figsize=(10, 4.2))
    if len(valid_idx):
        vals = importance[valid_idx]
        pos_max = max(float(np.max(np.maximum(vals, 0.0))), 1e-12)
        ax.plot(raw_times[valid_idx], vals / pos_max, marker="o", markersize=4, color="#8B7CF6", linewidth=1.5)

    ax.axhline(0.0, color="#64748B", linestyle="--", linewidth=1)
    ax.set_xlabel(time_label)
    ax.set_ylabel("Normalized Confidence Drop")
    ax.set_title("Temporal Occlusion Importance Across Sequence", fontweight="bold")
    ax.grid(alpha=0.3)

    return save_fig(fig, path)


def overlay_cam(original: np.ndarray, cam: np.ndarray, alpha: float = GRADCAM_OVERLAY_ALPHA) -> np.ndarray:
    """Overlay normalized Grad-CAM heatmap on RGB frame."""
    heatmap = plt.get_cmap("jet")(np.clip(cam, 0.0, 1.0))[..., :3]
    return np.clip((1.0 - alpha) * original + alpha * heatmap, 0.0, 1.0)


def make_gradcam_figures(
    display_frames: np.ndarray,
    gradcam_result: Dict,
    selected_indices: List[int],
    output_dir: Path,
    predicted_icm: str,
    predicted_te: str,
) -> List[str]:
    """Generate 3-panel comparison figures (Original | ICM Grad-CAM | TE Grad-CAM)."""
    saved_paths = []
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    for f_idx in selected_indices:
        orig = display_frames[f_idx]
        icm_ov = overlay_cam(orig, gradcam_result["icm"][f_idx])
        te_ov = overlay_cam(orig, gradcam_result["te"][f_idx])

        fig, axes = plt.subplots(1, 3, figsize=(12, 4.2))
        axes[0].imshow(orig)
        axes[0].set_title(f"Original Frame #{f_idx}")
        axes[1].imshow(icm_ov)
        axes[1].set_title(f"DINOv3 Grad-CAM: ICM {predicted_icm}")
        axes[2].imshow(te_ov)
        axes[2].set_title(f"DINOv3 Grad-CAM: TE {predicted_te}")

        for ax in axes:
            ax.axis("off")

        fig.suptitle(f"Embryo Frame {f_idx} Spatial Attention & Attribution", fontweight="bold")
        out_file = output_dir / f"gradcam_frame_{f_idx:03d}.png"
        save_fig(fig, out_file)
        saved_paths.append(str(out_file))

    return saved_paths
