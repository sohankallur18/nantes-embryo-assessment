import React from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { ResearchMetrics } from "@/types";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import {
  Activity,
  Cpu,
  Layers,
  LineChart,
  Sparkles,
} from "lucide-react";
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from "recharts";

export const ModelPerformancePage: React.FC = () => {
  const { data: metrics, isLoading } = useQuery<ResearchMetrics>({
    queryKey: ["research-metrics"],
    queryFn: async () => {
      const res = await api.get("/model/metrics");
      return res.data;
    },
  });

  const trainingHistory = metrics?.training_history || [];
  const completedEpochs = trainingHistory.length || 25;
  const maxEpochs = 25;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-[#243348] tracking-tight flex items-center gap-2">
          <LineChart className="w-5 h-5 text-[#397FC5]" />
          <span>DINOv3 Model Evaluation & Research Benchmarks</span>
        </h1>
        <p className="text-xs text-[#697A90] mt-1">
          Model training history, loss convergence curves, and validation trajectories for the 25-epoch spatial-temporal architecture.
        </p>
      </div>

      {/* Model Spec Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="blue">
          <span className="text-xs text-[#697A90] font-medium">Spatial Backbone</span>
          <p className="font-mono text-base font-bold text-[#243348] mt-1">DINOv3 ViT-S/16</p>
          <span className="text-[11px] text-[#255C91]">384 native dim → 256 projected</span>
        </Card>
        <Card variant="secondary">
          <span className="text-xs text-[#697A90] font-medium">Temporal Architecture</span>
          <p className="font-mono text-base font-bold text-[#243348] mt-1">Transformer Encoder</p>
          <span className="text-[11px] text-[#397FC5]">4 Layers, 8 Attention Heads</span>
        </Card>
        <Card variant="coral">
          <span className="text-xs text-[#697A90] font-medium">Model Parameters</span>
          <p className="font-mono text-base font-bold text-[#243348] mt-1">24,485,671</p>
          <span className="text-[11px] text-[#DB625A]">Frozen backbone + trainable heads</span>
        </Card>
        <Card variant="default">
          <span className="text-xs text-[#697A90] font-medium">Input Sequence</span>
          <p className="font-mono text-base font-bold text-[#243348] mt-1">64 Frames × 256²</p>
          <span className="text-[11px] text-[#20A77A]">Time-aware uniform sampling</span>
        </Card>
      </div>

      {/* Training History Interactive Curve */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4EBF2]">
          <div>
            <h2 className="text-sm font-semibold text-[#243348] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#397FC5]" />
              <span>Training Loss & Validation Trajectory</span>
            </h2>
            <p className="text-[11px] text-[#697A90] mt-0.5">
              Convergence curves across all {completedEpochs} recorded training epochs (out of {maxEpochs} configured max epochs).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">25 Max Epochs</Badge>
            <Badge variant="emerald" size="sm">{completedEpochs} / 25 Epochs Completed</Badge>
          </div>
        </div>

        {isLoading ? (
          <div className="h-72 flex items-center justify-center text-xs text-[#697A90]">
            Loading training convergence curves...
          </div>
        ) : trainingHistory.length === 0 ? (
          <div className="h-72 flex flex-col items-center justify-center text-xs text-[#697A90]">
            <Activity className="w-8 h-8 text-[#94A2B3] mb-2" />
            <span>No training history records found in research assets.</span>
          </div>
        ) : (
          <div className="h-80 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsLineChart
                data={trainingHistory}
                margin={{ top: 10, right: 25, left: -10, bottom: 15 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4EBF2" vertical={false} />
                <XAxis
                  dataKey="epoch"
                  stroke="#94A2B3"
                  fontSize={11}
                  tickLine={false}
                  domain={[1, 25]}
                  label={{
                    value: "Training Epoch (1 to 25)",
                    fill: "#697A90",
                    fontSize: 11,
                    position: "insideBottom",
                    offset: -8,
                  }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#94A2B3"
                  fontSize={11}
                  tickLine={false}
                  domain={[0, 2.0]}
                  label={{
                    value: "Total Loss",
                    angle: -90,
                    position: "insideLeft",
                    fill: "#697A90",
                    fontSize: 11,
                    offset: 15,
                  }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#94A2B3"
                  fontSize={11}
                  tickLine={false}
                  domain={[0, 1.0]}
                  label={{
                    value: "Grading Macro-F1",
                    angle: 90,
                    position: "insideRight",
                    fill: "#20A77A",
                    fontSize: 11,
                    offset: 15,
                  }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#D3E3F4",
                    borderRadius: 8,
                    fontSize: 12,
                    boxShadow: "0 4px 12px rgba(36, 51, 72, 0.08)",
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
                  iconType="circle"
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="train_total_loss"
                  name="Train Total Loss"
                  stroke="#F07870"
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: "#F07870" }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="val_total_loss"
                  name="Val Total Loss"
                  stroke="#397FC5"
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: "#397FC5" }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="val_grading_macro_f1"
                  name="Val Grading Macro-F1"
                  stroke="#20A77A"
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: "#20A77A" }}
                  activeDot={{ r: 5 }}
                />
              </RechartsLineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
};
