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
import { formatNPR } from "@/lib/utils";

export interface SalesDataPoint {
  period: string;
  month?: string;
  primaryValue: number;
  secondaryValue: number;
  primaryCases?: number;
  secondaryCases?: number;
  varianceRate?: number;
}

const DEFAULT_SALES_DATA: SalesDataPoint[] = [
  {
    period: "Jun 2026",
    month: "Jun",
    primaryValue: 1850000,
    secondaryValue: 1620000,
  },
  {
    period: "Jul 2026",
    month: "Jul",
    primaryValue: 2100000,
    secondaryValue: 1980000,
  },
  {
    period: "Aug 2026",
    month: "Aug",
    primaryValue: 2450000,
    secondaryValue: 2320000,
  },
  {
    period: "Sep 2026",
    month: "Sep",
    primaryValue: 4200000,
    secondaryValue: 2850000,
  },
  {
    period: "Oct 2026",
    month: "Oct",
    primaryValue: 3150000,
    secondaryValue: 4400000,
  },
  {
    period: "Nov 2026",
    month: "Nov",
    primaryValue: 1980000,
    secondaryValue: 2150000,
  },
];

interface SalesChartProps {
  data?: SalesDataPoint[];
}

export function SalesChart({ data = DEFAULT_SALES_DATA }: SalesChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const chartData = data.map((d) => ({
    ...d,
    month: d.month || d.period.split(" ")[0],
  }));

  const formatYAxis = (val: number) => {
    if (val >= 10000000) return `Rs. ${(val / 10000000).toFixed(1)}Cr`;
    if (val >= 100000) return `Rs. ${(val / 100000).toFixed(0)}L`;
    if (val >= 1000) return `Rs. ${(val / 1000).toFixed(0)}K`;
    return `Rs. ${val}`;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const primary = payload.find((p: any) => p.dataKey === "primaryValue")?.value || 0;
    const secondary = payload.find((p: any) => p.dataKey === "secondaryValue")?.value || 0;

    return (
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm text-xs space-y-1.5 min-w-[190px]">
        <p className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
          {chartData.find((d) => d.month === label)?.period ?? label}
        </p>
        <div className="space-y-1 text-slate-600">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#22A2EA]" />
              Primary:
            </span>
            <span className="font-semibold text-slate-900">{formatNPR(primary)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#162B4C]" />
              Secondary:
            </span>
            <span className="font-semibold text-slate-900">{formatNPR(secondary)}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-[310px] rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">
          Primary vs Secondary Sales (Last 6 Months)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Comparison of factory dispatches to distributors against retail market offtake
        </p>
      </div>

      <div className="h-[210px] w-full mt-2">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -14, bottom: 0 }}
              barGap={6}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="month"
                stroke="#64748B"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: "#E2E8F0" }}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatYAxis}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ paddingTop: "6px", fontSize: "12px" }}
                formatter={(val) => (
                  <span className="text-slate-700 font-medium text-xs">
                    {val === "primaryValue"
                      ? "Primary Sales (Factory → Distributor)"
                      : "Secondary Sales (Distributor → Retailer)"}
                  </span>
                )}
              />
              <Bar
                name="primaryValue"
                dataKey="primaryValue"
                fill="#22A2EA"
                radius={[4, 4, 0, 0]}
                maxBarSize={30}
              />
              <Bar
                name="secondaryValue"
                dataKey="secondaryValue"
                fill="#162B4C"
                radius={[4, 4, 0, 0]}
                maxBarSize={30}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            Loading sales chart...
          </div>
        )}
      </div>
    </div>
  );
}
