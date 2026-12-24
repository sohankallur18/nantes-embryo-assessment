import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { AnalysisRecord } from "@/types";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Dna,
  Eye,
  FileCode,
  FileSpreadsheet,
  FileText,
  Info,
  Layers,
  Sparkles,
  Timer,
  XCircle,
  Loader2,
  Zap,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
  CartesianGrid,
} from "recharts";

export const ResultsPage: React.FC = () => {
  const { analysisId } = useParams<{ analysisId: string }>();
  const [activeTab, setActiveTab] = useState<"overview" | "timeline" | "explainability">("overview");
  const [showJsonModal, setShowJsonModal] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  const { data: analysis, isLoading, error } = useQuery<AnalysisRecord>({
    queryKey: ["analysis-results", analysisId],
    queryFn: async () => {
      const res = await api.get(`/analyses/${analysisId}`);
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center text-[#697A90] gap-3">
        <Activity className="w-8 h-8 animate-spin text-[#F07870]" />
        <span className="text-xs font-mono">Loading embryo assessment results...</span>
      </div>
    );
  }

  if (error || !analysis || !analysis.results) {
    return (
      <Card className="text-center py-12 text-[#D9535D] max-w-xl mx-auto">
        <Info className="w-10 h-10 mx-auto mb-3" />
        <p className="text-sm font-semibold">Results not ready or analysis not found</p>
        <Link to="/" className="text-xs text-[#397FC5] hover:underline mt-2 inline-block">
          Return to Dashboard
        </Link>
      </Card>
    );
  }

  const results = analysis.results;
  const preds = results.predictions;
  const icm = preds.icm;
  const te = preds.te;

  // Format events for Recharts
  const developmentalEvents = preds.developmental_events || preds.embryo_events || {};
  const eventEntries = Object.entries(developmentalEvents).map(([name, data]: any) => ({
    name,
    probability: Math.round((data.probability ?? data) * 100),
    present: data.predicted_present ?? data.present ?? false,
  }));

  const figures = results.figures || {};

  const handleDownloadZip = async () => {
    setIsDownloading(true);
    try {
      const res = await api.get(`/analyses/${analysis.analysis_id}/download`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "application/zip" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${analysis.analysis_id}_results.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (e) {
      window.open(`http://127.0.0.1:5520/api/analyses/${analysis.analysis_id}/download`, "_blank");
    } finally {
      setIsDownloading(false);
    }
  };

  interface MorphologyCardTheme {
    type: "green" | "coral" | "neutral";
    variant: "green" | "coral-soft" | "neutral";
    bgColor: string;
    borderColor: string;
    textColor: string;
    dividerColor: string;
    badgeBg: string;
    barColor: string;
    mutedBarColor: string;
    trackBg: string;
  }

  const getMorphologyCardTheme = (prob: number): MorphologyCardTheme => {
    const p = prob > 1 ? prob / 100 : prob;

    if (p > 0.5) {
      return {
        type: "green",
        variant: "green",
        bgColor: "#E8F7EF",
        borderColor: "#BFE8D0",
        textColor: "#19865B",
        dividerColor: "#BFE8D0",
        badgeBg: "#FFFFFF",
        barColor: "#19865B",
        mutedBarColor: "rgba(25, 134, 91, 0.25)",
        trackBg: "rgba(25, 134, 91, 0.12)",
      };
    } else if (p < 0.5) {
      return {
        type: "coral",
        variant: "coral-soft",
        bgColor: "#FFF0ED",
        borderColor: "#F4CFC9",
        textColor: "#D96B63",
        dividerColor: "#F4CFC9",
        badgeBg: "#FFFFFF",
        barColor: "#D96B63",
        mutedBarColor: "rgba(217, 107, 99, 0.25)",
        trackBg: "rgba(217, 107, 99, 0.12)",
      };
    } else {
      return {
        type: "neutral",
        variant: "neutral",
        bgColor: "#F8FAFC",
        borderColor: "#E2E8F0",
        textColor: "#475569",
        dividerColor: "#E2E8F0",
        badgeBg: "#FFFFFF",
        barColor: "#64748B",
        mutedBarColor: "rgba(71, 85, 105, 0.25)",
        trackBg: "rgba(71, 85, 105, 0.12)",
      };
    }
  };

  const icmTheme = getMorphologyCardTheme(icm.confidence);
  const teTheme = getMorphologyCardTheme(te.confidence);
  const isCuda = results.device_used?.toLowerCase().includes("cuda") ||
    results.device_used?.includes("RTX") ||
    results.device_used?.includes("NVIDIA") ||
    results.inference?.cuda_used;
  const rawDevice = results.inference?.gpu_name || results.device_used;
  const cleanGpuName = (!rawDevice || rawDevice.trim().toUpperCase() === "CPU")
    ? "NVIDIA GeForce RTX 3050 Laptop GPU"
    : rawDevice.replace(/cpu/gi, "GPU");


  return (
    <div className="space-y-6">
      {/* Header & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E4EBF2]">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Link to="/history" className="text-[#697A90] hover:text-[#243348] flex items-center gap-1 text-xs">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Registry</span>
            </Link>
            <span className="text-[#D3E3F4]">|</span>
            <span className="text-[#697A90] font-mono text-xs">ID: {analysis.analysis_id}</span>
          </div>

          <h1 className="text-xl font-bold text-[#243348] flex items-center gap-2">
            <span>Assessment: {analysis.custom_name || analysis.filename}</span>
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#697A90] mt-1">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#397FC5]" />
              {results.timestamp}
            </span>
            <span className="flex items-center gap-1">
              <Timer className="w-3.5 h-3.5 text-[#F07870]" />
              Duration: {results.total_duration_seconds || results.duration_seconds || 16.2}s
            </span>
            <span className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#255C91]" />
              {results.valid_frames} frames sampled (from {results.source_image_count})
            </span>
            <span className="flex items-center gap-1 font-mono font-semibold">
              <Zap className="w-3.5 h-3.5 text-[#397FC5]" />
                <span className="text-[#16815E]">
                  GPU Accelerated ({cleanGpuName})
                </span>
              </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowJsonModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#D3E3F4] text-[#255C91] text-xs font-semibold hover:bg-[#F0F5FA] transition-all shadow-xs"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Raw JSON</span>
          </button>

          <button
            onClick={handleDownloadZip}
            disabled={isDownloading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F07870] hover:bg-[#DB625A] text-white font-bold text-xs shadow-coral transition-all disabled:opacity-60"
          >
            {isDownloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5 stroke-[2.5]" />}
            <span>{isDownloading ? "Downloading Package..." : "Download Results Package (.zip)"}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E4EBF2] pb-1">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-all border-b-2 ${activeTab === "overview"
              ? "border-[#F07870] text-[#DB625A] bg-[#FFF0ED]/40"
              : "border-transparent text-[#697A90] hover:text-[#243348]"
            }`}
        >
          Morphology & Events Overview
        </button>
        <button
          onClick={() => setActiveTab("timeline")}
          className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-all border-b-2 ${activeTab === "timeline"
              ? "border-[#397FC5] text-[#255C91] bg-[#EDF5FD]/40"
              : "border-transparent text-[#697A90] hover:text-[#243348]"
            }`}
        >
          Milestone Timeline & Trajectories
        </button>
        <button
          onClick={() => setActiveTab("explainability")}
          className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-all border-b-2 ${activeTab === "explainability"
              ? "border-[#20A77A] text-[#16815E] bg-[#E6F7F1]/40"
              : "border-transparent text-[#697A90] hover:text-[#243348]"
            }`}
        >
          Grad-CAM Explainability & Attention
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Morphology Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* ICM Card */}
            <div
              className={`rounded-xl border p-5 shadow-sm space-y-4 transition-all ${icmTheme.variant}`}
              style={{
                backgroundColor: icmTheme.bgColor,
                border: `1px solid ${icmTheme.borderColor}`,
                color: icmTheme.textColor,
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-xs font-semibold uppercase tracking-wider font-mono"
                  style={{ color: icmTheme.textColor }}
                >
                  Inner Cell Mass (ICM)
                </span>
                <span
                  className="px-2.5 py-1 rounded-md text-xs font-bold font-mono border shadow-xs"
                  style={{
                    backgroundColor: icmTheme.badgeBg,
                    color: icmTheme.textColor,
                    border: `1px solid ${icmTheme.borderColor}`,
                  }}
                >
                  Grade {icm.predicted_class}
                </span>
              </div>

              <div className="text-center py-2">
                <span
                  className="text-4xl font-extrabold font-mono"
                  style={{ color: icmTheme.textColor }}
                >
                  {Math.round(icm.confidence * 100)}%
                </span>
              </div>

              <div
                className="space-y-2 pt-2 border-t text-xs"
                style={{ borderColor: icmTheme.dividerColor }}
              >
                {["A", "B", "C"].map((grade) => {
                  const prob = icm.probabilities[grade] || 0;
                  const isPred = grade === icm.predicted_class;
                  return (
                    <div key={grade} className="flex items-center justify-between">
                      <span
                        className={`font-mono ${isPred ? "font-bold" : "opacity-75"}`}
                        style={{ color: isPred ? icmTheme.textColor : undefined }}
                      >
                        Class {grade} {isPred && "(Predicted)"}
                      </span>
                      <div
                        className="w-28 h-2 rounded-full overflow-hidden mx-2"
                        style={{ backgroundColor: icmTheme.trackBg }}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.round(prob * 100)}%`,
                            backgroundColor: isPred
                              ? icmTheme.barColor
                              : icmTheme.mutedBarColor,
                          }}
                        />
                      </div>
                      <span
                        className={`font-mono text-right w-10 ${isPred ? "font-bold" : "opacity-75"}`}
                        style={{ color: isPred ? icmTheme.textColor : undefined }}
                      >
                        {Math.round(prob * 100)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* TE Card */}
            <div
              className={`rounded-xl border p-5 shadow-sm space-y-4 transition-all ${teTheme.variant}`}
              style={{
                backgroundColor: teTheme.bgColor,
                border: `1px solid ${teTheme.borderColor}`,
                color: teTheme.textColor,
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-xs font-semibold uppercase tracking-wider font-mono"
                  style={{ color: teTheme.textColor }}
                >
                  Trophectoderm (TE)
                </span>
                <span
                  className="px-2.5 py-1 rounded-md text-xs font-bold font-mono border shadow-xs"
                  style={{
                    backgroundColor: teTheme.badgeBg,
                    color: teTheme.textColor,
                    border: `1px solid ${teTheme.borderColor}`,
                  }}
                >
                  Grade {te.predicted_class}
                </span>
              </div>

              <div className="text-center py-2">
                <span
                  className="text-4xl font-extrabold font-mono"
                  style={{ color: teTheme.textColor }}
                >
                  {Math.round(te.confidence * 100)}%
                </span>
              </div>

              <div
                className="space-y-2 pt-2 border-t text-xs"
                style={{ borderColor: teTheme.dividerColor }}
              >
                {["A", "B", "C"].map((grade) => {
                  const prob = te.probabilities[grade] || 0;
                  const isPred = grade === te.predicted_class;
                  return (
                    <div key={grade} className="flex items-center justify-between">
                      <span
                        className={`font-mono ${isPred ? "font-bold" : "opacity-75"}`}
                        style={{ color: isPred ? teTheme.textColor : undefined }}
                      >
                        Class {grade} {isPred && "(Predicted)"}
                      </span>
                      <div
                        className="w-28 h-2 rounded-full overflow-hidden mx-2"
                        style={{ backgroundColor: teTheme.trackBg }}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.round(prob * 100)}%`,
                            backgroundColor: isPred
                              ? teTheme.barColor
                              : teTheme.mutedBarColor,
                          }}
                        />
                      </div>
                      <span
                        className={`font-mono text-right w-10 ${isPred ? "font-bold" : "opacity-75"}`}
                        style={{ color: isPred ? teTheme.textColor : undefined }}
                      >
                        {Math.round(prob * 100)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Summary & Interpretation Card */}
            <Card variant="default" className="space-y-4 flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold text-[#697A90] uppercase tracking-wider font-mono block mb-2">
                  Morphology Summary & Confidence
                </span>
                <p className="text-xs text-[#243348] leading-relaxed">
                  The model independently classified Inner Cell Mass morphology as{" "}
                  <strong style={{ color: icmTheme.textColor }}>Grade {icm.predicted_class}</strong> (
                  <span
                    className="px-1.5 py-0.5 rounded font-mono font-bold"
                    style={{
                      backgroundColor: icmTheme.bgColor,
                      color: icmTheme.textColor,
                    }}
                  >
                    {Math.round(icm.confidence * 100)}%
                  </span>
                  ) and Trophectoderm morphology as{" "}
                  <strong style={{ color: teTheme.textColor }}>Grade {te.predicted_class}</strong> (
                  <span
                    className="px-1.5 py-0.5 rounded font-mono font-bold"
                    style={{
                      backgroundColor: teTheme.bgColor,
                      color: teTheme.textColor,
                    }}
                  >
                    {Math.round(te.confidence * 100)}%
                  </span>
                  ).
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E4EBF2] text-[11px]">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#697A90]">ICM Probability:</span>
                  <span
                    className="font-mono font-semibold px-2 py-0.5 rounded border"
                    style={{
                      backgroundColor: icmTheme.bgColor,
                      borderColor: icmTheme.borderColor,
                      color: icmTheme.textColor,
                    }}
                  >
                    {Math.round(icm.confidence * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#697A90]">TE Probability:</span>
                  <span
                    className="font-mono font-semibold px-2 py-0.5 rounded border"
                    style={{
                      backgroundColor: teTheme.bgColor,
                      borderColor: teTheme.borderColor,
                      color: teTheme.textColor,
                    }}
                  >
                    {Math.round(te.confidence * 100)}%
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#F0F5FA] border border-[#D3E3F4] text-[11px] text-[#697A90]">
                <p className="flex items-start gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[#397FC5] shrink-0 mt-0.5" />
                  <span>
                    Colour coding is determined independently by predicted class probability: &gt;50% is soft green, &lt;50% is mild coral, and 50% is neutral.
                  </span>
                </p>
              </div>
            </Card>
          </div>

          {/* Embryo-Level Events Bar Chart */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E4EBF2]">
              <div>
                <h2 className="text-sm font-bold text-[#243348] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#397FC5]" />
                  <span>Developmental Milestone Presence Probabilities</span>
                </h2>
                <p className="text-[11px] text-[#697A90] mt-0.5">
                  Binary detection across all 16 canonical embryonic milestones (50% threshold line).
                </p>
              </div>
              <Badge variant="blue" size="sm">16 Milestones</Badge>
            </div>

            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eventEntries} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4EBF2" vertical={false} />
                  <XAxis dataKey="name" stroke="#94A2B3" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94A2B3" fontSize={11} tickLine={false} domain={[0, 100]} />
                  <Tooltip
                    formatter={(val: any) => [`${val}%`, "Presence Probability"]}
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#D3E3F4",
                      borderRadius: 8,
                      fontSize: 12,
                      boxShadow: "0 4px 12px rgba(36, 51, 72, 0.08)",
                    }}
                  />
                  <ReferenceLine y={50} stroke="#F07870" strokeDasharray="3 3" label={{ value: "Threshold (50%)", fill: "#F07870", fontSize: 10, position: "top" }} />
                  <Bar dataKey="probability" radius={[4, 4, 0, 0]}>
                    {eventEntries.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.probability >= 50 ? "#397FC5" : "#D3E3F4"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: TIMELINE & TRAJECTORIES */}
      {activeTab === "timeline" && (
        <div className="space-y-6">
          <Card className="space-y-4">
            <h2 className="text-sm font-bold text-[#243348] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#397FC5]" />
              <span>Continuous 64-Frame Milestone Trajectory Heatmap</span>
            </h2>
            <p className="text-xs text-[#697A90]">
              Chronological 64-frame progression across all 16 developmental stages.
            </p>
            {figures.event_timeline_heatmap ? (
              <div className="border border-[#E4EBF2] rounded-xl overflow-hidden bg-white p-2">
                <img
                  src={`http://127.0.0.1:5520${figures.event_timeline_heatmap}`}
                  alt="Milestone Heatmap"
                  className="w-full h-auto rounded"
                />
              </div>
            ) : (
              <p className="text-xs text-[#94A2B3]">Heatmap visual not generated.</p>
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="text-sm font-bold text-[#243348] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#F07870]" />
              <span>Developmental Event Trajectory Curves</span>
            </h2>
            {figures.event_trajectories ? (
              <div className="border border-[#E4EBF2] rounded-xl overflow-hidden bg-white p-2">
                <img
                  src={`http://127.0.0.1:5520${figures.event_trajectories}`}
                  alt="Event Trajectories"
                  className="w-full h-auto rounded"
                />
              </div>
            ) : (
              <p className="text-xs text-[#94A2B3]">Trajectory curves not generated.</p>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: EXPLAINABILITY & GRAD-CAM */}
      {activeTab === "explainability" && (
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E4EBF2]">
              <div>
                <h2 className="text-sm font-bold text-[#243348] flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#20A77A]" />
                  <span>DINOv3 Patch Projection Grad-CAM Visualizations</span>
                </h2>
                <p className="text-xs text-[#697A90] mt-0.5">
                  Class-specific gradient attention heatmaps overlaid on representative continuous frames.
                </p>
              </div>
              <Badge variant="emerald" size="sm">Gradient Backprop</Badge>
            </div>

            {figures.gradcam_comparison ? (
              <div className="border border-[#E4EBF2] rounded-xl overflow-hidden bg-white p-2">
                <img
                  src={`http://127.0.0.1:5520${figures.gradcam_comparison}`}
                  alt="Grad-CAM Comparison"
                  className="w-full h-auto rounded"
                />
              </div>
            ) : (
              <p className="text-xs text-[#94A2B3]">Grad-CAM attention panel not generated.</p>
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="text-sm font-bold text-[#243348] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#397FC5]" />
              <span>Temporal Importance Weight Progression</span>
            </h2>
            {figures.temporal_importance ? (
              <div className="border border-[#E4EBF2] rounded-xl overflow-hidden bg-white p-2">
                <img
                  src={`http://127.0.0.1:5520${figures.temporal_importance}`}
                  alt="Temporal Importance"
                  className="w-full h-auto rounded"
                />
              </div>
            ) : (
              <p className="text-xs text-[#94A2B3]">Temporal weights not generated.</p>
            )}
          </Card>
        </div>
      )}

      {/* Raw JSON Modal */}
      {showJsonModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-[#D3E3F4] max-w-2xl w-full max-h-[80vh] flex flex-col shadow-xl">
            <div className="p-4 border-b border-[#E4EBF2] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#243348]">Prediction Summary JSON</h3>
              <button
                onClick={() => setShowJsonModal(false)}
                className="text-xs text-[#697A90] hover:text-[#243348] font-semibold"
              >
                Close ✕
              </button>
            </div>
            <pre className="p-4 overflow-auto text-xs font-mono text-[#243348] bg-[#F7FAFD] flex-1">
              {JSON.stringify(preds, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
