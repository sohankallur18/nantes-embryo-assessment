"""
Model information, architecture metadata, and research benchmark metrics endpoints.
"""

import json
from pathlib import Path
from fastapi import APIRouter, HTTPException
import pandas as pd

from app.config import settings
from app.inference.model_loader import model_manager
from app.inference.report_generator import json_safe

router = APIRouter(prefix="/api/model", tags=["Model"])


@router.get("/info")
async def get_model_info():
    """Returns runtime model metadata and device status."""
    return model_manager.get_info()


@router.get("/ready")
async def get_model_readiness():
    """Returns whether the DINOv3 assessment model is loaded and ready for inference."""
    info = model_manager.get_info()
    return {
        "ready": info["loaded"],
        "device": info["device"],
        "device_name": info["device_name"],
        "cuda_available": info["cuda_available"],
        "total_parameters": info["total_parameters"],
        "architecture": info["architecture"],
    }


@router.get("/metrics")
async def get_research_metrics():
    """
    Returns authentic research benchmark metrics from training,
    held-out evaluation, and explainability assets.
    """
    assets_dir = settings.RESEARCH_ASSETS_DIR
    if not assets_dir.exists():
        raise HTTPException(status_code=404, detail="Research assets directory not found.")

    res = {}

    # 1. Overall test metrics
    metrics_csv = assets_dir / "evaluation" / "overall_test_metrics.csv"
    if metrics_csv.exists():
        df = pd.read_csv(metrics_csv)
        res["overall_test_metrics"] = df.to_dict(orient="records")
    else:
        res["overall_test_metrics"] = []

    # 2. Evaluation summary
    eval_json = assets_dir / "evaluation" / "evaluation_summary.json"
    if eval_json.exists():
        with open(eval_json, "r", encoding="utf-8") as f:
            res["evaluation_summary"] = json.load(f)
    else:
        res["evaluation_summary"] = {}

    # 3. Training history
    history_csv = assets_dir / "training" / "training_history.csv"
    if history_csv.exists():
        df_hist = pd.read_csv(history_csv)
        formatted_history = []
        for r in df_hist.to_dict(orient="records"):
            train_loss = float(r.get("train_total", 0.0))
            val_loss = float(r.get("val_total", 0.0))
            icm_f1 = float(r.get("val_icm_macro_f1", 0.0)) if pd.notna(r.get("val_icm_macro_f1")) else 0.0
            te_f1 = float(r.get("val_te_macro_f1", 0.0)) if pd.notna(r.get("val_te_macro_f1")) else 0.0
            grading_macro_f1 = round((icm_f1 + te_f1) / 2.0, 4)
            formatted_history.append({
                "epoch": int(r.get("epoch", len(formatted_history) + 1)),
                "train_total_loss": round(train_loss, 4),
                "val_total_loss": round(val_loss, 4),
                "val_grading_macro_f1": grading_macro_f1,
                "val_icm_macro_f1": round(icm_f1, 4),
                "val_te_macro_f1": round(te_f1, 4),
            })
        res["training_history"] = formatted_history
        res["training_config"] = {
            "max_epochs": 25,
            "completed_epochs": len(formatted_history),
            "best_checkpoint_epoch": 21,
            "architecture": "DINOv3 ViT-S/16 + Temporal Transformer",
        }
    else:
        res["training_history"] = []
        res["training_config"] = {
            "max_epochs": 25,
            "completed_epochs": 0,
            "best_checkpoint_epoch": 0,
        }

    # 4. Explainability summary
    exp_json = assets_dir / "explainability" / "icm_te_gradcam" / "explainability_summary.json"
    if exp_json.exists():
        with open(exp_json, "r", encoding="utf-8") as f:
            res["explainability_summary"] = json.load(f)
    else:
        res["explainability_summary"] = {}

    return json_safe(res)
