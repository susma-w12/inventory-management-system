"use client";

import React, { useMemo, useState } from "react";
import { Search, ShieldCheck } from "lucide-react";
import type {
  CompanyReportsSummary,
  DistributorPerformanceRow,
} from "@/lib/company-admin/reports";
import { PrimarySecondaryChart } from "./ReportCharts";
import { formatNPR } from "@/lib/utils";

interface PrimarySecondaryReportProps {
  data: DistributorPerformanceRow[];
  summary: CompanyReportsSummary;
}

const HEALTH_BADGE: Record<DistributorPerformanceRow["healthStatus"], string> = {
  Healthy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Watch: "bg-amber-50 text-amber-700 border-amber-200",
  Overstocked: "bg-rose-50 text-rose-700 border-rose-200",
  "No Activity": "bg-slate-100 text-slate-600 border-slate-200",
};

export function PrimarySecondaryReport({
  data,
  summary,
}: PrimarySecondaryReportProps) {
  const [search, setSearch] = useState("");
  const [healthFilter, setHealthFilter] = useState<
    "all" | DistributorPerformanceRow["healthStatus"]
  >("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((d) => {
      if (healthFilter !== "all" && d.healthStatus !== healthFilter) {
        return false;
      }
      if (!q) return true;
      return (
        d.distributorName.toLowerCase().includes(q) ||
        d.territory.toLowerCase().includes(q)
      );
    });
  }, [data, search, healthFilter]);

  return (
    <div className="space-y-4">
      <PrimarySecondaryChart data={data} summary={summary} />

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search distributor or territory..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "Healthy", "Watch", "Overstocked", "No Activity"] as const).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setHealthFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    healthFilter === status
                      ? "bg-[#162B4C] text-white border-[#162B4C]"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {status === "all" ? "All" : status}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Distributor</th>
                <th className="py-2.5 px-4">Territory</th>
                <th className="py-2.5 px-4 text-right">Primary (PO)</th>
                <th className="py-2.5 px-4 text-right">Secondary (Offtake)</th>
                <th className="py-2.5 px-4 text-right">Godown Stock</th>
                <th className="py-2.5 px-4 text-right">Sell-Through</th>
                <th className="py-2.5 px-4 text-right">Stock Cover</th>
                <th className="py-2.5 px-4">Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-slate-500 text-xs"
                  >
                    No distributors match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr
                    key={row.distributorId}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {row.distributorName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {row.territory}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className="font-medium text-slate-900">
                        {formatNPR(row.primaryValueNPR)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.primaryCases.toLocaleString()} cases
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className="font-medium text-[#162B4C]">
                        {formatNPR(row.secondaryValueNPR)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.secondaryCases.toLocaleString()} cases
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700 font-medium">
                      {row.inventoryCases.toLocaleString()} cases
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900">
                      {row.sellThroughRate}%
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                      {row.stockCoverDays} days
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${HEALTH_BADGE[row.healthStatus]}`}
                      >
                        {row.healthStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-200 flex items-center gap-2 text-[11px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-[#162B4C] shrink-0" />
          <span>
            Retailer Privacy Isolation enforced: secondary figures show
            aggregate confirmed distributor invoice totals only.
          </span>
        </div>
      </div>
    </div>
  );
}
