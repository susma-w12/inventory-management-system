import React from "react";
import { cn } from "@/lib/utils";

interface PlatformKpiCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  iconContainerClass?: string;
}

export function PlatformKpiCard({
  title,
  value,
  icon: Icon,
  iconContainerClass = "bg-slate-50 border-slate-200 text-slate-700",
}: PlatformKpiCardProps) {
  return (
    <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
      <div
        className={cn(
          "w-[38px] h-[38px] rounded-lg border flex items-center justify-center shrink-0",
          iconContainerClass
        )}
      >
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-slate-500 truncate">{title}</div>
        <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
          {value}
        </div>
      </div>
    </div>
  );
}
