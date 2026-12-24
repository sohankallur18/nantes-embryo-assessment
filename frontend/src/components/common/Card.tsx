import React from "react";
import clsx from "clsx";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: "default" | "secondary" | "blue" | "coral" | "green" | "coral-soft" | "neutral";
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = "default",
  className,
  ...props
}) => {
  const variantStyles = {
    default: "bg-white border-[#E4EBF2] shadow-sm",
    secondary: "bg-[#F0F5FA] border-[#D3E3F4] shadow-none",
    blue: "bg-[#EDF5FD] border-[#D3E3F4] shadow-sm",
    coral: "bg-[#FFF1EF] border-[#F6D4CF] shadow-sm",
    green: "bg-[#E8F7EF] border-[#BFE8D0] shadow-sm text-[#19865B]",
    "coral-soft": "bg-[#FFF0ED] border-[#F4CFC9] shadow-sm text-[#D96B63]",
    neutral: "bg-[#F8FAFC] border-[#E2E8F0] shadow-sm text-[#475569]",
  };

  return (
    <div
      className={clsx(
        "rounded-xl border p-5 transition-all text-[#243348]",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
