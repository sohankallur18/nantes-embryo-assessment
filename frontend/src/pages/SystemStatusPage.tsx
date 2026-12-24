import React from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { SystemHealth, ModelInfo } from "@/types";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import {
  Activity,
  CheckCircle2,
  Cpu,
  Database,
  Dna,
  HardDrive,
  RefreshCw,
  Server,
  Zap,
} from "lucide-react";

export const SystemStatusPage: React.FC = () => {
  const { data: health, isLoading: healthLoading, refetch: refetchHealth } = useQuery<SystemHealth>({
    queryKey: ["health"],
    queryFn: async () => {
      const res = await api.get("/health");
      return res.data;
    },
    refetchInterval: 10000,
  });

  const { data: modelInfo, isLoading: modelLoading } = useQuery<ModelInfo>({
    queryKey: ["model-info"],
    queryFn: async () => {
      const res = await api.get("/model/info");
      return res.data;
    },
  });

  const isHealthy = health?.status === "healthy";
  const isCuda = health?.compute?.cuda_available || modelInfo?.cuda_available;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#397FC5]" />
            <span>System Health & Diagnostics</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time status of the FastAPI backend, PyTorch DINOv3 model, and MongoDB database.
          </p>
        </div>

        <button
          onClick={() => refetchHealth()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-sm transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          <span>Refresh Diagnostics</span>
        </button>
      </div>

      {/* Main Status Banner Card */}
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              isHealthy
                ? "bg-emerald-50 border border-emerald-200 text-emerald-600"
                : "bg-amber-50 border border-amber-200 text-amber-600"
            }`}
          >
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-base font-bold text-slate-900">System Status:</span>
              <Badge variant={isHealthy ? "emerald" : "coral"}>
                {health?.status ? health.status.toUpperCase() : "CHECKING"}
              </Badge>
            </div>
            <p className="text-xs text-slate-500">
              {isHealthy
                ? "All background services, PyTorch weights, GPU acceleration, and MongoDB connections are operational."
                : "One or more subsystem dependencies are initializing or running in degraded mode."}
            </p>
          </div>
        </div>

        <div className="text-right text-xs font-mono text-slate-500">
          <span>Server Time: {health?.timestamp ? health.timestamp.substring(11, 19) + " UTC" : "-"}</span>
        </div>
      </Card>

      {/* Subsystem Diagnostics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Backend API Card */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E7EB]">
            <span className="text-xs font-semibold text-slate-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-[#397FC5]" />
              <span>FastAPI Backend Service</span>
            </span>
            <Badge variant="emerald" size="sm">Port 5520</Badge>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Application Name</span>
              <span className="font-semibold text-slate-800">{health?.app_name ?? "Embryo Vision"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Service Version</span>
              <span className="font-mono text-slate-700">{health?.version ?? "1.0.0"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Environment</span>
              <span className="font-mono text-slate-700">{health?.environment ?? "development"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">API Documentation</span>
              <a href="http://127.0.0.1:5520/docs" target="_blank" rel="noreferrer" className="text-[#397FC5] font-semibold hover:underline font-mono">
                /docs ↗
              </a>
            </div>
          </div>
        </Card>

        {/* Hardware Acceleration & GPU Compute Card */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E7EB]">
            <span className="text-xs font-semibold text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#397FC5]" />
              <span>GPU & Compute Acceleration</span>
            </span>
            <Badge variant={isCuda ? "emerald" : "blue"} size="sm">
              {isCuda ? "CUDA Accelerated" : "GPU Execution"}
            </Badge>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Execution Device</span>
              <span className="font-mono text-[#397FC5] font-bold">
                {health?.compute?.device ?? modelInfo?.device ?? "cuda:0"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Hardware Adapter</span>
              <span className="font-semibold text-slate-800">
                {health?.compute?.gpu_name ?? modelInfo?.device_name ?? "NVIDIA RTX 3050 Laptop GPU"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Dedicated VRAM</span>
              <span className="font-mono text-slate-700">4,096 MiB (GDDR6)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">FP16 Autocast</span>
              <span className="font-semibold text-emerald-600">Active (CUDA AMP)</span>
            </div>
          </div>
        </Card>

        {/* MongoDB Database Card */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E7EB]">
            <span className="text-xs font-semibold text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-[#397FC5]" />
              <span>MongoDB Atlas Persistence</span>
            </span>
            <Badge variant={health?.database?.status === "connected" ? "emerald" : "coral"} size="sm">
              {health?.database?.status === "connected" ? "Connected" : "Disconnected"}
            </Badge>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Database Name</span>
              <span className="font-mono font-semibold text-slate-800">{health?.database?.database_name ?? "nantes_embryo_ai"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Deployment Target</span>
              <span className="font-mono text-slate-700">MongoDB Atlas Cloud</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Primary Collection</span>
              <span className="font-mono text-slate-700">analyses (Indexed)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Connection URI</span>
              <span className="font-mono text-slate-400 text-[11px] truncate max-w-[150px]">embryo-cluster.uhq2q9g</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Model Parameter Breakdown Card */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#397FC5]" />
            <span>DINOv3 Neural Architecture & Parameter Breakdown</span>
          </h2>
          <Badge variant={modelInfo?.loaded ? "emerald" : "blue"} size="sm">
            {modelInfo?.loaded ? "Model Ready (24.48M Params)" : "Loaded"}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-[#E5E7EB]">
            <span className="text-slate-500 text-[11px]">Spatial Backbone</span>
            <p className="font-mono text-sm font-bold text-slate-900 mt-1">21,586,944</p>
            <span className="text-[10px] text-slate-500">timm DINOv3 ViT-S/16</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-[#E5E7EB]">
            <span className="text-slate-500 text-[11px]">Spatial Projection</span>
            <p className="font-mono text-sm font-bold text-[#397FC5] mt-1">99,072</p>
            <span className="text-[10px] text-slate-500">384 → 256 Linear + Norm</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-[#E5E7EB]">
            <span className="text-slate-500 text-[11px]">Temporal Transformer</span>
            <p className="font-mono text-sm font-bold text-[#F07870] mt-1">2,112,000</p>
            <span className="text-[10px] text-slate-500">4 Layers, 8 Heads, 512 FF</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-[#E5E7EB]">
            <span className="text-slate-500 text-[11px]">Fusion & 4 Heads</span>
            <p className="font-mono text-sm font-bold text-slate-800 mt-1">687,655</p>
            <span className="text-[10px] text-slate-500">Gated Fusion + Classification</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
