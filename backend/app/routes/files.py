"""
File serving and download endpoints for generated analysis results and figures.
"""

from pathlib import Path
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.config import settings
from app.database.repositories.analysis_repository import analysis_repo

router = APIRouter(prefix="/api/files", tags=["Files"])


@router.get("/{analysis_id}/download")
@router.get("/{analysis_id}/results_zip")
async def download_results_zip(analysis_id: str):
    """Download portable results ZIP archive containing all figures, CSVs, and JSON summaries."""
    analysis = await analysis_repo.get_by_id(analysis_id)
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found.")

    zip_file = settings.RESULTS_DIR / analysis_id / f"{analysis_id}_results.zip"
    if not zip_file.exists():
        candidates = list((settings.RESULTS_DIR / analysis_id).glob("*_results.zip"))
        if not candidates:
            candidates = list((settings.UPLOAD_DIR / analysis_id).glob("*_results.zip"))
        if candidates:
            zip_file = candidates[0]
        else:
            raise HTTPException(status_code=404, detail="Results archive not found or analysis incomplete.")

    if not zip_file.exists() or zip_file.stat().st_size == 0:
        raise HTTPException(status_code=404, detail="Results archive is empty or incomplete.")

    headers = {
        "Content-Disposition": f'attachment; filename="{analysis_id}_results.zip"',
        "Content-Length": str(zip_file.stat().st_size),
    }

    return FileResponse(
        path=zip_file,
        filename=f"{analysis_id}_results.zip",
        media_type="application/zip",
        headers=headers,
    )


@router.get("/{analysis_id}/{filename:path}")
async def get_analysis_file(analysis_id: str, filename: str):
    """Serve individual generated visualization images or reports."""
    file_path = (settings.RESULTS_DIR / analysis_id / filename).resolve()
    base_dir = (settings.RESULTS_DIR / analysis_id).resolve()

    # Prevent directory traversal
    if file_path != base_dir and base_dir not in file_path.parents:
        raise HTTPException(status_code=403, detail="Forbidden file path.")

    if not file_path.exists() or not file_path.is_file():
        # Also check inside figures/ directory
        alt_path = (settings.RESULTS_DIR / analysis_id / "figures" / filename).resolve()
        if alt_path.exists() and alt_path.is_file():
            file_path = alt_path
        else:
            raise HTTPException(status_code=404, detail="File not found.")

    content_type = "image/png" if file_path.suffix.lower() == ".png" else "application/octet-stream"
    if file_path.suffix.lower() == ".json":
        content_type = "application/json"
    elif file_path.suffix.lower() == ".csv":
        content_type = "text/csv"

    return FileResponse(path=file_path, media_type=content_type)
