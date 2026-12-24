export interface AnalysisInspection {
  valid: boolean;
  total_entries: number;
  image_count: number;
  total_uncompressed_bytes: number;
  has_timestamps: boolean;
  has_ground_truth: boolean;
  sample_image_names: string[];
  min_images_required: number;
  filename: string;
}

export interface PredictionProbabilities {
  [grade: string]: number;
  A: number;
  B: number;
  C: number;
}

export interface MorphologyOutput {
  predicted_class: "A" | "B" | "C";
  confidence: number;
  probabilities: PredictionProbabilities;
}

export interface EventOutput {
  probability: number;
  predicted_present: boolean;
}

export interface AnalysisResults {
  analysis_id: string;
  filename: string;
  timestamp: string;
  duration_seconds: number;
  total_duration_seconds?: number;
  device_used?: string;
  inference?: {
    execution_device: string;
    device: string;
    gpu_name: string;
    cuda_used: boolean;
  };
  source_image_count: number;
  valid_frames: number;
  time_source: string;
  metadata_source?: string;
  model_architecture: string;
  figures?: Record<string, string>;
  predictions: {
    icm: MorphologyOutput;
    te: MorphologyOutput;
    mean_confidence: number;
    developmental_events: Record<string, EventOutput>;
    embryo_events?: Record<string, any>;
  };
  ground_truth_comparison?: {
    icm?: { ground_truth: string; prediction: string; match: boolean };
    te?: { ground_truth: string; prediction: string; match: boolean };
  };
  explainability: {
    gradcam_target_layer: string;
    selected_frames: number[];
    highest_attention_frame: number;
    temporal_occlusion_tested: number;
    artifacts: {
      npz_heatmaps: string;
      morphology_chart: string;
      event_presence_chart: string;
      timeline_heatmap: string;
      event_trajectories: string;
      temporal_importance: string;
      gradcam_figures: string[];
    };
  };
  result_archive_path: string;
  result_archive_size_bytes: number;
}

export interface StageTelemetry {
  id: number;
  name: string;
  target_pct?: number;
  status: "pending" | "in_progress" | "completed" | "skipped" | "failed";
  started_at?: string | null;
  completed_at?: string | null;
  duration_seconds?: number | null;
  details?: string | null;
}

export interface AnalysisRecord {
  analysis_id: string;
  filename: string;
  custom_name?: string;
  status: "queued" | "processing" | "completed" | "failed";
  current_stage: number;
  stage_name: string;
  progress_pct: number;
  logs: string[];
  error?: string;
  created_at: string;
  completed_at?: string;
  results?: AnalysisResults;
  stages?: StageTelemetry[];
}

export interface AnalysisListItem {
  analysis_id: string;
  filename: string;
  status: "queued" | "processing" | "completed" | "failed";
  progress_pct: number;
  created_at: string;
  completed_at?: string;
  icm_prediction?: "A" | "B" | "C";
  te_prediction?: "A" | "B" | "C";
  mean_confidence?: number;
  error?: string;
}

export interface AnalysisListResponse {
  items: AnalysisListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardMetrics {
  total_analyses: number;
  completed_analyses: number;
  failed_analyses: number;
  processing_analyses: number;
  grade_distribution: Array<{
    _id: { icm: string; te: string };
    count: number;
    avg_confidence: number;
  }>;
  recent_analyses: AnalysisRecord[];
}

export interface SystemHealth {
  status: "healthy" | "degraded";
  timestamp: string;
  app_name: string;
  version: string;
  environment: string;
  database: {
    status: string;
    database_name: string;
  };
  model: {
    loaded: boolean;
    device: string;
    device_name: string;
    total_parameters: number;
  };
  compute?: {
    device: string;
    gpu_name: string;
    cuda_available: boolean;
    model_on_gpu?: boolean;
    mixed_precision_enabled: boolean;
  };
}

export interface ModelInfo {
  loaded: boolean;
  device: string;
  cuda_available: boolean;
  device_name: string;
  weights_path?: string;
  total_parameters: number;
  trainable_parameters: number;
  architecture: string;
  backbone: string;
}

export interface ResearchMetrics {
  overall_test_metrics: Array<Record<string, any>>;
  evaluation_summary: Record<string, any>;
  training_history: Array<Record<string, any>>;
  explainability_summary: Record<string, any>;
}
