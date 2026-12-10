"use client";

import React, { useState } from "react";
import { BarChart3, ShieldAlert, Calendar, Printer } from "lucide-react";
import { PrimarySecondaryReport } from "@/components/company-admin/reports/PrimarySecondaryReport";
import { ExpiryRiskReport } from "@/components/company-admin/reports/ExpiryRiskReport";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import type { DistributorPerformance, ExpiryRiskItem } from "@/types";

interface CompanyReportsClientProps {
  performanceData: DistributorPerformance[];
  expiryRiskData: ExpiryRiskItem[];
}

export function CompanyReportsClient({
  performanceData,
  expiryRiskData,
}: CompanyReportsClientProps) {
  const [activeTab, setActiveTab] = useState<"primary-secondary" | "expiry-risk">(
    "primary-secondary",
  );
  const [dateRange, setDateRange] = useState("current-mtd");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleExportCSV = (reportName: string) => {
    let headers: string[] = [];
    let rows: string[] = [];

    if (reportName === "Primary_vs_Secondary_Offtake") {
      headers = [
        "Distributor Code",
        "Distributor Name",
        "Region",
        "PAN/VAT",
        "Primary Cases",
        "Primary Value NPR",
        "Secondary Cases",
        "Secondary Value NPR",
        "Inventory Cases",
        "Sell-Through %",
        "Stock Cover Days",
        "Health Status",
      ];
      rows = performanceData.map((d) =>
        [
          `"${d.distributorCode}"`,
          `"${d.distributorName}"`,
          `"${d.region}"`,
          `"${d.panVat}"`,
          d.primaryCases,
          d.primaryValueNPR,
          d.secondaryCases,
          d.secondaryValueNPR,
          d.inventoryCases,
          d.sellThroughRate,
          d.stockCoverDays,
          `"${d.healthStatus}"`,
        ].join(","),
      );
    } else {
      headers = [
        "Batch Code",
        "SKU Code",
        "Product Variant",
        "Warehouse",
        "Mfg Date",
        "Expiry Date",
        "Days Remaining",
        "Quantity Base",
        "Risk Value NPR",
        "Risk Level",
      ];
      rows = expiryRiskData.map((item) =>
        [
          `"${item.batchCode}"`,
          `"${item.skuCode}"`,
          `"${item.variantName}"`,
          `"${item.locationName}"`,
          `"${item.mfgDate}"`,
          `"${item.expiryDate}"`,
          item.daysRemaining,
          item.quantityBase,
          item.totalRiskValueNPR,
          `"${item.riskLevel}"`,
        ].join(","),
      );
    }

    const filename = `${reportName}_${dateRange.toUpperCase()}.csv`;
    const csv = `${headers.join(",")}\n${rows.join("\n")}\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addToast({
      type: "success",
      title: "Report Exported Successfully",
      description: `${filename} has been generated and downloaded.`,
    });
  };

  const handlePromoteBatch = (item: ExpiryRiskItem) => {
    addToast({
      type: "info",
      title: `FEFO Priority Updated: ${item.batchCode}`,
      description: `${item.variantName} (${item.daysRemaining} days remaining) prioritized for upcoming primary dispatches and trade promo schemes.`,
    });
  };

  const criticalCount = expiryRiskData.filter(
    (item) => item.riskLevel === "critical",
  ).length;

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
              <option value="current-mtd">Current Month (MTD)</option>
              <option value="last-30d">Last 30 Days</option>
              <option value="last-90d">Last 90 Days</option>
              <option value="all-time">All Time Consolidated</option>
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
            {criticalCount} Critical
          </span>
          {activeTab === "expiry-risk" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-rose-600 rounded-full" />
          )}
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === "primary-secondary" ? (
        <PrimarySecondaryReport
          data={performanceData}
          onExport={() => handleExportCSV("Primary_vs_Secondary_Offtake")}
        />
      ) : (
        <ExpiryRiskReport
          data={expiryRiskData}
          onExport={() => handleExportCSV("Expiry_Risk_FEFO_Aging")}
          onPromoteAction={handlePromoteBatch}
        />
      )}

      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
