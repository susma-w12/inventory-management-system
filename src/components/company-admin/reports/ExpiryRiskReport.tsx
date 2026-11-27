"use client";

import React, { useState } from "react";
import {
  ShieldAlert,
  Calendar,
  Warehouse,
  Download,
  AlertTriangle,
  Clock,
  Sparkles,
  Search,
  CheckCircle2,
  Tag,
} from "lucide-react";
import { ExpiryRiskItem } from "@/types";
import { formatFMCGQuantity, formatNepalDate, formatNPR } from "@/lib/utils";

interface ExpiryRiskReportProps {
  data: ExpiryRiskItem[];
  onExport: () => void;
  onPromoteAction: (item: ExpiryRiskItem) => void;
}

export function ExpiryRiskReport({
  data,
  onExport,
  onPromoteAction,
}: ExpiryRiskReportProps) {
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredData = data.filter((item) => {
    const matchesSearch =
      item.batchCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.variantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.skuCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.locationName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRisk =
      riskFilter === "all" || item.riskLevel === riskFilter;

    return matchesSearch && matchesRisk;
  });

  const totalRiskValue = filteredData.reduce(
    (acc, item) => acc + item.totalRiskValueNPR,
    0
  );
  const criticalCount = filteredData.filter((i) => i.riskLevel === "critical").length;

  return (
    <div className="space-y-6">
      {/* Top Banner Alert */}
      <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-rose-950">
              FEFO Expiry Enforcement Active (Nepal Food Safety Guidelines)
            </h3>
            <p className="text-xs text-rose-800/80 mt-0.5">
              Batches nearing expiry are prioritized for primary dispatches and promotional retailer schemes to eliminate inventory write-offs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-xs font-bold text-rose-700 shadow-xs">
            Total Exposure: {formatNPR(totalRiskValue)}
          </span>
          <button
            onClick={onExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden space-y-4">
        {/* Filter Controls */}
        <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search batch code, SKU, or warehouse..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50/70 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-gray-400"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            {[
              { id: "all", label: "All Batches" },
              { id: "critical", label: "Critical (< 30 Days)" },
              { id: "warning", label: "Watchlist (30-60 Days)" },
              { id: "safe", label: "Safe (> 60 Days)" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setRiskFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                  riskFilter === tab.id
                    ? "bg-rose-50 text-rose-800 border border-rose-200"
                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Expiry Risk Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/60 text-gray-500 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-semibold">Batch &amp; SKU</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Mfg / Expiry Date</th>
                <th className="py-3 px-4 font-semibold">Days Remaining</th>
                <th className="py-3 px-4 font-semibold">Stock at Risk</th>
                <th className="py-3 px-4 font-semibold">Value at Risk</th>
                <th className="py-3 px-4 font-semibold text-right">FEFO Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400 text-xs">
                    No batches found matching the selected risk filters.
                  </td>
                </tr>
              ) : (
                filteredData.map((item) => {
                  const isCritical = item.riskLevel === "critical";
                  const isWarning = item.riskLevel === "warning";

                  return (
                    <tr
                      key={item.batchId}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900">
                          {item.variantName}
                        </div>
                        <div className="text-[11px] text-gray-500 flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-gray-700 font-semibold bg-gray-100 px-1.5 py-0.5 rounded text-[10px]">
                            {item.batchCode}
                          </span>
                          <span>•</span>
                          <span className="font-mono text-gray-400">
                            {item.skuCode}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-gray-700 flex items-center gap-1.5">
                          <Warehouse className="w-3.5 h-3.5 text-gray-400" />
                          <span>{item.locationName}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-gray-900 font-medium">
                          Exp: {item.expiryDate}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          Mfg: {item.mfgDate}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isCritical ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-100 text-red-700 border border-red-300 animate-pulse">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {item.daysRemaining} Days Left
                          </span>
                        ) : isWarning ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                            <Clock className="w-3 h-3" />
                            {item.daysRemaining} Days Left
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            {item.daysRemaining} Days (Safe)
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-medium text-gray-800">
                        {formatFMCGQuantity(
                          item.quantityBase,
                          item.caseFactor,
                          item.caseUnit,
                          item.baseUnit
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-gray-900">
                          {formatNPR(item.totalRiskValueNPR)}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {formatNPR(item.unitTradePrice)} / {item.baseUnit}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onPromoteAction(item)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            isCritical
                              ? "bg-red-600 text-white hover:bg-red-700 shadow-xs"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          <Tag className="w-3.5 h-3.5" />
                          {isCritical ? "Liquidate / Promo" : "Prioritize FEFO"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
