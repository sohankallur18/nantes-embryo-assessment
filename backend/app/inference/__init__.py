"""
Inference package exports.
"""

from .model_loader import model_manager, ModelManager
from .preprocessing import preprocess_embryo_image, denormalize_frame
from .timestamp_reader import read_timestamp_metadata
from .frame_sampler import order_images, sample_images, build_model_inputs
from .zip_processor import inspect_embryo_zip, safe_extract_embryo_zip, sanitize_name
from .gradcam import calculate_gradcam
from .occlusion import calculate_temporal_occlusion, calculate_spatial_occlusion
from .visualization import (
    plot_prediction_probabilities,
    plot_event_presence,
    plot_event_timeline,
    plot_event_probability_lines,
    plot_temporal_importance,
    make_gradcam_figures,
    overlay_cam,
)
from .report_generator import write_json, save_tabular_reports, create_results_archive
from .predictor import run_embryo_analysis, EVENT_NAMES, ICM_CLASSES, TE_CLASSES, STAGES

__all__ = [
    "model_manager",
    "ModelManager",
    "preprocess_embryo_image",
    "denormalize_frame",
    "read_timestamp_metadata",
    "order_images",
    "sample_images",
    "build_model_inputs",
    "inspect_embryo_zip",
    "safe_extract_embryo_zip",
    "sanitize_name",
    "calculate_gradcam",
    "calculate_temporal_occlusion",
    "calculate_spatial_occlusion",
    "plot_prediction_probabilities",
    "plot_event_presence",
    "plot_event_timeline",
    "plot_event_probability_lines",
    "plot_temporal_importance",
    "make_gradcam_figures",
    "overlay_cam",
    "write_json",
    "save_tabular_reports",
    "create_results_archive",
    "run_embryo_analysis",
    "EVENT_NAMES",
    "ICM_CLASSES",
    "TE_CLASSES",
    "STAGES",
]
