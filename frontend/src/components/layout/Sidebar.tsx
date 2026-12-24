import React from "react";
import { NavLink } from "react-router-dom";
import clsx from "clsx";
import {
  LayoutDashboard,
  UploadCloud,
  History,
  LineChart,
  Eye,
  Activity,
} from "lucide-react";

// Embryo-inspired minimal scientific vector symbol
const EmbryoVisionLogoIcon: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => (
  <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <circle cx="16" cy="16" r="13" stroke="#397FC5" strokeWidth="2.2" strokeDasharray="3 2" />
    <circle cx="16" cy="16" r="9" fill="#EDF5FD" stroke="#255C91" strokeWidth="1.8" />
    <circle cx="14" cy="14" r="3.5" fill="#F07870" />
    <circle cx="18" cy="17" r="2.2" fill="#397FC5" opacity="0.8" />
  </svg>
);

const navigation = [
  { name: "Overview", href: "/", icon: LayoutDashboard },
  { name: "New Analysis", href: "/analysis/new", icon: UploadCloud },
  { name: "Analysis History", href: "/history", icon: History },
  { name: "Model Performance", href: "/model-performance", icon: LineChart },
  { name: "Explainability", href: "/explainability", icon: Eye },
  { name: "System Status", href: "/system-status", icon: Activity },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 bg-white border-r border-[#E4EBF2] flex flex-col shrink-0 select-none shadow-sm">
      {/* Brand Header */}
      <div className="h-16 flex items-center gap-3 px-5 border-b border-[#E4EBF2]">
        <div className="w-10 h-10 rounded-xl bg-[#EDF5FD] border border-[#D3E3F4] flex items-center justify-center shrink-0">
          <EmbryoVisionLogoIcon className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-tight text-[#243348] flex items-center gap-1.5">
            Embryo Vision
          </h1>
          <p className="text-[10px] text-[#697A90] font-medium">Time-Lapse Assessment</p>
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold text-[#94A2B3] uppercase tracking-wider font-mono">
          Platform
        </div>
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all group",
                  isActive
                    ? "bg-[#FFF0ED] text-[#DB625A] font-semibold border border-[#F6D4CF] shadow-xs"
                    : "text-[#697A90] hover:text-[#243348] hover:bg-[#F0F5FA] border border-transparent"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={clsx(
                      "w-4 h-4 transition-colors",
                      isActive ? "text-[#F07870]" : "text-[#697A90] group-hover:text-[#243348]"
                    )}
                  />
                  <span>{item.name}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-[#E4EBF2] bg-[#F7FAFD]">
        <div className="px-3 py-2 text-center">
          <span className="text-[11px] font-bold text-[#243348] block">Embryo Vision Platform</span>
          <span className="text-[10px] text-[#94A2B3] block">Spatial-Temporal DINOv3</span>
        </div>
      </div>
    </aside>
  );
};
