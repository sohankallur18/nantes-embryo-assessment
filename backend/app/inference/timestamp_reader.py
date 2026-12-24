"""
Parses optional timestamp metadata CSVs from extracted archives.
"""

import math
from pathlib import Path
import re
from typing import Dict, List, Optional, Tuple
import pandas as pd


def parse_time_value(value: any, column_name: str) -> Optional[float]:
    """Parse time string or numeric value into seconds."""
    if value is None:
        return None
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass

    text = str(value).strip()
    if not text:
        return None

    try:
        num = float(text)
    except ValueError:
        parts = text.split(":")
        if len(parts) == 3:
            try:
                num = float(parts[0]) * 3600.0 + float(parts[1]) * 60.0 + float(parts[2])
            except ValueError:
                return None
        elif len(parts) == 2:
            try:
                num = float(parts[0]) * 60.0 + float(parts[1])
            except ValueError:
                return None
        else:
            return None

    norm_col = re.sub(r"[^a-z0-9]", "", str(column_name).lower())
    if "hour" in norm_col:
        num *= 3600.0
    elif "minute" in norm_col or norm_col.endswith("mins"):
        num *= 60.0

    if not math.isfinite(num):
        return None
    return float(num)


def read_timestamp_metadata(
    extracted_files: List[Path],
    image_paths: List[Path],
) -> Tuple[Dict[str, float], Optional[str]]:
    """
    Read filename -> elapsed seconds mapping from timestamps.csv, metadata.csv, or frame_timestamps.csv.
    """
    metadata_path = next(
        (
            p
            for p in extracted_files
            if p.name.lower() in {"timestamps.csv", "metadata.csv", "frame_timestamps.csv"}
        ),
        None,
    )
    if metadata_path is None:
        return {}, None

    try:
        df = pd.read_csv(metadata_path)
    except Exception:
        return {}, None

    if df.empty:
        return {}, None

    norm_cols = {
        re.sub(r"[^a-z0-9]", "", str(col).lower()): col for col in df.columns
    }

    fn_candidates = [
        "filename",
        "file",
        "image",
        "frame",
        "imagefilename",
        "framefilename",
        "path",
    ]
    time_candidates = [
        "elapsedtimeseconds",
        "elapsedseconds",
        "timeseconds",
        "timestampseconds",
        "elapsedtime",
        "elapsedtimeminutes",
        "elapsedtimehours",
        "timestamp",
        "time",
        "elapsed",
    ]

    fn_col = next((norm_cols[k] for k in fn_candidates if k in norm_cols), None)
    time_col = next((norm_cols[k] for k in time_candidates if k in norm_cols), None)

    if fn_col is None or time_col is None:
        return {}, None

    mapping: Dict[str, float] = {}
    for _, row in df.iterrows():
        fn = str(row[fn_col]).strip().replace("\\", "/")
        if not fn:
            continue
        parsed_t = parse_time_value(row[time_col], time_col)
        if parsed_t is None:
            continue
        mapping[Path(fn).name.lower()] = parsed_t
        mapping[fn.lower()] = parsed_t

    # Check coverage
    found = sum(
        (p.name.lower() in mapping or p.as_posix().lower() in mapping)
        for p in image_paths
    )
    if found != len(image_paths):
        # Incomplete coverage; fallback to filename ordering
        return {}, None

    return mapping, f"{metadata_path.name} (elapsed time in seconds)"
