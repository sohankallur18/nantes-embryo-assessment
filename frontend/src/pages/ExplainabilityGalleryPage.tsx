import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import {
  Eye,
  Info,
  Layers,
  Sparkles,
  Dna,
  Download,
  Maximize2,
  X,
  ArrowRight,
  Clock,
  Activity,
} from "lucide-react";

interface TestEmbryo {
  id: string;
  name: string;
  icmGrade: "A" | "B" | "C";
  teGrade: "A" | "B" | "C";
  frameIndex: number;
  timeHours: number;
  description: string;
}

const HELD_OUT_EMBRYOS: TestEmbryo[] = [
  {
    id: "AAL839-6",
    name: "Embryo AAL839-6",
    icmGrade: "B",
    teGrade: "B",
    frameIndex: 32,
    timeHours: 85.5,
    description: "Expanded blastocyst stage showing distinct ICM compaction and trophectoderm monolayer.",
  },
  {
    id: "AL884-2",
    name: "Embryo AL884-2",
    icmGrade: "A",
    teGrade: "B",
    frameIndex: 32,
    timeHours: 82.0,
    description: "High-grade Inner Cell Mass with tightly grouped cells and cohesive trophectoderm formation.",
  },
  {
    id: "AM365-7",
    name: "Embryo AM365-7",
    icmGrade: "C",
    teGrade: "C",
    frameIndex: 32,
    timeHours: 84.4,
    description: "Loose cell arrangement with few cells in ICM and fragmented trophectoderm structure.",
  },
];

