"use client";

import React, { useState, useEffect } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { BarChart3, TrendingUp, Layers, Info } from "lucide-react";
import { formatNPR, formatFMCGQuantity } from "@/lib/utils";
import { SalesComparisonData } from "@/types";

interface SalesComparisonChartProps {
  data: SalesComparisonData[];
}

export function SalesComparisonChart({ data }: SalesComparisonChartProps) {
  const [metric, setMetric] = useState<"value" | "cases">("value");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Format Y Axis ticks
  const formatYAxis = (val: number) => {
    if (metric === "value") {
      if (val >= 10000000) return `Rs. ${(val / 10000000).toFixed(1)}Cr`;
      if (val >= 100000) return `Rs. ${(val / 100000).toFixed(0)}L`;
      if (val >= 1000) return `Rs. ${(val / 1000).toFixed(0)}K`;
      return `Rs. ${val}`;
    }
    return `${val.toLocaleString()} Cs`;
  };

  // Custom Tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const primary = payload.find((p: any) => p.dataKey === (metric === "value" ? "primaryValue" : "primaryCases"))?.value || 0;
    const secondary = payload.find((p: any) => p.dataKey === (metric === "value" ? "secondaryValue" : "secondaryCases"))?.value || 0;
    const diff = primary - secondary;
    const absorptionRate = primary > 0 ? ((secondary / primary) * 100).toFixed(1) : "0";

    return (
      <div className="bg-white/95 backdrop-blur border border-gray-200 rounded-xl p-4 shadow-xl text-xs space-y-2 min-w-[220px]">
        <div className="font-bold text-gray-900 border-b border-gray-100 pb-1.5 flex items-center justify-between">
          <span>{label}</span>
          <span className="text-gray-400 font-normal">FMCG Audit</span>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-gray-600 font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
              Primary Sales (Dispatches):
            </span>
            <span className="font-bold text-gray-900">
              {metric === "value" ? formatNPR(primary) : `${primary.toLocaleString()} Cases`}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-gray-600 font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 inline-block" />
              Secondary Sales (Offtake):
            </span>
            <span className="font-bold text-gray-900">
              {metric === "value" ? formatNPR(secondary) : `${secondary.toLocaleString()} Cases`}
            </span>
          </div>
        </div>
        <div className="pt-2 border-t border-gray-100 flex items-center justify-between font-semibold">
          <span className="text-gray-500">Retail Sell-Through:</span>
          <span className={Number(absorptionRate) >= 90 ? "text-emerald-700" : Number(absorptionRate) < 70 ? "text-amber-700" : "text-blue-700"}>
            {absorptionRate}%
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-900">
                Primary Sales vs. Secondary Sales
              </h2>
              <p className="text-xs text-gray-500">
                Dispatches to Distributors (Primary) vs. Retailer Offtake (Secondary)
              </p>
            </div>
          </div>
        </div>

        {/* Metric Toggle */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-gray-100 p-1 rounded-xl border border-gray-200 text-xs">
          <button
            type="button"
            onClick={() => setMetric("value")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              metric === "value"
                ? "bg-white text-gray-900 shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Value (NPR)
          </button>
          <button
            type="button"
            onClick={() => setMetric("cases")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              metric === "cases"
                ? "bg-white text-gray-900 shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Volume (Cases)
          </button>
        </div>
      </div>

      {/* Quick FMCG Insight Banner */}
      <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3 flex items-start sm:items-center justify-between gap-3 text-xs text-emerald-900">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            <strong>Festive Inventory Absorption:</strong> High Dashain primary dispatches in September were heavily absorbed by retail sales in October/November with a 139% peak offtake index.
          </span>
        </div>
        <span className="hidden md:inline-block font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[11px] whitespace-nowrap">
          Dashain-Tihar Cycle
        </span>
      </div>

      {/* Chart Canvas */}
      <div className="h-72 sm:h-80 w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              barGap={6}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="period"
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#e2e8f0" }}
              />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatYAxis}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ paddingTop: "12px", fontSize: "12px" }}
                formatter={(val) => (
                  <span className="text-gray-700 font-medium">
                    {val === "primaryValue" || val === "primaryCases"
                      ? "Primary Sales (Company → Distributor)"
                      : "Secondary Sales (Distributor → Retailer)"}
                  </span>
                )}
              />
              <Bar
                name={metric === "value" ? "primaryValue" : "primaryCases"}
                dataKey={metric === "value" ? "primaryValue" : "primaryCases"}
                fill="#059669"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              />
              <Bar
                name={metric === "value" ? "secondaryValue" : "secondaryCases"}
                dataKey={metric === "value" ? "secondaryValue" : "secondaryCases"}
                fill="#4f46e5"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-400 text-xs">
            Loading sales comparison visualization...
          </div>
        )}
      </div>
    </div>
  );
}
