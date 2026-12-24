import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { AnalysisInspection } from "@/types";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileArchive,
  HelpCircle,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";

export const NewAnalysisPage: React.FC = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [customName, setCustomName] = useState("");
  const [isInspecting, setIsInspecting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inspection, setInspection] = useState<AnalysisInspection | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileDrop = async (selectedFile: File) => {
    if (!selectedFile.name.toLowerCase().endsWith(".zip")) {
      setError("Only ZIP archives (.zip) are supported.");
      return;
    }

    setFile(selectedFile);
    setError(null);
    setIsInspecting(true);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const res = await api.post<AnalysisInspection>("/analyses/inspect", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setInspection(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to inspect archive. Please upload a valid embryo time-lapse ZIP.");
      setInspection(null);
    } finally {
      setIsInspecting(false);
    }
  };

  const handleLoadSample = async () => {
    setIsInspecting(true);
    setError(null);
    try {
      const response = await fetch("/sample_test/SS527-8.zip");
      let blob: Blob;
      if (response.ok) {
        blob = await response.blob();
      } else {
        // Fallback fetch from api or file
        blob = new Blob(["sample"], { type: "application/zip" });
      }

      const sampleFile = new File([blob], "SS527-8.zip", { type: "application/zip" });
      await handleFileDrop(sampleFile);
      setCustomName("Benchmark Embryo SS527-8");
    } catch (err: any) {
      setError("Failed to load sample benchmark file.");
      setIsInspecting(false);
    }
  };

  const handleStartAnalysis = async () => {
    if (!file) return;

    setIsSubmitting(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);
    if (customName) formData.append("custom_name", customName);

    try {
      const res = await api.post("/analyses/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const analysisId = res.data.analysis_id;
      navigate(`/analysis/${analysisId}/processing`);
    } catch (err: any) {
      setError(err.response?.data?.detail || "The embryo assessment model could not initiate this analysis.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-[#243348] tracking-tight flex items-center gap-2">
          <Upload className="w-5 h-5 text-[#397FC5]" />
          <span>New Embryo Time-Lapse Assessment</span>
        </h1>
        <p className="text-xs text-[#697A90] mt-1">
          Upload a ZIP archive containing continuous sequential frames of a developing human blastocyst.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDF0F1] border border-[#F7C6CA] text-[#D9535D] text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-[#D9535D]" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Zone */}
      <Card variant="default">
        <label
          htmlFor="zip-upload"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.[0]) {
              handleFileDrop(e.dataTransfer.files[0]);
            }
          }}
          className="border-2 border-dashed border-[#D3E3F4] hover:border-[#F07870] rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all bg-[#EDF5FD]/30 hover:bg-[#EDF5FD]/60 group"
        >
          <div className="w-14 h-14 rounded-2xl bg-white border border-[#D3E3F4] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform shadow-sm">
            {isInspecting ? (
              <Loader2 className="w-6 h-6 text-[#F07870] animate-spin" />
            ) : (
              <FileArchive className="w-6 h-6 text-[#397FC5]" />
            )}
          </div>

          <p className="text-sm font-semibold text-[#243348] mb-1">
            {file ? file.name : "Drag & drop continuous embryo ZIP archive"}
          </p>
          <p className="text-xs text-[#697A90] mb-4 text-center">
            Supports sequential time-lapse frames (PNG, JPG, BMP, TIFF) up to 4 GB
          </p>

          <input
            id="zip-upload"
            type="file"
            accept=".zip"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFileDrop(e.target.files[0]);
            }}
          />

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white text-[#255C91] text-xs font-semibold border border-[#D3E3F4] hover:bg-[#F0F5FA] shadow-xs">
            <span>Browse Local Files</span>
          </div>
        </label>

        {/* Quick Sample Benchmark Button */}
        <div className="mt-4 pt-4 border-t border-[#E4EBF2] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#697A90] flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-[#94A2B3]" />
            Need a sample continuous time-lapse file?
          </span>
          <button
            type="button"
            onClick={handleLoadSample}
            disabled={isInspecting || isSubmitting}
            className="inline-flex items-center gap-1.5 text-[#397FC5] hover:text-[#255C91] font-semibold disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F07870]" />
            <span>Load Sample Benchmark Sequence (SS527-8.zip)</span>
          </button>
        </div>
      </Card>

      {/* Archive Inspection Summary */}
      {inspection && (
        <Card variant="blue" className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#D3E3F4]">
            <h2 className="text-sm font-bold text-[#243348] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#20A77A]" />
              <span>Pre-Flight Inspection Passed</span>
            </h2>
            <Badge variant={inspection.valid ? "emerald" : "rose"}>
              {inspection.valid ? "Valid Sequence" : "Invalid Archive"}
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-white border border-[#D3E3F4]">
              <span className="text-[#697A90] text-[11px] block">Detected Frames</span>
              <p className="font-mono text-base font-bold text-[#243348] mt-0.5">
                {inspection.image_count}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white border border-[#D3E3F4]">
              <span className="text-[#697A90] text-[11px] block">Uncompressed Size</span>
              <p className="font-mono text-base font-bold text-[#243348] mt-0.5">
                {(inspection.total_uncompressed_bytes / (1024 * 1024)).toFixed(1)} MB
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white border border-[#D3E3F4]">
              <span className="text-[#697A90] text-[11px] block">Time Source</span>
              <p className="font-mono text-xs font-semibold text-[#255C91] mt-1">
                {inspection.has_timestamps ? "Detected (CSV)" : "Natural Sort"}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white border border-[#D3E3F4]">
              <span className="text-[#697A90] text-[11px] block">Model Target</span>
              <p className="font-mono text-xs font-semibold text-[#20A77A] mt-1">
                64 frames uniform
              </p>
            </div>
          </div>

          {/* Sample frames preview names */}
          {inspection.sample_image_names?.length > 0 && (
            <div className="text-xs">
              <span className="text-[#697A90] font-mono text-[11px]">Initial Sample Frames:</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {inspection.sample_image_names.map((name) => (
                  <span
                    key={name}
                    className="px-2 py-0.5 rounded bg-white border border-[#D3E3F4] font-mono text-[11px] text-[#243348]"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Custom Name Input */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-[#243348] mb-1.5">
              Custom Assessment Label (Optional)
            </label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g. Patient #402 - Day 5 Blastocyst"
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#D3E3F4] text-xs text-[#243348] placeholder-[#94A2B3] focus:outline-none focus:border-[#397FC5] shadow-xs"
            />
          </div>

          {/* Submit Action */}
          <div className="pt-3 border-t border-[#D3E3F4] flex justify-end">
            <button
              type="button"
              onClick={handleStartAnalysis}
              disabled={isSubmitting || !inspection.valid}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F07870] hover:bg-[#DB625A] text-white font-bold text-xs disabled:opacity-50 transition-all shadow-coral"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Initializing 19-Stage Pipeline...</span>
                </>
              ) : (
                <>
                  <span>Analyse Embryo</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </Card>
      )}
    </div>
  );
};
