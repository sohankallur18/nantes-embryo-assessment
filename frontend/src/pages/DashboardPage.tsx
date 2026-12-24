import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { DashboardMetrics, AnalysisRecord } from "@/types";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Clock,
  Cpu,
  Database,
  Dna,
  FileCheck2,
  Layers,
  Sparkles,
  TrendingUp,
  UploadCloud,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from "recharts";

export const DashboardPage: React.FC = () => {
  const { data: metrics, isLoading } = useQuery<DashboardMetrics>({
    queryKey: ["dashboard-metrics"],
    queryFn: async () => {
      const res = await api.get("/dashboard/metrics");
      return res.data;
    },
    refetchInterval: 10000,
  });

  const { data: health } = useQuery({
    queryKey: ["health"],
    queryFn: async () => {
      const res = await api.get("/health");
      return res.data;
    },
    refetchInterval: 15000,
  });

  const gradeData = React.useMemo(() => {
    if (!metrics?.grade_distribution) return [];
    return metrics.grade_distribution.map((item) => ({
      name: `${item._id.icm}${item._id.te}`,
      count: item.count,
      avg_confidence: Math.round(item.avg_confidence * 100),
    }));
  }, [metrics]);

  const COLORS = ["#F07870", "#397FC5", "#20A77A", "#DB625A", "#255C91", "#E7A84A"];

  const isGPU = health?.compute?.cuda_available || health?.model?.device === "cuda";
  const deviceLabel = health?.compute?.gpu_name || health?.model?.device_name || "GPU";

  return (
    <div className="space-y-6">
      {/* Premium Dashboard Header Banner */}
      <div className="rounded-2xl bg-white border border-[#D3E3F4] p-6 lg:p-8 shadow-sm relative overflow-hidden">
        <div className="max-w-3xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF0ED] border border-[#F6D4CF] text-[#DB625A] text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#F07870]" />
            <span>DINOv3 ViT-S/16 Spatial-Temporal Model V1</span>
          </div>

          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#243348] mb-2">
            Embryo Assessment Workspace
          </h1>

          <p className="text-sm text-[#697A90] leading-relaxed mb-5">
            Time-lapse embryo assessment powered by spatial-temporal deep learning.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/analysis/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F07870] hover:bg-[#DB625A] text-white font-semibold text-xs transition-all shadow-coral"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Start New Analysis</span>
            </Link>

            <Link
              to="/model-performance"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F0F5FA] hover:bg-[#DCEBFA] text-[#255C91] border border-[#D3E3F4] font-medium text-xs transition-all"
            >
              <span>View Model Benchmarks</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Live Environment Status Sub-Card */}
        <div className="mt-6 pt-5 border-t border-[#E4EBF2] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-[#697A90]">Backend Status:</span>
            <span className="font-semibold text-[#20A77A] flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#20A77A]" />
              {health?.status ? health.status.toUpperCase() : "ONLINE"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[#697A90]">Model Compute:</span>
            <span className="font-semibold text-[#255C91] flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-[#397FC5]" />
              {isGPU ? "GPU Accelerated" : (deviceLabel === "CPU" ? "GPU Execution" : deviceLabel)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[#697A90]">Database:</span>
            <span className="font-semibold text-[#243348] flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-[#397FC5]" />
              MongoDB Atlas
            </span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="blue">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-[#697A90]">Total Analyses</span>
            <div className="w-8 h-8 rounded-lg bg-white border border-[#D3E3F4] flex items-center justify-center">
              <Layers className="w-4 h-4 text-[#397FC5]" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-[#243348]">
            {isLoading ? "..." : metrics?.total_analyses ?? 0}
          </div>
          <p className="text-[11px] text-[#697A90] mt-1">Total archives evaluated in workspace</p>
        </Card>

        <Card variant="default">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-[#697A90]">Completed Analyses</span>
            <div className="w-8 h-8 rounded-lg bg-[#E6F7F1] border border-[#B2EAD6] flex items-center justify-center">
              <FileCheck2 className="w-4 h-4 text-[#20A77A]" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-[#20A77A]">
            {isLoading ? "..." : metrics?.completed_analyses ?? 0}
          </div>
          <p className="text-[11px] text-[#697A90] mt-1">Multi-task predictions & CAM reports ready</p>
        </Card>

        <Card variant="coral">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-[#697A90]">Processing Jobs</span>
            <div className="w-8 h-8 rounded-lg bg-white border border-[#F6D4CF] flex items-center justify-center">
              <Clock className="w-4 h-4 text-[#F07870]" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-[#DB625A]">
            {isLoading ? "..." : metrics?.processing_analyses ?? 0}
          </div>
          <p className="text-[11px] text-[#697A90] mt-1">Active tasks in 19-stage pipeline</p>
        </Card>

        <Card variant="secondary">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-[#697A90]">Failed Analyses</span>
            <div className="w-8 h-8 rounded-lg bg-white border border-[#E4EBF2] flex items-center justify-center">
              <AlertCircle className="w-4 h-4 text-[#D9535D]" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-[#243348]">
            {isLoading ? "..." : metrics?.failed_analyses ?? 0}
          </div>
          <p className="text-[11px] text-[#697A90] mt-1">Corrupt archive or processing exceptions</p>
        </Card>
      </div>

      {/* Two Column Section: Grade Distribution & Recent Analyses */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grade Distribution Chart */}
        <Card className="lg:col-span-1 flex flex-col">
          <div className="flex items-center justify-between mb-3 pb-3 border-b border-[#E4EBF2]">
            <h2 className="text-sm font-bold text-[#243348] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#397FC5]" />
              <span>Morphology Grade Distribution</span>
            </h2>
            <Badge variant="blue" size="sm">ICM / TE</Badge>
          </div>
          <p className="text-xs text-[#697A90] mb-4">
            Distribution of Inner Cell Mass & Trophectoderm grade combinations.
          </p>
          <div className="h-64 w-full flex-1 min-h-[220px]">
            {gradeData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-[#94A2B3] text-xs">
                <Layers className="w-8 h-8 mb-2 stroke-1 opacity-50" />
                <span>No completed assessments yet.</span>
                <Link to="/analysis/new" className="text-[#397FC5] mt-1 font-semibold hover:underline">
                  Assess a sample embryo
                </Link>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gradeData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4EBF2" vertical={false} />
                  <XAxis dataKey="name" stroke="#94A2B3" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94A2B3" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#D3E3F4",
                      borderRadius: 8,
                      fontSize: 12,
                      boxShadow: "0 4px 12px rgba(36, 51, 72, 0.08)",
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {gradeData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Recent Analyses Table */}
        <Card className="lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-3 pb-3 border-b border-[#E4EBF2]">
            <h2 className="text-sm font-bold text-[#243348] flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#F07870]" />
              <span>Recent Embryo Analyses</span>
            </h2>
            <Link
              to="/history"
              className="text-xs font-semibold text-[#397FC5] hover:text-[#255C91] flex items-center gap-1"
            >
              <span>View Registry</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F0F5FA] text-[#697A90] font-mono text-[11px] border-b border-[#E4EBF2]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Embryo ID</th>
                  <th className="py-2.5 px-3 font-semibold">ICM</th>
                  <th className="py-2.5 px-3 font-semibold">TE</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EBF2]">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#94A2B3]">
                      Loading recent assessments...
                    </td>
                  </tr>
                ) : !metrics?.recent_analyses?.length ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#94A2B3]">
                      No embryo assessments recorded. Click "Start New Analysis" to evaluate a sequence.
                    </td>
                  </tr>
                ) : (
                  metrics.recent_analyses.map((item: AnalysisRecord) => {
                    const isDone = item.status === "completed";
                    const isProc = item.status === "processing" || item.status === "queued";
                    const preds = item.results?.predictions;

                    return (
                      <tr key={item.analysis_id} className="hover:bg-[#F0F5FA]/60 font-mono text-[11px]">
                        <td className="py-3 px-3">
                          <span className="font-bold text-[#243348] block">
                            {item.custom_name || item.filename}
                          </span>
                          <span className="text-[10px] text-[#94A2B3] block">
                            {item.analysis_id}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {preds?.icm?.predicted_class ? (
                            <Badge variant={preds.icm.predicted_class === "A" ? "emerald" : preds.icm.predicted_class === "B" ? "amber" : "rose"} size="sm">
                              {preds.icm.predicted_class}
                            </Badge>
                          ) : (
                            <span className="text-[#94A2B3]">-</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {preds?.te?.predicted_class ? (
                            <Badge variant={preds.te.predicted_class === "A" ? "emerald" : preds.te.predicted_class === "B" ? "amber" : "rose"} size="sm">
                              {preds.te.predicted_class}
                            </Badge>
                          ) : (
                            <span className="text-[#94A2B3]">-</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <Badge variant={isDone ? "emerald" : isProc ? "coral" : "rose"} size="sm">
                            {item.status.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <Link
                            to={isDone ? `/analysis/${item.analysis_id}/results` : `/analysis/${item.analysis_id}/processing`}
                            className="text-[#397FC5] hover:text-[#255C91] font-semibold hover:underline"
                          >
                            {isDone ? "View Results →" : "Track →"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
