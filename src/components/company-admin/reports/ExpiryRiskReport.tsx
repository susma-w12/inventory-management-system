"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import type {
  CompanyReportsSummary,
  ExpiryRiskRow,
} from "@/lib/company-admin/reports";
import { ExpiryExposureChart } from "./ReportCharts";
import { formatNPR } from "@/lib/utils";

interface ExpiryRiskReportProps {
  data: ExpiryRiskRow[];
  summary: CompanyReportsSummary;
  criticalDays: number;
  warningDays: number;
}

const RISK_BADGE: Record<ExpiryRiskRow["riskLevel"], string> = {
  critical: "bg-rose-50 text-rose-700 border-rose-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  safe: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export function ExpiryRiskReport({
  data,
  summary,
  criticalDays,
  warningDays,
}: ExpiryRiskReportProps) {
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState<
    "all" | ExpiryRiskRow["riskLevel"]
  >("all");
  const [nodeFilter, setNodeFilter] = useState<
    "all" | "COMPANY" | "DISTRIBUTOR"
  >("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((item) => {
      if (riskFilter !== "all" && item.riskLevel !== riskFilter) return false;
      if (nodeFilter !== "all" && item.warehouseType !== nodeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.productName.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.batchNumber.toLowerCase().includes(q) ||
        item.warehouseName.toLowerCase().includes(q)
      );
    });
  }, [data, search, riskFilter, nodeFilter]);

  return (
    <div className="space-y-4">
      <ExpiryExposureChart
        summary={summary}
        criticalDays={criticalDays}
        warningDays={warningDays}
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product, SKU, batch, or node..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              {(["all", "critical", "warning", "safe"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setRiskFilter(lvl)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border capitalize transition-colors ${
                    riskFilter === lvl
                      ? "bg-[#162B4C] text-white border-[#162B4C]"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {lvl === "all" ? "All Risk" : lvl}
                </button>
              ))}
            </div>

            <select
              value={nodeFilter}
              onChange={(e) =>
                setNodeFilter(
                  e.target.value as "all" | "COMPANY" | "DISTRIBUTOR",
                )
              }
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400"
            >
              <option value="all">All Nodes</option>
              <option value="COMPANY">Company Warehouses</option>
              <option value="DISTRIBUTOR">Distributor Godowns</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Product & SKU</th>
                <th className="py-2.5 px-4">Batch</th>
                <th className="py-2.5 px-4">Location</th>
                <th className="py-2.5 px-4">Expiry Date</th>
                <th className="py-2.5 px-4 text-right">Days Left</th>
                <th className="py-2.5 px-4 text-right">Cases</th>
                <th className="py-2.5 px-4 text-right">Value (NPR)</th>
                <th className="py-2.5 px-4">Risk</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-slate-500 text-xs"
                  >
                    No batches match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {item.productName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {item.sku}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {item.batchNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800">{item.warehouseName}</div>
                      <div className="text-[11px] text-slate-400">
                        {item.warehouseType === "COMPANY"
                          ? "Company Warehouse"
                          : "Distributor Godown"}
                      </div>
                    </td>
                    <td className="py-3 px-4 tabular-nums text-slate-700">
                      {item.expiryDate}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium">
                      <span
                        className={
                          item.daysRemaining <= criticalDays
                            ? "text-rose-600"
                            : item.daysRemaining <= warningDays
                              ? "text-amber-600"
                              : "text-slate-700"
                        }
                      >
                        {item.daysRemaining <= 0
                          ? "Expired"
                          : `${item.daysRemaining}d`}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                      {item.qtyCases.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-900">
                      {formatNPR(item.valueNPR)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border capitalize ${RISK_BADGE[item.riskLevel]}`}
                      >
                        {item.riskLevel}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href="/company-admin/inventory"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#162B4C] hover:text-[#22A2EA] transition-colors"
                      >
                        Inspect
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
