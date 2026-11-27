"use client";

import React, { useState } from "react";
import {
  BarChart3,
  ShieldAlert,
  Calendar,
  Download,
  Printer,
  Sparkles,
  Layers,
  TrendingUp,
} from "lucide-react";
import {
  MOCK_DISTRIBUTOR_PERFORMANCE,
  MOCK_EXPIRY_RISK_ITEMS,
} from "@/lib/mockData";
import { PrimarySecondaryReport } from "@/components/company-admin/reports/PrimarySecondaryReport";
import { ExpiryRiskReport } from "@/components/company-admin/reports/ExpiryRiskReport";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { ExpiryRiskItem } from "@/types";

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<"primary-secondary" | "expiry-risk">(
    "primary-secondary"
  );
  const [dateRange, setDateRange] = useState("nov-2026");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleExportCSV = (reportName: string) => {
    addToast({
      type: "success",
      title: "Report Exported Successfully",
      description: `${reportName}_${dateRange.toUpperCase()}.csv has been generated and downloaded.`,
    });
  };

  const handlePromoteBatch = (item: ExpiryRiskItem) => {
    addToast({
      type: "info",
      title: `FEFO Priority Updated: ${item.batchCode}`,
      description: `${item.variantName} (${item.daysRemaining} days remaining) prioritized for upcoming primary dispatches and trade promo schemes.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 border border-indigo-200">
              Executive FMCG Analytics
            </span>
            <span className="text-xs text-gray-400">
              Multi-Node Stock Intelligence
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Inventory &amp; Sales Reports
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Audit primary pipeline absorption against retail sales offtake and monitor batch expiration liabilities.
          </p>
        </div>

        {/* Global Date Range & Print */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-3 py-2 rounded-xl text-xs shadow-xs">
            <Calendar className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="bg-transparent font-medium text-gray-700 focus:outline-none cursor-pointer"
            >
              <option value="nov-2026">November 2026 (MTD)</option>
              <option value="oct-2026">October 2026 (Festive Offtake)</option>
              <option value="sep-2026">September 2026 (Dashain Peak)</option>
              <option value="q3-2026">Q3 2026 Consolidated</option>
            </select>
          </div>

          <button
            onClick={() => window.print()}
            className="p-2 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 shadow-xs transition-colors"
            title="Print Report"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Tab Switcher */}
      <div className="border-b border-gray-200 flex items-center gap-6 text-xs sm:text-sm">
        <button
          onClick={() => setActiveTab("primary-secondary")}
          className={`pb-3 font-semibold transition-all flex items-center gap-2 relative ${
            activeTab === "primary-secondary"
              ? "text-emerald-700 font-bold"
              : "text-gray-500 hover:text-gray-900"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Primary vs. Secondary Offtake
          {activeTab === "primary-secondary" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("expiry-risk")}
          className={`pb-3 font-semibold transition-all flex items-center gap-2 relative ${
            activeTab === "expiry-risk"
              ? "text-rose-700 font-bold"
              : "text-gray-500 hover:text-gray-900"
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Expiry Risk &amp; FEFO Aging
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-100 text-rose-800 font-bold">
            1 Critical
          </span>
          {activeTab === "expiry-risk" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-rose-600 rounded-full" />
          )}
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === "primary-secondary" ? (
        <PrimarySecondaryReport
          data={MOCK_DISTRIBUTOR_PERFORMANCE}
          onExport={() => handleExportCSV("Primary_vs_Secondary_Offtake")}
        />
      ) : (
        <ExpiryRiskReport
          data={MOCK_EXPIRY_RISK_ITEMS}
          onExport={() => handleExportCSV("Expiry_Risk_FEFO_Aging")}
          onPromoteAction={handlePromoteBatch}
        />
      )}

      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
