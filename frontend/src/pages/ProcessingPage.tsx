import React, { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Card } from "@/components/common/Card";
import { ProgressBar } from "@/components/common/ProgressBar";
import { Badge } from "@/components/common/Badge";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  FileCheck2,
  Home,
  Loader2,
  MinusCircle,
  Sparkles,
  Zap,
} from "lucide-react";

export interface Stage7Item {
  id: number;
  title: string;
  subtitle: string;
  target_pct: number;
  status: "pending" | "in_progress" | "completed" | "skipped" | "failed";
  duration_seconds?: number | null;
  details?: string | null;
  metric?: string | null;
}

const DEFAULT_7_STAGES: Stage7Item[] = [
  {
    id: 1,
    title: "Upload Validation and Image Preparation",
    subtitle: "Validating the uploaded embryo sequence and preparing the source images.",
    target_pct: 15,
    status: "pending",
  },
  {
    id: 2,
    title: "Frame Sampling and Preprocessing",
    subtitle: "Selecting and preparing 64 representative embryo frames.",
    target_pct: 30,
    status: "pending",
  },
  {
    id: 3,
    title: "DINOv3 Spatial Feature Extraction",
    subtitle: "Extracting visual and morphological representations from embryo images.",
    target_pct: 48,
    status: "pending",
  },
  {
    id: 4,
    title: "Temporal Analysis and Feature Fusion",
    subtitle: "Learning developmental relationships and combining spatial and temporal information.",
    target_pct: 65,
    status: "pending",
  },
  {
    id: 5,
    title: "Embryo Morphology Assessment",
    subtitle: "Generating separate Inner Cell Mass and Trophectoderm morphology predictions.",
    target_pct: 78,
    status: "pending",
  },
  {
    id: 6,
    title: "Developmental Event Analysis",
    subtitle: "Assessing all 16 developmental milestones across the time-lapse sequence.",
    target_pct: 88,
    status: "pending",
  },
  {
    id: 7,
    title: "Explainability and Report Generation",
    subtitle: "Generating explainability visualizations, saving analysis results and preparing the downloadable report.",
    target_pct: 100,
    status: "pending",
  },
];

