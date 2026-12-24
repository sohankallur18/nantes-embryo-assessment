import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { SystemHealth } from "@/types";
import { Cpu, Database, Plus } from "lucide-react";

export const Header: React.FC = () => {
  const location = useLocation();

  const { data: health, isLoading } = useQuery<SystemHealth>({
    queryKey: ["health"],
    queryFn: async () => {
      const res = await api.get("/health");
      return res.data;
    },
    refetchInterval: 15000,
  });

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/") return "Overview Dashboard";
    if (path.startsWith("/analysis/new")) return "New Analysis";
    if (path.includes("/processing")) return "Live Processing Checklist";
    if (path.includes("/results")) return "Analysis Results Dashboard";
    if (path.startsWith("/history")) return "Analysis History";
    if (path.startsWith("/model-performance")) return "Model Performance";
    if (path.startsWith("/explainability")) return "Explainability Gallery";
    if (path.startsWith("/system-status")) return "System Status & Diagnostics";
    return "Embryo Vision";
  };

  const isGPU = health?.compute?.model_on_gpu || health?.compute?.cuda_available || health?.model?.device === "cuda";
  const deviceLabel = isGPU ? "GPU Accelerated" : "GPU Execution";

  return (
    <header className="h-16 bg-white border-b border-[#E4EBF2] px-6 flex items-center justify-between shrink-0 shadow-xs">
      {/* Breadcrumb / Title */}
      <div className="flex items-center gap-2 text-xs">
        <span className="font-semibold text-[#255C91]">Embryo Vision</span>
        <span className="text-[#94A2B3]">/</span>
        <span className="text-[#243348] font-medium">{getPageTitle()}</span>
      </div>

      {/* Right side status indicators & Actions */}
      <div className="flex items-center gap-3">
        {/* Hardware & DB Status Pill */}
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#F0F5FA] border border-[#D3E3F4] text-xs">
          <div
            className={`w-2 h-2 rounded-full ${
              health?.status === "healthy"
                ? "bg-[#20A77A] ring-2 ring-[#20A77A]/20"
                : "bg-[#E7A84A]"
            }`}
          />
          <span className="text-[#243348] font-mono text-[11px] font-semibold">
            {isLoading ? "Checking..." : health?.status === "healthy" ? "Online" : "Degraded"}
          </span>
          <span className="text-[#D3E3F4]">|</span>
          <span className="text-[#243348] flex items-center gap-1.5 font-mono text-[11px]">
            <Cpu className={`w-3.5 h-3.5 ${isGPU ? "text-[#20A77A]" : "text-[#397FC5]"}`} />
            <span className={isGPU ? "text-[#16815E] font-semibold" : "text-[#697A90] font-medium"}>
              {deviceLabel}
            </span>
          </span>
          <span className="text-[#D3E3F4]">|</span>
          <span className="text-[#243348] flex items-center gap-1 font-mono text-[11px]">
            <Database className="w-3.5 h-3.5 text-[#397FC5]" />
            <span>MongoDB Atlas</span>
          </span>
        </div>

        {/* Start New Analysis Action Button */}
        {location.pathname !== "/analysis/new" && (
          <Link
            to="/analysis/new"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F07870] hover:bg-[#DB625A] text-white text-xs font-semibold shadow-coral transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Analysis</span>
          </Link>
        )}
      </div>
    </header>
  );
};
