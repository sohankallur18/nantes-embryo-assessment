import React from "react";
import clsx from "clsx";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "blue" | "coral" | "emerald" | "amber" | "rose" | "gray" | "cyan";
  size?: "sm" | "md";
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "blue",
  size = "md",
  className,
}) => {
  const variantStyles = {
    blue: "bg-[#DCEBFA] text-[#255C91] border-[#D3E3F4]",
    coral: "bg-[#FFF0ED] text-[#DB625A] border-[#F6D4CF]",
    emerald: "bg-[#E6F7F1] text-[#20A77A] border-[#B2EAD6]",
    amber: "bg-[#FEF5E7] text-[#D9822B] border-[#FBD9A5]",
    rose: "bg-[#FDF0F1] text-[#D9535D] border-[#F7C6CA]",
    gray: "bg-[#F0F5FA] text-[#697A90] border-[#E4EBF2]",
    cyan: "bg-[#E0F7FA] text-[#00838F] border-[#B2EBF2]",
  };

  const sizeStyles = {
    sm: "px-2 py-0.5 text-[10px] font-semibold tracking-wide",
    md: "px-2.5 py-1 text-xs font-semibold",
  };

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border font-mono select-none",
        variantStyles[variant] || variantStyles.blue,
        sizeStyles[size],
        className
      )}
    >
      {children}
    </span>
  );
};