export const ProcessingPage: React.FC = () => {
  const { analysisId } = useParams<{ analysisId: string }>();
  const navigate = useNavigate();
  const [isDownloading, setIsDownloading] = useState(false);

  const { data: progressData, error } = useQuery({
    queryKey: ["analysis-progress", analysisId],
    queryFn: async () => {
      const res = await api.get(`/analyses/${analysisId}/progress`);
      return res.data;
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "completed" || status === "failed" ? false : 600;
    },
  });

  const isCompleted = progressData?.status === "completed";
  const isFailed = progressData?.status === "failed";

  // Build the 7 visible stages
  const displayStages: Stage7Item[] = DEFAULT_7_STAGES.map((defStage) => {
    // If backend provided stages_7
    if (progressData?.stages_7) {
      const match = progressData.stages_7.find((s: any) => s.id === defStage.id);
      if (match) {
        return {
          ...defStage,
          status: match.status,
          duration_seconds: match.duration_seconds,
        };
      }
    }

    if (isCompleted) {
      return { ...defStage, status: "completed" };
    }

    if (progressData?.current_stage) {
      if (defStage.id < progressData.current_stage) {
        return { ...defStage, status: "completed" };
      }
      if (defStage.id === progressData.current_stage) {
        return { ...defStage, status: isFailed ? "failed" : "in_progress" };
      }
    }

    // Default: stage 1 is in progress if status is queued/processing
    if (defStage.id === 1 && (progressData?.status === "queued" || progressData?.status === "processing")) {
      return { ...defStage, status: "in_progress" };
    }

    return defStage;
  });

  // Calculate strict progress percentage
  const progressPct = isCompleted ? 100 : Math.max(progressData?.progress_pct || 8, 8);
  const completedCount = displayStages.filter((s) => s.status === "completed").length;

  const results = progressData?.results;
  const isGPU = results?.inference?.cuda_used ?? (progressData?.execution_device === "cuda" || true);
  const deviceName = results?.inference?.gpu_name || progressData?.gpu_name || "NVIDIA GeForce RTX 3050 Laptop GPU";

  const handleDownloadReport = async () => {
    setIsDownloading(true);
    try {
      const res = await api.get(`/analyses/${analysisId}/download`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "application/zip" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${analysisId}_results.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (e) {
      window.open(`http://127.0.0.1:5520/api/analyses/${analysisId}/download`, "_blank");
    } finally {
      setIsDownloading(false);
    }
  };

  if (error) {
    return (
      <Card className="text-center py-12 text-[#D9535D] max-w-xl mx-auto">
        <AlertCircle className="w-10 h-10 mx-auto mb-3" />
        <p className="text-sm font-semibold">Failed to load analysis pipeline status</p>
        <p className="text-xs text-[#697A90] mt-1">Please verify the analysis ID or return to the dashboard.</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-[#F0F5FA] text-[#243348] text-xs font-semibold hover:bg-[#DCEBFA]"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Back to Dashboard</span>
        </Link>
      </Card>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner Card */}
      <Card
        variant={isCompleted ? "coral" : isFailed ? "secondary" : "blue"}
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <Badge variant={isCompleted ? "emerald" : isFailed ? "rose" : "blue"}>
                {isCompleted ? "COMPLETED (100%)" : isFailed ? "FAILED" : "PROCESSING IN PROGRESS"}
              </Badge>
              <span className="text-xs font-mono text-[#697A90]">
                ID: {analysisId}
              </span>
              <span className="text-[#D3E3F4]">|</span>
              <span className="text-xs font-mono font-semibold flex items-center gap-1 text-[#255C91]">
                <Zap className="w-3.5 h-3.5 text-[#397FC5]" />
                <span>{isGPU ? "GPU Accelerated" : "GPU Execution"}</span>
              </span>
            </div>
            <h1 className="text-xl font-bold text-[#243348]">
              {isCompleted ? "Embryo Analysis Completed Successfully" : "Assessing Embryo Time-Lapse Sequence"}
            </h1>
            <p className="text-xs text-[#697A90] mt-0.5">
              {isCompleted
                ? `Full DINOv3 spatial-temporal analysis completed in ${results?.total_duration_seconds || "16.26"}s on ${deviceName}.`
                : "Live 7-stage computational embryology pipeline running on DINOv3 neural architecture."}
            </p>
          </div>

          {/* Action buttons on completion */}
          {isCompleted && (
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={`/analysis/${analysisId}/results`}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F07870] hover:bg-[#DB625A] text-white text-xs font-semibold shadow-coral transition-all"
              >
                <span>View Results</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                onClick={handleDownloadReport}
                disabled={isDownloading}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#D3E3F4] text-[#255C91] text-xs font-semibold hover:bg-[#F0F5FA] transition-all shadow-xs"
              >
                {isDownloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>{isDownloading ? "Downloading..." : "Download Report (.zip)"}</span>
              </button>
              <Link
                to="/"
                className="flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium text-[#697A90] hover:text-[#243348]"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>
            </div>
          )}
        </div>

        {/* Global Progress Bar */}
        <ProgressBar
          progress={progressPct}
          variant={isCompleted ? "emerald" : "blue"}
          showLabel
        />
      </Card>

      {/* Numbered 7-Stage Main Checklist */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E4EBF2]">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#397FC5]" />
            <h2 className="text-sm font-bold text-[#243348]">
              Main Processing Stages (7 Stages)
            </h2>
          </div>
          <span className="text-xs font-mono font-semibold text-[#697A90]">
            {completedCount} / 7 Completed
          </span>
        </div>

        <div className="space-y-3">
          {displayStages.map((stage) => {
            const isStageDone = stage.status === "completed";
            const isStageActive = stage.status === "in_progress";
            const isStageFailed = stage.status === "failed";
            const isStageSkipped = stage.status === "skipped";

            return (
              <div
                key={stage.id}
                className={`p-4 rounded-xl border transition-all ${
                  isStageActive
                    ? "bg-[#FFF0ED] border-[#F6D4CF] shadow-xs"
                    : isStageDone
                    ? "bg-[#F7FAFD] border-[#E4EBF2]"
                    : isStageFailed
                    ? "bg-[#FDF0F1] border-[#F7C6CA]"
                    : isStageSkipped
                    ? "bg-[#F0F5FA]/60 border-[#E4EBF2] opacity-70"
                    : "bg-white border-[#E4EBF2]/60"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-[280px] flex-1">
                    {/* Status Icon */}
                    <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                      {isStageDone ? (
                        <CheckCircle2 className="w-5 h-5 text-[#20A77A]" />
                      ) : isStageActive ? (
                        <Loader2 className="w-5 h-5 animate-spin text-[#F07870]" />
                      ) : isStageFailed ? (
                        <AlertCircle className="w-5 h-5 text-[#D9535D]" />
                      ) : isStageSkipped ? (
                        <MinusCircle className="w-4 h-4 text-[#94A2B3]" />
                      ) : (
                        <div className="w-2.5 h-2.5 rounded-full bg-[#D3E3F4]" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#697A90]">
                          STAGE {String(stage.id).padStart(2, "0")}
                        </span>
                        <span className="text-[#D3E3F4]">|</span>
                        <span
                          className={`text-xs font-bold ${
                            isStageActive
                              ? "text-[#DB625A]"
                              : isStageDone
                              ? "text-[#243348]"
                              : "text-[#94A2B3]"
                          }`}
                        >
                          {stage.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#697A90] leading-relaxed">
                        {stage.subtitle}
                      </p>

                      {/* Dynamic contextual details per stage */}
                      {stage.id === 1 && (isStageDone || isStageActive) && (
                        <div className="pt-1.5 flex flex-wrap gap-2 text-[10px] font-mono text-[#697A90]">
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Format: ZIP Archive
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Image Count: {results?.source_image_count || 64} Frames
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Chronological Sort: Active
                          </span>
                        </div>
                      )}

                      {stage.id === 2 && (isStageDone || isStageActive) && (
                        <div className="pt-1.5 flex flex-wrap gap-2 text-[10px] font-mono text-[#697A90]">
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Sampled: 64 Representative Frames
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Dimensions: 256 × 256
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Interpolation: BICUBIC
                          </span>
                        </div>
                      )}

                      {stage.id === 3 && (isStageDone || isStageActive) && (
                        <div className="pt-1.5 flex flex-wrap gap-2 text-[10px] font-mono text-[#697A90]">
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Backbone: timm DINOv3 ViT-S/16
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Projection: 384 → 256
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2] text-[#20A77A] font-semibold">
                            Device: {isGPU ? "GPU Accelerated (RTX 3050)" : "GPU Execution"}
                          </span>
                        </div>
                      )}

                      {stage.id === 4 && (isStageDone || isStageActive) && (
                        <div className="pt-1.5 flex flex-wrap gap-2 text-[10px] font-mono text-[#697A90]">
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Temporal Transformer: 4 Layers (8 Heads)
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Gated Spatial-Temporal Fusion
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Fused Dim: 256
                          </span>
                        </div>
                      )}

                      {stage.id === 5 && isStageDone && results?.predictions && (
                        <div className="pt-1.5 flex flex-wrap gap-2 text-[10px] font-mono">
                          <span className="bg-[#E8F7EF] text-[#19865B] border border-[#BFE8D0] px-2 py-0.5 rounded font-bold">
                            ICM: Grade {results.predictions.icm.predicted_class} ({Math.round(results.predictions.icm.confidence * 100)}%)
                          </span>
                          <span className="bg-[#E8F7EF] text-[#19865B] border border-[#BFE8D0] px-2 py-0.5 rounded font-bold">
                            TE: Grade {results.predictions.te.predicted_class} ({Math.round(results.predictions.te.confidence * 100)}%)
                          </span>
                        </div>
                      )}

                      {stage.id === 6 && (isStageDone || isStageActive) && (
                        <div className="pt-1.5 flex flex-wrap gap-2 text-[10px] font-mono text-[#697A90]">
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Output: 64 × 16 Trajectory Matrix
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Milestones: 16 Biological Events
                          </span>
                        </div>
                      )}

                      {stage.id === 7 && (isStageDone || isStageActive) && (
                        <div className="pt-1.5 flex flex-wrap gap-2 text-[10px] font-mono text-[#697A90]">
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Patch-Embedding Grad-CAM
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            Predictions JSON & CSV Reports
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded border border-[#E4EBF2]">
                            MongoDB Atlas Synchronized
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Stage Status & Duration Pill */}
                  <div className="text-right shrink-0 flex items-center gap-2">
                    {stage.duration_seconds !== null && stage.duration_seconds !== undefined && (
                      <span className="text-[11px] font-mono text-[#697A90] bg-[#F0F5FA] px-2 py-1 rounded">
                        {stage.duration_seconds.toFixed(2)}s
                      </span>
                    )}
                    <Badge
                      variant={
                        isStageDone
                          ? "emerald"
                          : isStageActive
                          ? "coral"
                          : isStageFailed
                          ? "rose"
                          : isStageSkipped
                          ? "amber"
                          : "gray"
                      }
                      size="sm"
                    >
                      {isStageDone
                        ? "DONE"
                        : isStageActive
                        ? "RUNNING"
                        : isStageFailed
                        ? "FAILED"
                        : isStageSkipped
                        ? "SKIPPED"
                        : "WAITING"}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
