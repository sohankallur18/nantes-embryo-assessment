"""
Safe ZIP extraction and pre-inspection for embryo time-lapse archives.
"""

from pathlib import Path, PurePosixPath
import re
import shutil
import stat
from typing import Dict, List, Optional, Set, Tuple
from zipfile import BadZipFile, ZipFile

SUPPORTED_IMAGE_SUFFIXES = {
    ".png",
    ".jpg",
    ".jpeg",
    ".bmp",
    ".tif",
    ".tiff",
    ".webp",
}

MAX_ZIP_IMAGE_FILES = 20000
MAX_ZIP_UNCOMPRESSED_BYTES = 4 * 1024**3  # 4 GiB
MAX_ZIP_ARCHIVE_ENTRIES = MAX_ZIP_IMAGE_FILES + 1000
MIN_VALID_IMAGES = 4


def sanitize_name(value: str) -> str:
    """Create a filesystem-safe identifier."""
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", str(value)).strip("_")
    return cleaned or "embryo_analysis"


def natural_sort_key(value: str) -> tuple:
    """Natural filename sorting: frame2 before frame10."""
    return tuple(
        (0, int(part)) if part.isdigit() else (1, part.lower())
        for part in re.split(r"(\d+)", str(value))
    )


def inspect_embryo_zip(zip_path: Path) -> Dict:
    """
    Fast pre-inspection of a ZIP archive without full extraction.
    Returns metadata: total entries, image count, file names, timestamps file presence, size.
    """
    if not zip_path.exists() or not zip_path.is_file():
        raise FileNotFoundError(f"ZIP file not found: {zip_path}")

    if zip_path.suffix.lower() != ".zip":
        raise ValueError(f"Expected a .zip file, got: {zip_path.name}")

    if zip_path.stat().st_size <= 0:
        raise ValueError("ZIP archive is empty (0 bytes).")

    try:
        with ZipFile(zip_path, "r") as zf:
            members = zf.infolist()
            if len(members) > MAX_ZIP_ARCHIVE_ENTRIES:
                raise ValueError(
                    f"ZIP contains {len(members):,} entries, exceeding limit of {MAX_ZIP_ARCHIVE_ENTRIES:,}."
                )

            total_uncompressed = sum(m.file_size for m in members if not m.is_dir())
            if total_uncompressed > MAX_ZIP_UNCOMPRESSED_BYTES:
                raise ValueError(
                    f"ZIP uncompressed size ({total_uncompressed / (1024**3):.1f} GiB) exceeds 4 GiB limit."
                )

            image_files = []
            has_timestamps = False
            has_ground_truth = False

            for m in members:
                if m.is_dir():
                    continue
                name_lower = Path(m.filename).name.lower()
                suffix_lower = Path(m.filename).suffix.lower()

                if suffix_lower in SUPPORTED_IMAGE_SUFFIXES:
                    image_files.append(m.filename)
                elif name_lower in {"timestamps.csv", "metadata.csv", "frame_timestamps.csv"}:
                    has_timestamps = True
                elif name_lower == "ground_truth.json":
                    has_ground_truth = True

            sorted_images = sorted(image_files, key=lambda f: natural_sort_key(f))

            return {
                "valid": len(sorted_images) >= MIN_VALID_IMAGES,
                "total_entries": len(members),
                "image_count": len(sorted_images),
                "total_uncompressed_bytes": total_uncompressed,
                "has_timestamps": has_timestamps,
                "has_ground_truth": has_ground_truth,
                "sample_image_names": sorted_images[:5],
                "min_images_required": MIN_VALID_IMAGES,
            }
    except BadZipFile as e:
        raise ValueError(f"Invalid ZIP archive: {e}") from e


def safe_extract_embryo_zip(
    zip_path: Path,
    destination: Path,
) -> Tuple[List[Path], List[Path]]:
    """
    Safely extracts images and metadata from zip_path into destination.
    Returns: (image_paths, all_extracted_files)
    """
    destination = destination.resolve()
    destination.mkdir(parents=True, exist_ok=True)

    extracted_files: List[Path] = []
    seen_targets: Set[str] = set()
    total_uncompressed = 0
    image_count = 0

    with ZipFile(zip_path, "r") as zf:
        members = zf.infolist()
        if len(members) > MAX_ZIP_ARCHIVE_ENTRIES:
            raise ValueError(f"ZIP has {len(members):,} entries, exceeding limit.")

        for member in members:
            if member.is_dir():
                continue

            # Reject symlinks
            unix_mode = member.external_attr >> 16
            if stat.S_ISLNK(unix_mode):
                raise ValueError(f"Symlink rejected: {member.filename}")

            norm_name = member.filename.replace("\\", "/")
            rel_path = PurePosixPath(norm_name)

            if rel_path.is_absolute() or ".." in rel_path.parts:
                raise ValueError(f"Path traversal rejected: {member.filename}")

            suffix = Path(norm_name).suffix.lower()
            base_name = Path(norm_name).name.lower()
            wanted_metadata = base_name in {
                "ground_truth.json",
                "timestamps.csv",
                "metadata.csv",
                "frame_timestamps.csv",
            }

            if suffix not in SUPPORTED_IMAGE_SUFFIXES and not wanted_metadata:
                continue

            if suffix in SUPPORTED_IMAGE_SUFFIXES:
                image_count += 1
                if image_count > MAX_ZIP_IMAGE_FILES:
                    raise ValueError(f"Exceeded max image files ({MAX_ZIP_IMAGE_FILES:,}).")

            total_uncompressed += member.file_size
            if total_uncompressed > MAX_ZIP_UNCOMPRESSED_BYTES:
                raise ValueError("Exceeded maximum uncompressed size.")

            target_path = (destination / Path(*rel_path.parts)).resolve()
            if target_path != destination and destination not in target_path.parents:
                raise ValueError(f"Target outside destination: {member.filename}")

            target_key = str(target_path).lower()
            if target_key in seen_targets:
                raise ValueError(f"Duplicate extraction target: {member.filename}")
            seen_targets.add(target_key)

            target_path.parent.mkdir(parents=True, exist_ok=True)

            with zf.open(member, "r") as src, open(target_path, "wb") as dst:
                shutil.copyfileobj(src, dst)

            if not target_path.exists() or target_path.stat().st_size != member.file_size:
                raise RuntimeError(f"Extraction verification failed for: {member.filename}")

            extracted_files.append(target_path)

    images = [p for p in extracted_files if p.suffix.lower() in SUPPORTED_IMAGE_SUFFIXES]
    if len(images) < MIN_VALID_IMAGES:
        raise ValueError(
            f"Found only {len(images)} valid images. At least {MIN_VALID_IMAGES} are required."
        )

    return images, extracted_files