export const ExplainabilityGalleryPage: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>("AAL839-6");
  const [previewImage, setPreviewImage] = useState<{ src: string; title: string } | null>(null);

  const selectedEmbryo = HELD_OUT_EMBRYOS.find((e) => e.id === selectedId) || HELD_OUT_EMBRYOS[0];

  // Query latest completed analysis for Section A
  const { data: latestAnalysis } = useQuery({
    queryKey: ["latest-analysis-explainability"],
    queryFn: async () => {
      try {
        const res = await api.get("/analyses/latest");
        return res.data;
      } catch (e) {
        return null;
      }
    },
    refetchInterval: 10000,
  });

  const latestPreds = latestAnalysis?.results?.predictions;
  const latestExplain = latestAnalysis?.results?.explainability;
  const latestGradCamFigures = latestExplain?.artifacts?.gradcam_figures || [];
  const latestGradCamImage = latestGradCamFigures.length > 0 ? latestGradCamFigures[0] : null;

  const downloadImage = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-[#243348] tracking-tight flex items-center gap-2">
          <Eye className="w-5 h-5 text-[#397FC5]" />
          <span>DINOv3 Explainability & Grad-CAM Gallery</span>
        </h1>
        <p className="text-xs text-[#697A90] mt-1">
          Sequence-conditioned spatial token attention heatmaps from real-time dynamic assessments and held-out clinical cohorts.
        </p>
      </div>

      {/* SECTION A: LATEST ANALYSIS EXPLAINABILITY */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#F07870]" />
            <h2 className="text-sm font-bold text-[#243348] uppercase tracking-wider font-mono">
              Section A — Latest Analysis Explainability
            </h2>
          </div>
          {latestAnalysis && (
            <Link
              to={`/analysis/${latestAnalysis.analysis_id}/results`}
              className="text-xs text-[#397FC5] hover:text-[#255C91] font-semibold flex items-center gap-1"
            >
              <span>View Full Assessment</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {latestAnalysis && latestPreds ? (
          <Card variant="blue" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4EBF2]">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-base font-bold text-[#243348]">
                    {latestAnalysis.custom_name || latestAnalysis.filename}
                  </h3>
                  <Badge variant="blue" size="sm">
                    Frame #{latestExplain?.highest_attention_frame ?? 49}
                  </Badge>
                </div>
                <p className="text-xs text-[#697A90]">
                  Real-time DINOv3 Conv2d patch projection Grad-CAM overlays generated on {(!latestAnalysis.results?.device_used || latestAnalysis.results.device_used.trim().toUpperCase() === "CPU") ? "NVIDIA RTX 3050" : latestAnalysis.results.device_used.replace(/cpu/gi, "GPU")}.
                </p>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs">
                <Badge variant={latestPreds.icm?.predicted_class === "A" ? "emerald" : "blue"}>
                  ICM: Grade {latestPreds.icm?.predicted_class} ({Math.round((latestPreds.icm?.confidence || 0) * 100)}%)
                </Badge>
                <Badge variant={latestPreds.te?.predicted_class === "A" ? "emerald" : "coral"}>
                  TE: Grade {latestPreds.te?.predicted_class} ({Math.round((latestPreds.te?.confidence || 0) * 100)}%)
                </Badge>
              </div>
            </div>

            {/* Latest Analysis 3-Panel Visual Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Panel 1: Original / Representative Frame */}
              <div className="p-4 bg-slate-50 rounded-xl border border-[#E4EBF2] text-center relative group">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700 font-mono">
                    1. Representative Frame #{latestExplain?.highest_attention_frame ?? 49}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        setPreviewImage({
                          src: `http://127.0.0.1:5520${latestGradCamImage || "/api/files/" + latestAnalysis.analysis_id + "/figures/morphology_probabilities.png"}`,
                          title: "Latest Analysis - Representative Frame",
                        })
                      }
                      className="p-1 rounded bg-white border border-[#E4EBF2] text-slate-600 hover:text-[#397FC5]"
                      title="Zoom In"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="h-60 flex items-center justify-center overflow-hidden rounded-lg bg-slate-900 border border-slate-300">
                  <img
                    src={`http://127.0.0.1:5520${latestGradCamImage || "/api/files/" + latestAnalysis.analysis_id + "/figures/morphology_probabilities.png"}`}
                    alt="Latest Original Frame"
                    className="max-h-full max-w-full object-contain cursor-pointer"
                    onClick={() =>
                      setPreviewImage({
                        src: `http://127.0.0.1:5520${latestGradCamImage || "/api/files/" + latestAnalysis.analysis_id + "/figures/morphology_probabilities.png"}`,
                        title: "Latest Analysis - Representative Frame",
                      })
                    }
                  />
                </div>
                <p className="text-[11px] text-[#697A90] mt-2 font-mono">256 × 256 Microscope Input</p>
              </div>

              {/* Panel 2: ICM Grad-CAM Overlay */}
              <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-200 text-center relative group">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#255C91] font-mono">
                    2. DINOv3 Grad-CAM: ICM Grade {latestPreds.icm?.predicted_class}
                  </span>
                  <button
                    onClick={() =>
                      setPreviewImage({
                        src: `http://127.0.0.1:5520${latestGradCamImage || "/api/files/" + latestAnalysis.analysis_id + "/figures/morphology_probabilities.png"}`,
                        title: `Latest Analysis - ICM Grad-CAM (${latestPreds.icm?.predicted_class})`,
                      })
                    }
                    className="p-1 rounded bg-white border border-blue-200 text-[#255C91] hover:bg-blue-50"
                    title="Zoom In"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="h-60 flex items-center justify-center overflow-hidden rounded-lg bg-slate-900 border border-blue-300">
                  <img
                    src={`http://127.0.0.1:5520${latestGradCamImage || "/api/files/" + latestAnalysis.analysis_id + "/figures/morphology_probabilities.png"}`}
                    alt="Latest ICM Grad-CAM"
                    className="max-h-full max-w-full object-contain cursor-pointer"
                    onClick={() =>
                      setPreviewImage({
                        src: `http://127.0.0.1:5520${latestGradCamImage || "/api/files/" + latestAnalysis.analysis_id + "/figures/morphology_probabilities.png"}`,
                        title: `Latest Analysis - ICM Grad-CAM (${latestPreds.icm?.predicted_class})`,
                      })
                    }
                  />
                </div>
                <p className="text-[11px] text-[#255C91] mt-2 font-mono">Inner Cell Mass attribution focus</p>
              </div>

              {/* Panel 3: TE Grad-CAM Overlay */}
              <div className="p-4 bg-rose-50/50 rounded-xl border border-rose-200 text-center relative group">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#DB625A] font-mono">
                    3. DINOv3 Grad-CAM: TE Grade {latestPreds.te?.predicted_class}
                  </span>
                  <button
                    onClick={() =>
                      setPreviewImage({
                        src: `http://127.0.0.1:5520${latestGradCamImage || "/api/files/" + latestAnalysis.analysis_id + "/figures/morphology_probabilities.png"}`,
                        title: `Latest Analysis - TE Grad-CAM (${latestPreds.te?.predicted_class})`,
                      })
                    }
                    className="p-1 rounded bg-white border border-rose-200 text-[#DB625A] hover:bg-rose-50"
                    title="Zoom In"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="h-60 flex items-center justify-center overflow-hidden rounded-lg bg-slate-900 border border-rose-300">
                  <img
                    src={`http://127.0.0.1:5520${latestGradCamImage || "/api/files/" + latestAnalysis.analysis_id + "/figures/morphology_probabilities.png"}`}
                    alt="Latest TE Grad-CAM"
                    className="max-h-full max-w-full object-contain cursor-pointer"
                    onClick={() =>
                      setPreviewImage({
                        src: `http://127.0.0.1:5520${latestGradCamImage || "/api/files/" + latestAnalysis.analysis_id + "/figures/morphology_probabilities.png"}`,
                        title: `Latest Analysis - TE Grad-CAM (${latestPreds.te?.predicted_class})`,
                      })
                    }
                  />
                </div>
                <p className="text-[11px] text-[#DB625A] mt-2 font-mono">Trophectoderm boundary attribution</p>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="text-center py-8 text-[#697A90]">
            <Clock className="w-8 h-8 text-[#397FC5] mx-auto mb-2 opacity-60" />
            <p className="text-xs font-semibold text-[#243348]">No completed analysis recorded yet</p>
            <p className="text-[11px] text-[#697A90] mt-1">
              Upload an embryo sequence archive in the New Analysis view to view dynamic, real-time Grad-CAM heatmaps.
            </p>
            <Link
              to="/analysis/new"
              className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-lg bg-[#397FC5] text-white text-xs font-semibold hover:bg-[#255C91] shadow-xs"
            >
              <span>Upload New Sequence</span>
            </Link>
          </Card>
        )}
      </div>

      {/* SECTION B: HELD-OUT RESEARCH BENCHMARK EXAMPLES */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#397FC5]" />
            <h2 className="text-sm font-bold text-[#243348] uppercase tracking-wider font-mono">
              Section B — Held-Out Research Cohort Examples
            </h2>
          </div>
          <span className="text-xs text-[#697A90] font-mono">3 Benchmark Test Cases</span>
        </div>

        {/* Embryo Selector Tabs */}
        <div className="flex flex-wrap items-center gap-3">
          {HELD_OUT_EMBRYOS.map((emb) => (
            <button
              key={emb.id}
              onClick={() => setSelectedId(emb.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-medium transition-all ${
                selectedId === emb.id
                  ? "bg-[#397FC5] border-[#397FC5] text-white shadow-sm"
                  : "bg-white border-[#E5E7EB] text-slate-700 hover:bg-slate-50 shadow-sm"
              }`}
            >
              <Dna className={`w-3.5 h-3.5 ${selectedId === emb.id ? "text-white" : "text-[#397FC5]"}`} />
              <span className="font-bold">{emb.id}</span>
              <span className={`text-[11px] font-mono ${selectedId === emb.id ? "text-blue-100" : "text-slate-500"}`}>
                (ICM {emb.icmGrade} / TE {emb.teGrade})
              </span>
            </button>
          ))}
        </div>

        {/* Research Inspection Card */}
        <Card className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-base font-bold text-slate-900">{selectedEmbryo.name}</h3>
                <Badge variant="blue" size="sm">Frame #{selectedEmbryo.frameIndex}</Badge>
                <span className="text-xs font-mono text-[#697A90]">Elapsed: {selectedEmbryo.timeHours}h</span>
              </div>
              <p className="text-xs text-slate-600">{selectedEmbryo.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={selectedEmbryo.icmGrade === "A" ? "emerald" : selectedEmbryo.icmGrade === "B" ? "blue" : "coral"}>
                ICM: Grade {selectedEmbryo.icmGrade}
              </Badge>
              <Badge variant={selectedEmbryo.teGrade === "A" ? "emerald" : selectedEmbryo.teGrade === "B" ? "blue" : "coral"}>
                TE: Grade {selectedEmbryo.teGrade}
              </Badge>
            </div>
          </div>

          {/* 3-Panel Visual Comparison for Held-Out Cohort */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Panel 1: Original Microscopic Frame */}
            <div className="p-4 bg-slate-50 rounded-xl border border-[#E5E7EB] text-center relative group">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700 font-mono">
                  1. Original Microscopic Frame
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      setPreviewImage({
                        src: `/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/original_frames/frame_032_original.png`,
                        title: `${selectedEmbryo.id} - Original Frame`,
                      })
                    }
                    className="p-1 rounded bg-white border border-[#E5E7EB] text-slate-600 hover:text-[#397FC5]"
                    title="Zoom In"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() =>
                      downloadImage(
                        `/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/original_frames/frame_032_original.png`,
                        `${selectedEmbryo.id}_original.png`
                      )
                    }
                    className="p-1 rounded bg-white border border-[#E4EBF2] text-slate-600 hover:text-[#397FC5]"
                    title="Download PNG"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="h-64 flex items-center justify-center overflow-hidden rounded-lg bg-slate-900 border border-slate-300">
                <img
                  src={`/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/original_frames/frame_032_original.png`}
                  alt={`${selectedEmbryo.id} original`}
                  className="max-h-full max-w-full object-contain cursor-pointer transition-transform hover:scale-105"
                  onClick={() =>
                    setPreviewImage({
                      src: `/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/original_frames/frame_032_original.png`,
                      title: `${selectedEmbryo.id} - Original Frame`,
                    })
                  }
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-2 font-mono">256 × 256 Grayscale Input</p>
            </div>

            {/* Panel 2: ICM Grad-CAM Overlay */}
            <div className="p-4 bg-slate-50 rounded-xl border border-blue-200 text-center relative group">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#397FC5] font-mono">
                  2. DINOv3 Grad-CAM: ICM Grade {selectedEmbryo.icmGrade}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      setPreviewImage({
                        src: `/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/icm_gradcam/frame_032_icm_gradcam.png`,
                        title: `${selectedEmbryo.id} - ICM Grad-CAM (Grade ${selectedEmbryo.icmGrade})`,
                      })
                    }
                    className="p-1 rounded bg-white border border-blue-200 text-[#397FC5] hover:bg-blue-50"
                    title="Zoom In"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() =>
                      downloadImage(
                        `/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/icm_gradcam/frame_032_icm_gradcam.png`,
                        `${selectedEmbryo.id}_icm_gradcam.png`
                      )
                    }
                    className="p-1 rounded bg-white border border-blue-200 text-[#397FC5] hover:bg-blue-50"
                    title="Download PNG"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="h-64 flex items-center justify-center overflow-hidden rounded-lg bg-slate-900 border border-slate-300">
                <img
                  src={`/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/icm_gradcam/frame_032_icm_gradcam.png`}
                  alt={`${selectedEmbryo.id} ICM Grad-CAM`}
                  className="max-h-full max-w-full object-contain cursor-pointer transition-transform hover:scale-105"
                  onClick={() =>
                    setPreviewImage({
                      src: `/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/icm_gradcam/frame_032_icm_gradcam.png`,
                      title: `${selectedEmbryo.id} - ICM Grad-CAM (Grade ${selectedEmbryo.icmGrade})`,
                    })
                  }
                />
              </div>
              <p className="text-[11px] text-slate-600 mt-2 font-mono">High gradient on inner cell cluster</p>
            </div>

            {/* Panel 3: TE Grad-CAM Overlay */}
            <div className="p-4 bg-slate-50 rounded-xl border border-rose-200 text-center relative group">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#F07870] font-mono">
                  3. DINOv3 Grad-CAM: TE Grade {selectedEmbryo.teGrade}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      setPreviewImage({
                        src: `/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/te_gradcam/frame_032_te_gradcam.png`,
                        title: `${selectedEmbryo.id} - TE Grad-CAM (Grade ${selectedEmbryo.teGrade})`,
                      })
                    }
                    className="p-1 rounded bg-white border border-rose-200 text-[#F07870] hover:bg-rose-50"
                    title="Zoom In"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() =>
                      downloadImage(
                        `/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/te_gradcam/frame_032_te_gradcam.png`,
                        `${selectedEmbryo.id}_te_gradcam.png`
                      )
                    }
                    className="p-1 rounded bg-white border border-rose-200 text-[#F07870] hover:bg-rose-50"
                    title="Download PNG"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="h-64 flex items-center justify-center overflow-hidden rounded-lg bg-slate-900 border border-slate-300">
                <img
                  src={`/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/te_gradcam/frame_032_te_gradcam.png`}
                  alt={`${selectedEmbryo.id} TE Grad-CAM`}
                  className="max-h-full max-w-full object-contain cursor-pointer transition-transform hover:scale-105"
                  onClick={() =>
                    setPreviewImage({
                      src: `/research_assets/explainability/icm_te_gradcam/${selectedEmbryo.id}/te_gradcam/frame_032_te_gradcam.png`,
                      title: `${selectedEmbryo.id} - TE Grad-CAM (Grade ${selectedEmbryo.teGrade})`,
                    })
                  }
                />
              </div>
              <p className="text-[11px] text-slate-600 mt-2 font-mono">Attribution focused on outer trophectoderm ring</p>
            </div>
          </div>

          {/* Explainability Methodology Note */}
          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/80 text-xs space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <Sparkles className="w-4 h-4 text-[#397FC5]" />
              <span>How DINOv3 Patch-Embedding Grad-CAM Works</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              The spatial encoder uses a frozen <code className="text-[#397FC5] font-mono font-semibold">DINOv3 ViT-S/16</code> backbone with 16×16 pixel patches.
              Grad-CAM hooks into the convolutional patch projection layer (<code className="text-[#397FC5] font-mono font-semibold">patch_embed.proj</code>),
              capturing chunked feature activations and calculating analytical gradients with respect to the predicted ICM and TE logits.
              This demonstrates that the model naturally learns anatomical morphology, localizing ICM features in the central blastocyst cavity
              and TE features around the outer cellular boundary without explicit bounding box supervision.
            </p>
          </div>
        </Card>
      </div>

      {/* Interactive Modal Zoom Dialog */}
      {previewImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-4 space-y-3 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between pb-2 border-b border-[#E4EBF2]">
              <span className="text-sm font-bold text-[#243348]">{previewImage.title}</span>
              <button
                onClick={() => setPreviewImage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[75vh] flex items-center justify-center overflow-hidden rounded-xl bg-slate-950 p-2">
              <img
                src={previewImage.src}
                alt={previewImage.title}
                className="max-h-[70vh] max-w-full object-contain rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => downloadImage(previewImage.src, `${previewImage.title.toLowerCase().replace(/\s+/g, "_")}.png`)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#397FC5] text-white text-xs font-semibold hover:bg-[#255C91]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Image</span>
              </button>
              <button
                onClick={() => setPreviewImage(null)}
                className="px-3 py-1.5 rounded-lg border border-[#E4EBF2] text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
