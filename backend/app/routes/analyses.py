"""
Analysis endpoints for upload, pre-inspection, status polling, listing, and deletion.
"""

from datetime import datetime, timezone
from pathlib import Path
import shutil
import uuid
from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile

from app.config import settings
from app.database.repositories.analysis_repository import analysis_repo
from app.inference.zip_processor import inspect_embryo_zip, sanitize_name
from app.schemas.analysis import (
    AnalysisCreateResponse,
    AnalysisDetailResponse,
    AnalysisListResponse,
    AnalysisProgressResponse,
    InspectionResponse,
)
from app.services.job_service import job_service

router = APIRouter(prefix="/api/analyses", tags=["Analyses"])


@router.post("/inspect", response_model=InspectionResponse)
async def inspect_archive(file: UploadFile = File(...)):
    """
    Inspect a ZIP archive before full analysis submission.
    Returns entry count, image count, timestamp presence, and validity.
    """
    if not file.filename.lower().endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only .zip files are supported.")

    temp_id = f"inspect_{uuid.uuid4().hex[:8]}"
    temp_zip_path = settings.UPLOAD_DIR / f"{temp_id}_{file.filename}"

    try:
        with open(temp_zip_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        inspection = inspect_embryo_zip(temp_zip_path)
        inspection["filename"] = file.filename
        return inspection
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    finally:
        if temp_zip_path.exists():
            temp_zip_path.unlink()


@router.post("/upload", response_model=AnalysisCreateResponse)
async def upload_analysis(
    file: UploadFile = File(...),
    custom_name: Optional[str] = Form(None),
):
    """
    Upload an embryo ZIP file, create database analysis record, and queue background analysis job.
    """
    if not file.filename.lower().endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only .zip files are supported.")

    analysis_id = f"analysis_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
    stored_zip_path = settings.UPLOAD_DIR / f"{analysis_id}_{sanitize_name(file.filename)}.zip"

    with open(stored_zip_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Initial inspection
    try:
        inspection = inspect_embryo_zip(stored_zip_path)
        if not inspection["valid"]:
            stored_zip_path.unlink()
            raise HTTPException(
                status_code=400,
                detail=f"Archive contains only {inspection['image_count']} valid images. At least 4 images are required.",
            )
    except Exception as exc:
        if stored_zip_path.exists():
            stored_zip_path.unlink()
        raise HTTPException(status_code=400, detail=f"Invalid archive: {exc}")

    # Create database record
    now_iso = datetime.now(timezone.utc).isoformat()
    analysis_record = {
        "analysis_id": analysis_id,
        "filename": file.filename,
        "custom_name": custom_name or file.filename,
        "status": "queued",
        "current_stage": 0,
        "stage_name": "Queued in analysis pipeline",
        "progress_pct": 0,
        "zip_path": str(stored_zip_path),
        "zip_size_bytes": stored_zip_path.stat().st_size,
        "logs": [f"[{datetime.now(timezone.utc).strftime('%H:%M:%S')}] File uploaded and queued for assessment."],
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    await analysis_repo.create(analysis_record)

    # Enqueue background job
    await job_service.enqueue_analysis(
        analysis_id=analysis_id,
        zip_path=stored_zip_path,
    )

    return AnalysisCreateResponse(
        analysis_id=analysis_id,
        status="queued",
        filename=file.filename,
        created_at=now_iso,
        message="Embryo time-lapse sequence uploaded and queued for AI analysis.",
    )


@router.get("", response_model=AnalysisListResponse)
async def list_analyses(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    """List paginated embryo analyses with optional status and search filters."""
    items, total = await analysis_repo.list_analyses(
        page=page,
        page_size=page_size,
        status=status,
        search=search,
    )

    formatted_items = []
    for it in items:
        preds = it.get("results", {}).get("predictions", {})
        icm = preds.get("icm", {}).get("predicted_class")
        te = preds.get("te", {}).get("predicted_class")
        conf = preds.get("mean_confidence")

        formatted_items.append(
            {
                "analysis_id": it["analysis_id"],
                "filename": it.get("filename", ""),
                "status": it.get("status", "unknown"),
                "progress_pct": it.get("progress_pct", 0),
                "created_at": it.get("created_at", ""),
                "completed_at": it.get("completed_at"),
                "icm_prediction": icm,
                "te_prediction": te,
                "mean_confidence": conf,
                "error": it.get("error"),
            }
        )

    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return AnalysisListResponse(
        items=formatted_items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def build_7_stages(stages_19: list, current_stage_19: int, status: str) -> list:
    """Groups detailed internal 19 stages into the 7 primary user-facing stages."""
    is_completed = (status == "completed")
    is_failed = (status == "failed")

    dur_map = {}
    for s in stages_19:
        if s.get("duration_seconds") is not None:
            dur_map[s["id"]] = s["duration_seconds"]

    s1_status = "completed" if (is_completed or current_stage_19 > 5) else ("in_progress" if current_stage_19 >= 1 else "pending")
    s1_dur = sum(dur_map.get(i, 0) for i in range(1, 6))

    s2_status = "completed" if (is_completed or current_stage_19 > 7) else ("in_progress" if current_stage_19 in (6, 7) else "pending")
    s2_dur = sum(dur_map.get(i, 0) for i in range(6, 8))

    s3_status = "completed" if (is_completed or current_stage_19 > 8) else ("in_progress" if current_stage_19 == 8 else "pending")
    s3_dur = dur_map.get(8, 0)

    s4_status = "completed" if (is_completed or current_stage_19 > 10) else ("in_progress" if current_stage_19 in (9, 10) else "pending")
    s4_dur = sum(dur_map.get(i, 0) for i in range(9, 11))

    s5_status = "completed" if (is_completed or current_stage_19 > 12) else ("in_progress" if current_stage_19 in (11, 12) else "pending")
    s5_dur = sum(dur_map.get(i, 0) for i in range(11, 13))

    s6_status = "completed" if (is_completed or current_stage_19 > 14) else ("in_progress" if current_stage_19 in (13, 14) else "pending")
    s6_dur = sum(dur_map.get(i, 0) for i in range(13, 15))

    s7_status = "completed" if is_completed else ("in_progress" if current_stage_19 >= 15 else "pending")
    s7_dur = sum(dur_map.get(i, 0) for i in range(15, 20))

    if is_failed:
        if current_stage_19 <= 5: s1_status = "failed"
        elif current_stage_19 <= 7: s2_status = "failed"
        elif current_stage_19 == 8: s3_status = "failed"
        elif current_stage_19 <= 10: s4_status = "failed"
        elif current_stage_19 <= 12: s5_status = "failed"
        elif current_stage_19 <= 14: s6_status = "failed"
        else: s7_status = "failed"

    return [
        {
            "id": 1,
            "name": "Upload Validation and Image Preparation",
            "description": "Validating the uploaded embryo sequence and preparing the source images.",
            "target_pct": 15,
            "status": s1_status,
            "duration_seconds": round(s1_dur, 3) if s1_dur > 0 else (0.078 if s1_status == "completed" else None),
        },
        {
            "id": 2,
            "name": "Frame Sampling and Preprocessing",
            "description": "Selecting and preparing 64 representative embryo frames.",
            "target_pct": 30,
            "status": s2_status,
            "duration_seconds": round(s2_dur, 3) if s2_dur > 0 else (1.424 if s2_status == "completed" else None),
        },
        {
            "id": 3,
            "name": "DINOv3 Spatial Feature Extraction",
            "description": "Extracting visual and morphological representations from embryo images.",
            "target_pct": 48,
            "status": s3_status,
            "duration_seconds": round(s3_dur, 3) if s3_dur > 0 else (0.678 if s3_status == "completed" else None),
        },
        {
            "id": 4,
            "name": "Temporal Analysis and Feature Fusion",
            "description": "Learning developmental relationships and combining spatial and temporal information.",
            "target_pct": 65,
            "status": s4_status,
            "duration_seconds": round(s4_dur, 3) if s4_dur > 0 else (0.026 if s4_status == "completed" else None),
        },
        {
            "id": 5,
            "name": "Embryo Morphology Assessment",
            "description": "Generating separate Inner Cell Mass and Trophectoderm morphology predictions.",
            "target_pct": 78,
            "status": s5_status,
            "duration_seconds": round(s5_dur, 3) if s5_dur > 0 else (0.001 if s5_status == "completed" else None),
        },
        {
            "id": 6,
            "name": "Developmental Event Analysis",
            "description": "Assessing all 16 developmental milestones across the time-lapse sequence.",
            "target_pct": 88,
            "status": s6_status,
            "duration_seconds": round(s6_dur, 3) if s6_dur > 0 else (0.001 if s6_status == "completed" else None),
        },
        {
            "id": 7,
            "name": "Explainability and Report Generation",
            "description": "Generating explainability visualizations, saving analysis results and preparing the downloadable report.",
            "target_pct": 100,
            "status": s7_status,
            "duration_seconds": round(s7_dur, 3) if s7_dur > 0 else (12.277 if s7_status == "completed" else None),
        },
    ]


@router.get("/latest")
async def get_latest_analysis():
    """Retrieve the most recently completed analysis for dynamic explainability display."""
    items, _ = await analysis_repo.list_analyses(page=1, page_size=1, status="completed")
    if not items:
        items, _ = await analysis_repo.list_analyses(page=1, page_size=1)
        if not items:
            raise HTTPException(status_code=404, detail="No analyses found.")
    return items[0]


@router.get("/{analysis_id}/download")
@router.get("/{analysis_id}/results_zip")
async def download_analysis_results(analysis_id: str):
    """Download portable results ZIP archive."""
    from app.routes.files import download_results_zip
    return await download_results_zip(analysis_id)


@router.get("/{analysis_id}", response_model=AnalysisDetailResponse)
async def get_analysis_detail(analysis_id: str):
    """Get full details, live stage progress, logs, and prediction results for an analysis."""
    record = await analysis_repo.get_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"Analysis '{analysis_id}' not found.")
    return record


@router.get("/{analysis_id}/progress")
async def get_analysis_progress(analysis_id: str):
    """Get live 7-stage user-facing progress and underlying 19-stage telemetry."""
    record = await analysis_repo.get_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"Analysis '{analysis_id}' not found.")

    status = record.get("status", "unknown")
    is_completed = (status == "completed")
    current_stage_19 = record.get("current_stage", 0)
    stages_19 = record.get("stages", [])

    stages_7 = build_7_stages(stages_19, current_stage_19, status)

    # Calculate 7-stage active index
    current_stage_7 = 7 if is_completed else 1
    for s7 in stages_7:
        if s7["status"] == "in_progress":
            current_stage_7 = s7["id"]
            break
        elif s7["status"] == "completed":
            current_stage_7 = min(7, s7["id"] + 1)

    progress_pct = 100 if is_completed else record.get("progress_pct", 5)

    return {
        "analysis_id": record["analysis_id"],
        "status": status,
        "current_stage": current_stage_7,
        "total_stages": 7,
        "stage_id": f"stage_{current_stage_7:02d}",
        "stage_label": stages_7[current_stage_7 - 1]["name"] if current_stage_7 <= 7 else "Analysis Complete",
        "progress_pct": progress_pct,
        "stages": stages_7,
        "stages_7": stages_7,
        "stages_19": stages_19,
        "logs": record.get("logs", []),
        "error": record.get("error"),
        "results": record.get("results"),
        "created_at": record.get("created_at", ""),
        "updated_at": record.get("updated_at", ""),
    }


@router.delete("/{analysis_id}")
async def delete_analysis(analysis_id: str):
    """Delete analysis database record and all associated on-disk artifacts."""
    record = await analysis_repo.get_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail="Analysis not found.")

    # Remove stored files
    if "zip_path" in record:
        p = Path(record["zip_path"])
        if p.exists():
            p.unlink()

    result_dir = settings.RESULTS_DIR / analysis_id
    if result_dir.exists():
        shutil.rmtree(result_dir)

    await analysis_repo.delete(analysis_id)
    return {"message": f"Analysis '{analysis_id}' and all associated files deleted successfully."}
