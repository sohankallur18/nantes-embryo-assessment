import React from "react";
import clsx from "clsx";

interface ProgressBarProps {
  progress: number;
  className?: string;
  variant?: "blue" | "coral" | "emerald";
  showLabel?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  className,
  variant = "coral",
  showLabel = false,
}) => {
  const clamped = Math.min(100, Math.max(0, progress));

  const variantBar = {
    coral: "bg-gradient-to-r from-[#F07870] to-[#DB625A]",
    blue: "bg-gradient-to-r from-[#397FC5] to-[#255C91]",
    emerald: "bg-gradient-to-r from-[#20A77A] to-[#16815E]",
  };

  return (
    <div className={clsx("w-full space-y-1", className)}>
      {showLabel && (
        <div className="flex justify-between text-xs font-semibold text-[#697A90]">
          <span>Progress</span>
          <span className="font-mono text-[#243348]">{clamped}%</span>
        </div>
      )}
      <div className="w-full h-2 rounded-full bg-[#E4EBF2] overflow-hidden">
        <div
          className={clsx("h-full transition-all duration-300 rounded-full", variantBar[variant])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
