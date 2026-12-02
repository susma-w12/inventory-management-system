"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PlatformKpiCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  subtitleColor?: "slate" | "red" | "amber" | "emerald" | "blue";
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
}

export function PlatformKpiCard({
  title,
  value,
  subtitle,
  subtitleColor = "slate",
  icon: Icon,
  iconColor = "text-slate-400",
}: PlatformKpiCardProps) {
  const subtitleColorClasses = {
    slate: "text-slate-500",
    red: "text-red-600 font-medium",
    amber: "text-amber-600 font-medium",
    emerald: "text-emerald-600 font-medium",
    blue: "text-sky-600 font-medium",
  };

  return (
    <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-4">
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] font-medium text-slate-500">{title}</span>
        <Icon className={cn("h-4 w-4", iconColor)} />
      </div>
      <div className="mt-1.5">
        <div className="text-xl font-semibold tracking-tight text-slate-900 leading-tight">
          {value}
        </div>
        <p className={cn("text-[11.5px] mt-1 leading-normal", subtitleColorClasses[subtitleColor])}>
          {subtitle}
        </p>
      </div>
    </Card>
  );
}
