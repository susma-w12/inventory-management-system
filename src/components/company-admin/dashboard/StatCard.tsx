"use client";

import React from "react";
import { Package, Truck, Inbox, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type StatCardIconName = "package" | "truck" | "inbox" | "alert-triangle";

const ICON_MAP: Record<StatCardIconName, React.ComponentType<{ className?: string }>> = {
  package: Package,
  truck: Truck,
  inbox: Inbox,
  "alert-triangle": AlertTriangle,
};

const ICON_CONTAINER_CLASSES: Record<StatCardIconName, string> = {
  package: "bg-slate-50 border-slate-200 text-slate-700",
  truck: "bg-sky-50 border-sky-200 text-sky-700",
  inbox: "bg-amber-50 border-amber-200 text-amber-700",
  "alert-triangle": "bg-rose-50 border-rose-200 text-rose-600",
};

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  subtitleColor?: "slate" | "red" | "amber" | "emerald";
  iconName: StatCardIconName;
  iconColor?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  subtitleColor = "slate",
  iconName,
  iconColor,
}: StatCardProps) {
  const Icon = ICON_MAP[iconName];
  const subtitleColorClasses = {
    slate: "text-slate-400",
    red: "text-red-600 font-medium",
    amber: "text-amber-600 font-medium",
    emerald: "text-emerald-600 font-medium",
  };

  return (
    <Card className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
      <div
        className={cn(
          "w-[38px] h-[38px] rounded-lg border flex items-center justify-center shrink-0",
          ICON_CONTAINER_CLASSES[iconName]
        )}
      >
        <Icon className={cn("w-4 h-4", iconColor)} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-slate-500 truncate">{title}</div>
        <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
          {value}
        </div>
        <div
          className={cn(
            "text-[11px] mt-0.5 tabular-nums truncate",
            subtitleColorClasses[subtitleColor]
          )}
        >
          {subtitle}
        </div>
      </div>
    </Card>
  );
}
