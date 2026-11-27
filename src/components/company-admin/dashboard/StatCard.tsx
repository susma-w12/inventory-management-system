"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  subtitleColor?: "slate" | "red" | "amber" | "emerald";
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  subtitleColor = "slate",
  icon: Icon,
  iconColor = "text-slate-400",
}: StatCardProps) {
  const subtitleColorClasses = {
    slate: "text-slate-500",
    red: "text-red-600 font-medium",
    amber: "text-amber-600 font-medium",
    emerald: "text-emerald-600 font-medium",
  };

  return (
    <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-slate-500">{title}</span>
        <Icon className={cn("h-4 w-4", iconColor)} />
      </div>
      <div className="mt-1">
        <div className="text-lg font-semibold tracking-tight text-slate-900 leading-tight">
          {value}
        </div>
        <p className={cn("text-[12px] mt-1 leading-normal", subtitleColorClasses[subtitleColor])}>
          {subtitle}
        </p>
      </div>
    </Card>
  );
}
