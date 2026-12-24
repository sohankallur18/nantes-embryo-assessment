import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { AnalysisListItem, AnalysisListResponse } from "@/types";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import {
  ArrowRight,
  Download,
  FileCheck2,
  Filter,
  History,
  Layers,
  Search,
  Trash2,
} from "lucide-react";

export const HistoryPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const { data, isLoading } = useQuery<AnalysisListResponse>({
    queryKey: ["analyses", page, statusFilter, searchTerm],
    queryFn: async () => {
      const params: any = { page, page_size: 10 };
      if (statusFilter) params.status = statusFilter;
      if (searchTerm) params.search = searchTerm;
      const res = await api.get("/analyses", { params });
      return res.data;
    },
    refetchInterval: 15000,
  });

  const deleteMutation = useMutation({
    mutationFn: async (analysisId: string) => {
      await api.delete(`/analyses/${analysisId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analyses"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
    },
  });

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete analysis for "${name}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#243348] tracking-tight flex items-center gap-2">
            <History className="w-5 h-5 text-[#397FC5]" />
            <span>Analysis History</span>
          </h1>
          <p className="text-xs text-[#697A90] mt-1">
            Browse, inspect, and export previously evaluated embryo time-lapse sequences from the MongoDB registry.
          </p>
        </div>

        <Link
          to="/analysis/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F07870] hover:bg-[#DB625A] text-white font-semibold text-xs transition-all shadow-coral"
        >
          <span>Start New Analysis</span>
        </Link>
      </div>

      {/* Filters Bar */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2 flex-1 max-w-sm">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#94A2B3]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search by ID or filename..."
              className="w-full pl-9 pr-3 py-1.5 bg-[#F0F5FA] border border-[#D3E3F4] rounded-lg text-xs text-[#243348] placeholder-[#94A2B3] focus:outline-none focus:border-[#397FC5]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Filter className="w-3.5 h-3.5 text-[#697A90]" />
          <span className="text-[#697A90]">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-white border border-[#D3E3F4] rounded-lg text-xs text-[#243348] focus:outline-none focus:border-[#397FC5]"
          >
            <option value="">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="processing">Processing</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </Card>

      {/* Analyses Registry Table */}
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F0F5FA] text-[#697A90] font-mono text-[11px] border-b border-[#E4EBF2]">
              <tr>
                <th className="py-3 px-4 font-semibold">Embryo Label & ID</th>
                <th className="py-3 px-4 font-semibold">ICM Grade</th>
                <th className="py-3 px-4 font-semibold">TE Grade</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4EBF2]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#94A2B3]">
                    Loading assessment records...
                  </td>
                </tr>
              ) : !data?.items?.length ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#94A2B3]">
                    No analysis records found.
                  </td>
                </tr>
              ) : (
                data.items.map((row: AnalysisListItem) => {
                  const isDone = row.status === "completed";
                  const isProc = row.status === "processing" || row.status === "queued";

                  return (
                    <tr key={row.analysis_id} className="hover:bg-[#F0F5FA]/60 font-mono text-[11px]">
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#243348] block">
                          {row.filename}
                        </span>
                        <span className="text-[10px] text-[#94A2B3] block">
                          {row.analysis_id}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {row.icm_prediction ? (
                          <Badge variant={row.icm_prediction === "A" ? "emerald" : row.icm_prediction === "B" ? "amber" : "rose"} size="sm">
                            {row.icm_prediction}
                          </Badge>
                        ) : (
                          <span className="text-[#94A2B3]">-</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {row.te_prediction ? (
                          <Badge variant={row.te_prediction === "A" ? "emerald" : row.te_prediction === "B" ? "amber" : "rose"} size="sm">
                            {row.te_prediction}
                          </Badge>
                        ) : (
                          <span className="text-[#94A2B3]">-</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <Badge variant={isDone ? "emerald" : isProc ? "coral" : "rose"} size="sm">
                          {row.status.toUpperCase()}
                        </Badge>
                      </td>

                      <td className="py-3 px-4 text-[#697A90]">
                        {row.created_at ? new Date(row.created_at).toLocaleDateString() : "-"}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={isDone ? `/analysis/${row.analysis_id}/results` : `/analysis/${row.analysis_id}/processing`}
                            className="px-2.5 py-1 rounded bg-[#EDF5FD] hover:bg-[#DCEBFA] text-[#255C91] font-semibold transition-all"
                          >
                            {isDone ? "View Results" : "Track"}
                          </Link>
                          {isDone && (
                            <a
                              href={`http://127.0.0.1:5520/api/files/${row.analysis_id}/results_zip`}
                              download
                              title="Download Results ZIP"
                              className="p-1 rounded text-[#697A90] hover:text-[#397FC5]"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => handleDelete(row.analysis_id, row.filename)}
                            title="Delete Record"
                            className="p-1 rounded text-[#94A2B3] hover:text-[#D9535D]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
  );
};
