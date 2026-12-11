"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import type {
  CompanyReportsSummary,
  TransferSlaRow,
} from "@/lib/company-admin/reports";
import { TransferSlaChart } from "./ReportCharts";

interface TransfersSlaReportProps {
  data: TransferSlaRow[];
  summary: CompanyReportsSummary;
  agingDays: number;
}

const STATUS_STYLE: Record<string, string> = {
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  IN_TRANSIT: "bg-[#22A2EA]/10 text-[#162B4C] border-[#22A2EA]/30",
  PENDING: "bg-slate-100 text-slate-700 border-slate-200",
  COMPLETED_WITH_DISCREPANCY: "bg-rose-50 text-rose-700 border-rose-200",
  CANCELLED: "bg-slate-100 text-slate-500 border-slate-200",
};

function formatStatusLabel(status: string): string {
  return status.replaceAll("_", " ");
}

export function TransfersSlaReport({
  data,
  summary,
  agingDays,
}: TransfersSlaReportProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "aging" | "in_transit" | "completed" | "discrepancy"
  >("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((t) => {
      if (filter === "aging" && !t.isAging) return false;
      if (
        filter === "in_transit" &&
        t.status !== "IN_TRANSIT" &&
        t.status !== "PENDING"
      ) {
        return false;
      }
      if (filter === "completed" && t.status !== "COMPLETED") return false;
      if (
        filter === "discrepancy" &&
        t.status !== "COMPLETED_WITH_DISCREPANCY"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        t.transferNumber.toLowerCase().includes(q) ||
        t.fromWarehouseName.toLowerCase().includes(q) ||
        t.toWarehouseName.toLowerCase().includes(q)
      );
    });
  }, [data, search, filter]);

  return (
    <div className="space-y-4">
      <TransferSlaChart summary={summary} agingDays={agingDays} />

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transfer # or warehouse..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "aging", label: `Aging (≥ ${agingDays}d)` },
                { id: "in_transit", label: "In Transit" },
                { id: "completed", label: "Completed" },
                { id: "discrepancy", label: "Discrepancy" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  filter === opt.id
                    ? "bg-[#162B4C] text-white border-[#162B4C]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Transfer #</th>
                <th className="py-2.5 px-4">Route</th>
                <th className="py-2.5 px-4">Dispatched</th>
                <th className="py-2.5 px-4 text-right">Cases</th>
                <th className="py-2.5 px-4 text-right">Transit Days</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-slate-500 text-xs"
                  >
                    No transfers match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">
                      {t.transferNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {t.fromWarehouseName}{" "}
                      <span className="text-slate-400">→</span>{" "}
                      {t.toWarehouseName}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-slate-600">
                      {t.transferDate}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-900">
                      {t.totalCases.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium">
                      <span
                        className={
                          t.isAging ? "text-amber-600 font-semibold" : "text-slate-700"
                        }
                      >
                        {t.transitDays}d{t.isAging ? " (Aging)" : ""}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${STATUS_STYLE[t.status] ?? "bg-slate-100 text-slate-600 border-slate-200"}`}
                      >
                        {formatStatusLabel(t.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href="/company-admin/transfers"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#162B4C] hover:text-[#22A2EA] transition-colors"
                      >
                        View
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
