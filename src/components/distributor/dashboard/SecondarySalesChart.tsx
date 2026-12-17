"use client";

import React, { useState, useSyncExternalStore } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { formatNPR } from "@/lib/utils";
import type { DistributorDailyTrendPoint } from "@/lib/distributor/dashboard";

const DEFAULT_WEEKLY_TREND: DistributorDailyTrendPoint[] = [];

interface SecondarySalesChartProps {
  trendData?: DistributorDailyTrendPoint[];
}

export function SecondarySalesChart({
  trendData = DEFAULT_WEEKLY_TREND,
}: SecondarySalesChartProps) {
  const [metric, setMetric] = useState<"value" | "cases">("value");
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const totalSalesNPR = trendData.reduce((s, d) => s + d.secondarySalesNPR, 0);
  const totalCasesSold = trendData.reduce((s, d) => s + d.casesSold, 0);

  const formatYAxis = (val: number) => {
    if (metric === "value") {
      if (val >= 100000) return `Rs ${(val / 100000).toFixed(1)}L`;
      if (val >= 1000) return `Rs ${(val / 1000).toFixed(0)}K`;
      return `Rs ${val}`;
    }
    return `${val} Cs`;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-[38px] h-[38px] rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Secondary Sales &amp; Replenishment
            </h2>
            <p className="text-xs text-slate-500">
              7-day retailer billing vs. company POs &bull;{" "}
              <span className="font-medium text-slate-700 tabular-nums">
                {metric === "value" ? formatNPR(totalSalesNPR) : `${totalCasesSold} Cases`}
              </span>{" "}
              sold
            </p>
          </div>
        </div>

        <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMetric("value")}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              metric === "value"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            NPR Value
          </button>
          <button
            type="button"
            onClick={() => setMetric("cases")}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              metric === "cases"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Cases
          </button>
        </div>
      </div>

      <div className="h-[240px] w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={trendData}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="distSalesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="distReplenishGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.16} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatYAxis}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload.length) return null;
                  const salesVal = payload[0]?.value ?? 0;
                  const replenishVal = payload[1]?.value ?? 0;
                  return (
                    <div className="bg-white/95 backdrop-blur border border-slate-200 rounded-lg p-3 shadow-lg text-xs space-y-1.5 min-w-[190px]">
                      <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
                        {label}, 2026
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <span className="w-2 h-2 rounded-full bg-emerald-600" />
                          Retailer Sales:
                        </span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {metric === "value" ? formatNPR(Number(salesVal)) : `${salesVal} Cases`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <span className="w-2 h-2 rounded-full bg-indigo-600" />
                          Company POs:
                        </span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {metric === "value" ? formatNPR(Number(replenishVal)) : `${replenishVal} Cases`}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey={metric === "value" ? "secondarySalesNPR" : "casesSold"}
                stroke="#059669"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#distSalesGrad)"
              />
              <Area
                type="monotone"
                dataKey={metric === "value" ? "replenishmentNPR" : "casesOrdered"}
                stroke="#4f46e5"
                strokeWidth={1.75}
                strokeDasharray="4 4"
                fillOpacity={1}
                fill="url(#distReplenishGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full rounded-lg bg-slate-50 animate-pulse" />
        )}
      </div>

      <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-[11px] text-slate-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-emerald-600 rounded-full" />
            Secondary Sales (Retailers)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-indigo-600 rounded-full" />
            Primary Replenishment (POs)
          </span>
        </div>
        <span className="text-slate-500 font-medium">
          {totalSalesNPR > 0 ? "Last 7 days" : "No sales in the last 7 days"}
        </span>
      </div>
    </div>
  );
}
