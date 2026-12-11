"use client";

import React, { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  Calendar,
  Download,
  PackageCheck,
  Printer,
  TrendingUp,
  Warehouse,
} from "lucide-react";
import type {
  CompanyReportsSnapshot,
  ReportRange,
} from "@/lib/company-admin/reports";
import { formatNPR } from "@/lib/utils";
import { ToastContainer, type ToastMessage } from "@/components/ui/Toast";
import { PrimarySecondaryReport } from "./PrimarySecondaryReport";
import { ExpiryRiskReport } from "./ExpiryRiskReport";
import { TransfersSlaReport } from "./TransfersSlaReport";
import { WarehouseStockReport } from "./WarehouseStockReport";

type ReportTab =
  | "primary-secondary"
  | "expiry-risk"
  | "transfers-sla"
  | "warehouse-stock";

interface CompanyReportsClientProps {
  snapshot: CompanyReportsSnapshot;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? "" : String(value);
  return `"${str.replaceAll('"', '""')}"`;
}

export function CompanyReportsClient({ snapshot }: CompanyReportsClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<ReportTab>("primary-secondary");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const { summary, settings } = snapshot;

  const pushToast = (
    title: string,
    message: string,
    type: ToastMessage["type"] = "success",
  ) => {
    setToasts((prev) => [
      ...prev,
      { id: Date.now().toString(), title, message, type },
    ]);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleRangeChange = (nextRange: ReportRange) => {
    startTransition(() => {
      router.push(`${pathname}?range=${nextRange}`);
    });
  };

  const handleExportCsv = () => {
    let headers: string[] = [];
    let rows: Array<Array<string | number | null>> = [];
    let filename = `nexora_report_${snapshot.range}.csv`;

    if (activeTab === "primary-secondary") {
      headers = [
        "Distributor",
        "Territory",
        "Primary Cases",
        "Primary Value (NPR)",
        "Secondary Cases",
        "Secondary Value (NPR)",
        "Godown Stock (Cases)",
        "Sell-Through (%)",
        "Stock Cover (Days)",
        "Health Status",
      ];
      rows = snapshot.distributorPerformance.map((d) => [
        d.distributorName,
        d.territory,
        d.primaryCases,
        d.primaryValueNPR,
        d.secondaryCases,
        d.secondaryValueNPR,
        d.inventoryCases,
        d.sellThroughRate,
        d.stockCoverDays,
        d.healthStatus,
      ]);
      filename = `primary_vs_secondary_${snapshot.range}.csv`;
    } else if (activeTab === "expiry-risk") {
      headers = [
        "Product",
        "SKU",
        "Warehouse / Node",
        "Node Type",
        "Batch Code",
        "Expiry Date",
        "Days Remaining",
        "Qty (Cases)",
        "Value (NPR)",
        "Risk Level",
      ];
      rows = snapshot.expiryRiskItems.map((e) => [
        e.productName,
        e.sku,
        e.warehouseName,
        e.warehouseType,
        e.batchNumber,
        e.expiryDate,
        e.daysRemaining,
        e.qtyCases,
        e.valueNPR,
        e.riskLevel,
      ]);
      filename = `expiry_risk_batches.csv`;
    } else if (activeTab === "transfers-sla") {
      headers = [
        "Transfer Number",
        "From Warehouse",
        "To Warehouse",
        "Dispatched Date",
        "Completed Date",
        "Transit Days",
        "Total Cases",
        "Status",
        "Aging Flag",
      ];
      rows = snapshot.transfersSla.map((t) => [
        t.transferNumber,
        t.fromWarehouseName,
        t.toWarehouseName,
        t.transferDate,
        t.completedAt,
        t.transitDays,
        t.totalCases,
        t.status,
        t.isAging ? "AGING" : "OK",
      ]);
      filename = `transfers_sla_${snapshot.range}.csv`;
    } else {
      headers = [
        "Warehouse",
        "Code",
        "Active SKUs",
        "Available Cases",
        "Utilization (%)",
        "Stock Value (NPR)",
      ];
      rows = snapshot.warehouseSummaries.map((w) => [
        w.name,
        w.code,
        w.skuCount,
        w.totalCases,
        w.utilizationPct,
        w.stockValueNPR,
      ]);
      filename = `warehouse_valuation.csv`;
    }

    const csv = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((r) => r.map(escapeCsvCell).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    pushToast("Export Ready", `Downloaded ${filename}`, "success");
  };

  const tabs: Array<{
    id: ReportTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }> = [
    {
      id: "primary-secondary",
      label: "Primary vs. Secondary",
      icon: TrendingUp,
    },
    {
      id: "expiry-risk",
      label: "Expiry & Batch Risk",
      icon: AlertTriangle,
      badge:
        summary.criticalBatchCount > 0
          ? `${summary.criticalBatchCount}`
          : undefined,
    },
    {
      id: "transfers-sla",
      label: "Transfers & SLA",
      icon: ArrowLeftRight,
      badge:
        summary.agingTransferCount > 0
          ? `${summary.agingTransferCount}`
          : undefined,
    },
    {
      id: "warehouse-stock",
      label: "Warehouse Stock",
      icon: Warehouse,
      badge:
        summary.lowStockSkuCount > 0
          ? `${summary.lowStockSkuCount}`
          : undefined,
    },
  ];

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#162B4C] leading-tight">
            Reports
          </h1>
          <p className="text-[12px] font-normal text-[#64748B] mt-0.5">
            Primary vs. secondary offtake, batch expiry risk, transfer SLA, and
            warehouse valuation ({snapshot.rangeLabel})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Report date range"
              value={snapshot.range}
              disabled={isPending}
              onChange={(e) => handleRangeChange(e.target.value as ReportRange)}
              className="pl-8 pr-7 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 disabled:opacity-60"
            >
              <option value="mtd">Month to Date</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="all">All Time</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#162B4C] hover:bg-[#0F1D33] text-white rounded-lg transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* 4-Card Compact Horizontal KPI Row (StatCard style) */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transition-opacity ${
          isPending ? "opacity-60" : "opacity-100"
        }`}
      >
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg border border-slate-200 bg-slate-50 text-[#162B4C] flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">
              Primary Sales (PO)
            </p>
            <p className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5 truncate">
              {formatNPR(summary.primaryValueNPR)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate">
              {summary.primaryCases.toLocaleString()} cases billed
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg border border-[#22A2EA]/30 bg-[#22A2EA]/10 text-[#162B4C] flex items-center justify-center shrink-0">
            <PackageCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">
              Secondary Offtake
            </p>
            <p className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5 truncate">
              {formatNPR(summary.secondaryValueNPR)}
            </p>
            <p className="text-[11px] text-[#162B4C] font-medium mt-0.5 tabular-nums truncate">
              {summary.sellThroughRate}% sell-through ({summary.secondaryCases.toLocaleString()}{" "}
              cases)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg border border-rose-200 bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">
              Expiry Exposure
            </p>
            <p className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5 truncate">
              {formatNPR(summary.expiryExposureNPR)}
            </p>
            <p className="text-[11px] text-rose-600 mt-0.5 tabular-nums truncate">
              {summary.criticalBatchCount} critical · {summary.warningBatchCount}{" "}
              warning
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg border border-amber-200 bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <ArrowLeftRight className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">
              Stock & Transfer SLA
            </p>
            <p className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5 truncate">
              {formatNPR(summary.warehouseStockValueNPR)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate">
              {summary.agingTransferCount} aging transfers ·{" "}
              {summary.lowStockSkuCount} low-stock SKUs
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-1 overflow-x-auto print:hidden">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                isActive
                  ? "border-[#162B4C] text-[#162B4C] bg-[#22A2EA]/5"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-full tabular-nums ${
                    isActive
                      ? "bg-[#162B4C] text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Report Content */}
      <div className={isPending ? "opacity-60 pointer-events-none" : ""}>
        {activeTab === "primary-secondary" && (
          <PrimarySecondaryReport
            data={snapshot.distributorPerformance}
            summary={summary}
          />
        )}

        {activeTab === "expiry-risk" && (
          <ExpiryRiskReport
            data={snapshot.expiryRiskItems}
            summary={summary}
            criticalDays={settings.expiryCriticalDays}
            warningDays={settings.expiryWarningDays}
          />
        )}

        {activeTab === "transfers-sla" && (
          <TransfersSlaReport
            data={snapshot.transfersSla}
            summary={summary}
            agingDays={settings.transferAgingDays}
          />
        )}

        {activeTab === "warehouse-stock" && (
          <WarehouseStockReport
            warehouses={snapshot.warehouseSummaries}
            lowStockItems={snapshot.lowStockItems}
            lowStockThresholdCases={settings.lowStockThresholdCases}
          />
        )}
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
