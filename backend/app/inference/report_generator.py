"""
Generates JSON summaries, CSV reports, and downloadable result ZIP archives.
"""

import json
from pathlib import Path
from typing import Any, Dict, List
from zipfile import ZIP_DEFLATED, ZipFile
import numpy as np
import pandas as pd
import torch


def json_safe(value: Any) -> Any:
    """Recursively convert NumPy, PyTorch, and Path objects to JSON-serializable structures."""
    if isinstance(value, Path):
        return str(value)
    if torch.is_tensor(value):
        t = value.detach().cpu()
        return json_safe(t.item() if t.numel() == 1 else t.tolist())
    if isinstance(value, np.ndarray):
        return json_safe(value.tolist())
    if isinstance(value, np.generic):
        return json_safe(value.item())
    if isinstance(value, dict):
        return {str(k): json_safe(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [json_safe(v) for v in value]
    if isinstance(value, float):
        return None if not np.isfinite(value) else float(value)
    if isinstance(value, (str, int, bool)) or value is None:
        return value
    return str(value)


def write_json(path: Path, data: Any) -> Path:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(json_safe(data), indent=2, ensure_ascii=False, allow_nan=False),
        encoding="utf-8",
    )
    return path


def save_tabular_reports(
    output_dir: Path,
    frame_rows: List[Dict],
    presence_probs: np.ndarray,
    event_names: List[str],
) -> Dict[str, Path]:
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    # Frame predictions CSV
    frame_df = pd.DataFrame(frame_rows)
    frame_csv = output_dir / "frame_predictions.csv"
    frame_df.to_csv(frame_csv, index=False)

    # Embryo-level event presence CSV
    presence_rows = [
        {
            "event": name,
            "probability": float(presence_probs[i]),
            "predicted_present": bool(presence_probs[i] >= 0.5),
        }
        for i, name in enumerate(event_names)
    ]
    presence_df = pd.DataFrame(presence_rows)
    presence_csv = output_dir / "event_presence.csv"
    presence_df.to_csv(presence_csv, index=False)

    return {
        "frame_predictions_csv": frame_csv,
        "event_presence_csv": presence_csv,
    }


def create_results_archive(
    output_dir: Path,
    archive_name: str = "analysis_results.zip",
    exclude_dir_name: str = "extracted_images",
) -> Path:
    """
    Creates a portable ZIP archive of all analysis results (JSON, CSV, PNG, NPZ)
    excluding raw extracted images.
    """
    output_dir = Path(output_dir).resolve()
    archive_path = output_dir / archive_name
    if archive_path.exists():
        archive_path.unlink()

    exclude_dir = (output_dir / exclude_dir_name).resolve()

    with ZipFile(archive_path, "w", compression=ZIP_DEFLATED, compresslevel=6) as zf:
        for p in sorted(output_dir.rglob("*")):
            if not p.is_file():
                continue
            resolved = p.resolve()
            if resolved == archive_path:
                continue
            if resolved == exclude_dir or exclude_dir in resolved.parents:
                continue
            zf.write(p, arcname=p.relative_to(output_dir).as_posix())

    return archive_path
