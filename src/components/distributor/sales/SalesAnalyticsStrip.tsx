"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { SecondaryInvoice } from "@/types";
import { MOCK_VARIANTS, MOCK_PRODUCTS } from "@/lib/mockData";

interface SalesAnalyticsStripProps {
  invoices: SecondaryInvoice[];
  periodLabel: string;
}

export function SalesAnalyticsStrip({
  invoices,
  periodLabel,
}: SalesAnalyticsStripProps) {
  const [mounted, setMounted] = useState(false);
  const [trendMetric, setTrendMetric] = useState<"revenue" | "cases">("revenue");
  const [breakdownTab, setBreakdownTab] = useState<"category" | "route">(
    "category"
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Variant -> Category lookup directly from catalog master
  const variantCategoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of MOCK_VARIANTS) {
      const prod = MOCK_PRODUCTS.find((p) => p.Product_ID === v.Product_ID);
      if (prod?.Category) {
        map.set(v.Variant_ID, prod.Category);
      }
    }
    return map;
  }, []);

  // Chronological daily trend points
  const trendData = useMemo(() => {
    const byDate = new Map<
      string,
      { date: string; revenue: number; cases: number; invoiceCount: number }
    >();

    for (const inv of invoices) {
      const revenue = inv.Lines.reduce(
        (sum, l) => sum + (l.Line_Total_NPR || l.Cases * l.Unit_Price_NPR),
        0
      );
      const cases = inv.Lines.reduce((sum, l) => sum + l.Cases, 0);
      const existing = byDate.get(inv.Invoice_Date) || {
        date: inv.Invoice_Date,
        revenue: 0,
        cases: 0,
        invoiceCount: 0,
      };
      byDate.set(inv.Invoice_Date, {
        date: inv.Invoice_Date,
        revenue: existing.revenue + revenue,
        cases: existing.cases + cases,
        invoiceCount: existing.invoiceCount + 1,
      });
    }

    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) => {
        const d = new Date(item.date + "T00:00:00");
        const label = d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        return {
          ...item,
          label,
        };
      });
  }, [invoices]);

  // Horizontal Breakdown: By Category vs By Route
  const breakdownItems = useMemo(() => {
    const totals = new Map<string, { name: string; revenue: number; cases: number }>();
    let grandTotalRevenue = 0;

    if (breakdownTab === "category") {
      for (const inv of invoices) {
        for (const line of inv.Lines) {
          const cat = variantCategoryMap.get(line.Variant_ID) || "General FMCG";
          const lineRev = line.Line_Total_NPR || line.Cases * line.Unit_Price_NPR;
          grandTotalRevenue += lineRev;
          const prev = totals.get(cat) || { name: cat, revenue: 0, cases: 0 };
          totals.set(cat, {
            name: cat,
            revenue: prev.revenue + lineRev,
            cases: prev.cases + line.Cases,
          });
        }
      }
    } else {
      for (const inv of invoices) {
        const route = inv.Beat || "General Route";
        const invRev = inv.Lines.reduce(
          (sum, l) => sum + (l.Line_Total_NPR || l.Cases * l.Unit_Price_NPR),
          0
        );
        const invCases = inv.Lines.reduce((sum, l) => sum + l.Cases, 0);
        grandTotalRevenue += invRev;
        const prev = totals.get(route) || { name: route, revenue: 0, cases: 0 };
        totals.set(route, {
          name: route,
          revenue: prev.revenue + invRev,
          cases: prev.cases + invCases,
        });
      }
    }

    const sorted = Array.from(totals.values()).sort(
      (a, b) => b.revenue - a.revenue
    );

    const topItems = sorted.slice(0, 5);
    return topItems.map((item, idx) => ({
      ...item,
      percentage:
        grandTotalRevenue > 0
          ? Math.round((item.revenue / grandTotalRevenue) * 100)
          : 0,
      barColor:
        idx === 0
          ? "bg-[#162B4C]"
          : idx === 1
          ? "bg-[#22A2EA]"
          : idx === 2
          ? "bg-slate-600"
          : "bg-slate-400",
    }));
  }, [invoices, breakdownTab, variantCategoryMap]);

  const formatYAxis = (val: number) => {
    if (trendMetric === "cases") {
      return `${val} Cs`;
    }
    if (val >= 100000) return `Rs. ${(val / 100000).toFixed(1)}L`;
    if (val >= 1000) return `Rs. ${Math.round(val / 1000)}K`;
    return `Rs. ${val}`;
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const pt = payload[0]?.payload;
    if (!pt) return null;

    return (
      <div className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm text-xs space-y-1 min-w-[165px]">
        <div className="font-semibold text-slate-900 border-b border-slate-100 pb-1">
          {pt.date}
        </div>
        <div className="flex items-center justify-between gap-3 text-slate-600">
          <span>Revenue:</span>
          <span className="font-semibold tabular-nums text-slate-900">
            NPR {pt.revenue.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 text-slate-600">
          <span>Volume:</span>
          <span className="font-semibold tabular-nums text-slate-900">
            {pt.cases} Cases
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 text-slate-500 text-[11px]">
          <span>Invoices:</span>
          <span className="tabular-nums">{pt.invoiceCount}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left 8 Cols: Smooth Monochrome Area Chart */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between min-h-[268px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Sales Trend
            </h2>
            <p className="text-[11.5px] text-slate-500">
              Daily billing trajectory ({periodLabel})
            </p>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg text-[11px] font-medium text-slate-600 w-fit">
            <button
              type="button"
              onClick={() => setTrendMetric("revenue")}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                trendMetric === "revenue"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "hover:text-slate-900"
              }`}
            >
              Revenue (NPR)
            </button>
            <button
              type="button"
              onClick={() => setTrendMetric("cases")}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                trendMetric === "cases"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "hover:text-slate-900"
              }`}
            >
              Cases
            </button>
          </div>
        </div>

        <div className="h-[190px] w-full mt-1">
          {!mounted ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              Loading sales trend...
            </div>
          ) : trendData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
              No sales data recorded in this timeframe.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={trendData}
                margin={{ top: 8, right: 10, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="salesTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#162B4C" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#22A2EA" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="label"
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: "#E2E8F0" }}
                  minTickGap={24}
                />
                <YAxis
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatYAxis}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey={trendMetric}
                  stroke="#162B4C"
                  strokeWidth={2}
                  fill="url(#salesTrendFill)"
                  activeDot={{
                    r: 4,
                    fill: "#22A2EA",
                    stroke: "#FFFFFF",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Right 4 Cols: Horizontal Progress Bars Breakdown */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between min-h-[268px]">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Revenue Mix
              </h2>
              <p className="text-[11.5px] text-slate-500">
                {breakdownTab === "category"
                  ? "Share by product category"
                  : "Top performing routes"}
              </p>
            </div>

            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg text-[11px] font-medium text-slate-600 shrink-0">
              <button
                type="button"
                onClick={() => setBreakdownTab("category")}
                className={`px-2 py-1 rounded-md transition-colors ${
                  breakdownTab === "category"
                    ? "bg-white text-slate-900 font-semibold shadow-2xs"
                    : "hover:text-slate-900"
                }`}
              >
                Category
              </button>
              <button
                type="button"
                onClick={() => setBreakdownTab("route")}
                className={`px-2 py-1 rounded-md transition-colors ${
                  breakdownTab === "route"
                    ? "bg-white text-slate-900 font-semibold shadow-2xs"
                    : "hover:text-slate-900"
                }`}
              >
                Route
              </button>
            </div>
          </div>

          {/* Horizontal Progress Rows */}
          {breakdownItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No breakdown data available.
            </div>
          ) : (
            <div className="space-y-3">
              {breakdownItems.map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800 truncate">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-slate-500 text-[11px]">
                        NPR {item.revenue.toLocaleString()}
                      </span>
                      <span className="font-semibold text-slate-900 w-8 text-right">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.barColor}`}
                      style={{ width: `${Math.max(4, item.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {breakdownTab === "category"
              ? "Active catalog groups"
              : "Top 5 routes shown"}
          </span>
          <span className="font-medium text-slate-700 tabular-nums">
            {invoices.length} invoices
          </span>
        </div>
      </div>
    </div>
  );
}
