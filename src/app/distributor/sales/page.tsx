"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Receipt,
  Search,
  Plus,
  CheckCircle2,
  FileText,
  Boxes,
  Download,
  BarChart2,
  Store,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from "@/components/ui/pagination";
import { MOCK_SECONDARY_INVOICES, MOCK_RETAILERS } from "@/lib/mockData";
import { SecondaryInvoice } from "@/types";
import {
  RouteCombobox,
  RouteOption,
} from "@/components/distributor/retailers/RouteCombobox";
import { SalesAnalyticsStrip } from "@/components/distributor/sales/SalesAnalyticsStrip";
import { InvoiceDetailsSheet } from "@/components/distributor/sales/InvoiceDetailsSheet";
import { CreateSecondarySaleModal } from "@/components/distributor/sales/CreateSecondarySaleModal";

type PeriodFilter = "30_days" | "this_month" | "90_days" | "all_time";
type SalesSortBy = "newest" | "amount_desc" | "cases_desc";

const REFERENCE_TODAY = new Date("2026-11-25T23:59:59");

function getInvoiceMetrics(inv: SecondaryInvoice) {
  const cases = inv.Lines.reduce((sum, l) => sum + (l.Cases || 0), 0);
  const revenue = inv.Lines.reduce(
    (sum, l) => sum + (l.Line_Total_NPR || (l.Cases || 0) * (l.Unit_Price_NPR || 0)),
    0
  );
  return { cases, revenue };
}

function SalesPageInner() {
  const searchParams = useSearchParams();
  const [invoices, setInvoices] = useState<SecondaryInvoice[]>(
    MOCK_SECONDARY_INVOICES
  );

  // Filters, Sorting & UI Controls
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("30_days");
  const [selectedRoute, setSelectedRoute] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SalesSortBy>("newest");
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals, Drawer & Toast State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] =
    useState<SecondaryInvoice | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 5000);
  };

  useEffect(() => {
    const created = searchParams.get("created");
    const retailer = searchParams.get("retailer");
    const cases = searchParams.get("cases");
    if (created) {
      showToast(
        `Invoice ${created} generated for ${retailer || "Retailer"} (${cases || "0"} Cases). Stock deducted from Teku Godown.`
      );
      // Ensure local state reflects latest MOCK_SECONDARY_INVOICES
      setInvoices([...MOCK_SECONDARY_INVOICES]);
    }
  }, [searchParams]);

  const periodLabels: Record<PeriodFilter, string> = {
    "30_days": "Last 30 Days",
    this_month: "This Month",
    "90_days": "Last 90 Days",
    all_time: "All Time",
  };

  // 1. Period-Scoped Invoices (powers KPI Bento cards & Analytics Strip)
  const periodInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (periodFilter === "all_time") return true;
      const d = new Date(inv.Invoice_Date + "T00:00:00");
      const diffDays =
        (REFERENCE_TODAY.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);

      if (periodFilter === "30_days") return diffDays <= 30;
      if (periodFilter === "90_days") return diffDays <= 90;
      if (periodFilter === "this_month") {
        return d.getFullYear() === 2026 && d.getMonth() === 10; // Nov 2026
      }
      return true;
    });
  }, [invoices, periodFilter]);

  // 2. KPI Summary Figures & Period-over-Period Comparison
  const kpiMetrics = useMemo(() => {
    let totalRevenue = 0;
    let totalCases = 0;
    for (const inv of periodInvoices) {
      const m = getInvoiceMetrics(inv);
      totalRevenue += m.revenue;
      totalCases += m.cases;
    }
    const invoiceCount = periodInvoices.length;
    const avgInvoiceValue =
      invoiceCount > 0 ? Math.round(totalRevenue / invoiceCount) : 0;

    // Effective retail outlet coverage (unique active outlets billed vs total active outlets)
    const activeRetailers = MOCK_RETAILERS.filter(
      (r) => r.Status !== "inactive"
    );
    const activeRetailerIds = new Set(
      activeRetailers.map((r) => r.Retailer_ID)
    );
    const activeRetailerCount = activeRetailers.length;
    const outletsBilledCount = new Set(
      periodInvoices
        .map((inv) => inv.Retailer_ID)
        .filter((id) => activeRetailerIds.has(id))
    ).size;
    const outletsCoveragePct =
      activeRetailerCount > 0
        ? ((outletsBilledCount / activeRetailerCount) * 100).toFixed(1)
        : "0.0";

    // Previous period comparison for 30_days and this_month
    let revenueDeltaPct: number | null = null;
    if (periodFilter === "30_days") {
      const prevRev = invoices
        .filter((inv) => {
          const d = new Date(inv.Invoice_Date + "T00:00:00");
          const diffDays =
            (REFERENCE_TODAY.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
          return diffDays > 30 && diffDays <= 60;
        })
        .reduce((sum, inv) => sum + getInvoiceMetrics(inv).revenue, 0);
      if (prevRev > 0) {
        revenueDeltaPct = Math.round(((totalRevenue - prevRev) / prevRev) * 1000) / 10;
      }
    } else if (periodFilter === "this_month") {
      const prevRev = invoices
        .filter((inv) => {
          const d = new Date(inv.Invoice_Date + "T00:00:00");
          return d.getFullYear() === 2026 && d.getMonth() === 9; // Oct 2026
        })
        .reduce((sum, inv) => sum + getInvoiceMetrics(inv).revenue, 0);
      if (prevRev > 0) {
        revenueDeltaPct = Math.round(((totalRevenue - prevRev) / prevRev) * 1000) / 10;
      }
    }

    return {
      totalRevenue,
      invoiceCount,
      totalCases,
      avgInvoiceValue,
      outletsBilledCount,
      activeRetailerCount,
      outletsCoveragePct,
      revenueDeltaPct,
    };
  }, [periodInvoices, invoices, periodFilter]);

  // 3. Unique Routes for RouteCombobox (scoped to current period invoices)
  const routeOptions: RouteOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const inv of periodInvoices) {
      const beat = inv.Beat || "General";
      counts.set(beat, (counts.get(beat) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value));
  }, [periodInvoices]);

  // 4. Ledger Filtered & Sorted Invoices
  const filteredAndSortedInvoices = useMemo(() => {
    const filtered = periodInvoices.filter((inv) => {
      if (selectedRoute !== "all" && inv.Beat !== selectedRoute) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesNo = inv.Invoice_No.toLowerCase().includes(q);
        const matchesRetailer = inv.Retailer_Name.toLowerCase().includes(q);
        const matchesCode = inv.Retailer_Code.toLowerCase().includes(q);
        const matchesBeat = inv.Beat.toLowerCase().includes(q);
        const matchesSku = inv.Lines.some(
          (l) =>
            l.Variant_Name.toLowerCase().includes(q) ||
            l.SKU_Code.toLowerCase().includes(q)
        );
        return (
          matchesNo ||
          matchesRetailer ||
          matchesCode ||
          matchesBeat ||
          matchesSku
        );
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "newest") {
        const cmp = b.Invoice_Date.localeCompare(a.Invoice_Date);
        if (cmp !== 0) return cmp;
        return b.Invoice_No.localeCompare(a.Invoice_No);
      }
      if (sortBy === "amount_desc") {
        return getInvoiceMetrics(b).revenue - getInvoiceMetrics(a).revenue;
      }
      if (sortBy === "cases_desc") {
        return getInvoiceMetrics(b).cases - getInvoiceMetrics(a).cases;
      }
      return 0;
    });
  }, [periodInvoices, selectedRoute, searchQuery, sortBy]);

  // 5. Pagination (10 rows per page)
  const totalPages = Math.ceil(filteredAndSortedInvoices.length / pageSize) || 1;
  const safePage = Math.min(currentPage, totalPages);

  const paginatedInvoices = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredAndSortedInvoices.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedInvoices, safePage, pageSize]);

  const nextInvoiceSequence = useMemo(() => {
    let maxSeq = 344;
    for (const inv of invoices) {
      const m = inv.Invoice_No.match(/INV-\d{4}-(\d+)/i);
      if (m) {
        const num = parseInt(m[1], 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
      }
    }
    return maxSeq + 1;
  }, [invoices]);

  const handleCreateSale = (newInvoice: SecondaryInvoice) => {
    setInvoices((prev) => [newInvoice, ...prev]);
    setCurrentPage(1);
    showToast(
      `Invoice ${newInvoice.Invoice_No} generated for ${newInvoice.Retailer_Name} (${newInvoice.Total_Cases} Cases).`
    );
  };

  const handleExportCsv = () => {
    const headers = [
      "Invoice No",
      "Date",
      "Retailer Store",
      "Retailer Code",
      "Route",
      "Cases",
      "SKUs",
      "Total Amount NPR",
      "Status",
    ];
    const rows = filteredAndSortedInvoices.map((inv) => {
      const m = getInvoiceMetrics(inv);
      return [
        `"${inv.Invoice_No}"`,
        `"${inv.Invoice_Date}"`,
        `"${inv.Retailer_Name}"`,
        `"${inv.Retailer_Code}"`,
        `"${inv.Beat}"`,
        m.cases,
        inv.Lines.length,
        m.revenue,
        `"Invoiced"`,
      ].join(",");
    });
    const csv = `${headers.join(",")}\n${rows.join("\n")}\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `sales_invoices_${periodFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(
      `Exported ${filteredAndSortedInvoices.length} invoices to CSV.`
    );
  };

  const startItemIndex =
    filteredAndSortedInvoices.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItemIndex = Math.min(
    safePage * pageSize,
    filteredAndSortedInvoices.length
  );

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-xs flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 font-bold ml-4"
            aria-label="Dismiss notification"
          >
            &times;
          </button>
        </div>
      )}

      {/* 1. Header with Global Period Selector, Export CSV & Primary CTA */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Invoices
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Retailer billing, dispatch invoices, and walk-in order entry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Date Range"
            value={periodFilter}
            onChange={(e) => {
              setPeriodFilter(e.target.value as PeriodFilter);
              setSelectedRoute("all");
              setCurrentPage(1);
            }}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900 shadow-2xs cursor-pointer"
          >
            <option value="30_days">Last 30 Days</option>
            <option value="this_month">This Month (Nov 2026)</option>
            <option value="90_days">Last 90 Days</option>
            <option value="all_time">All Time</option>
          </select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs text-xs h-9 px-3.5"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export CSV
          </Button>

          <Link href="/distributor/sales/new">
            <Button
              type="button"
              size="sm"
              className="bg-slate-900 hover:bg-slate-800 text-white shadow-xs text-xs h-9 px-3.5"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Create Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. 4 Compact Framed-Icon Bento KPI Cards (Strict enterprise styling, no sparklines) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Total Revenue */}
        <div className="flex items-center gap-2.5 px-3.5 py-3.5 bg-white border border-slate-200 rounded-xl shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Receipt className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5">
              <span className="text-[11.5px] font-medium text-slate-500 whitespace-nowrap">
                Total Revenue
              </span>
              {kpiMetrics.revenueDeltaPct !== null && (
                <span
                  className={`text-[10.5px] font-medium px-1.5 py-0.5 rounded-full tabular-nums shrink-0 ${
                    kpiMetrics.revenueDeltaPct >= 0
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {kpiMetrics.revenueDeltaPct >= 0 ? "+" : ""}
                  {kpiMetrics.revenueDeltaPct}%
                </span>
              )}
            </div>
            <div className="text-lg xl:text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5 whitespace-nowrap">
              NPR {kpiMetrics.totalRevenue.toLocaleString()}
            </div>
          </div>
        </div>

        {/* KPI 2: Dispatched Volume */}
        <div className="flex items-center gap-2.5 px-3.5 py-3.5 bg-white border border-slate-200 rounded-xl shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Boxes className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] font-medium text-slate-500 whitespace-nowrap">
              Dispatched Volume
            </div>
            <div className="text-lg xl:text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5 whitespace-nowrap">
              {kpiMetrics.totalCases} Cases
            </div>
          </div>
        </div>

        {/* KPI 3: Outlets Billed */}
        <div className="flex items-center gap-2.5 px-3.5 py-3.5 bg-white border border-slate-200 rounded-xl shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-emerald-50/70 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0">
            <Store className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5">
              <span className="text-[11.5px] font-medium text-slate-500 whitespace-nowrap">
                Outlets Billed
              </span>
              <span className="bg-emerald-50 text-emerald-700 text-[10.5px] font-medium px-1.5 py-0.5 rounded-full tabular-nums shrink-0 whitespace-nowrap">
                {kpiMetrics.outletsCoveragePct}% Coverage
              </span>
            </div>
            <div className="text-lg xl:text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5 whitespace-nowrap">
              {kpiMetrics.outletsBilledCount} of {kpiMetrics.activeRetailerCount}
            </div>
          </div>
        </div>

        {/* KPI 4: Invoices Issued */}
        <div className="flex items-center gap-2.5 px-3.5 py-3.5 bg-white border border-slate-200 rounded-xl shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-100/80 border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5">
              <span className="text-[11.5px] font-medium text-slate-500 whitespace-nowrap">
                Invoices Issued
              </span>
              <span className="bg-slate-100 text-slate-600 text-[10.5px] font-medium px-1.5 py-0.5 rounded-full tabular-nums shrink-0 whitespace-nowrap">
                Avg NPR {kpiMetrics.avgInvoiceValue.toLocaleString()}
              </span>
            </div>
            <div className="text-lg xl:text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5 whitespace-nowrap">
              {kpiMetrics.invoiceCount}{" "}
              {kpiMetrics.invoiceCount === 1 ? "Invoice" : "Invoices"}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Collapsible Analytics Strip (Area Trend + Horizontal Breakdown Bars) */}
      {showAnalytics && (
        <SalesAnalyticsStrip
          invoices={periodInvoices}
          periodLabel={periodLabels[periodFilter]}
        />
      )}

      {/* 4. Ledger Filter, Analytics Toggle & Sort Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search invoice no, store name, SKU..."
              className="pl-9 text-xs h-9 bg-white border-slate-200 rounded-lg"
            />
          </div>

          <RouteCombobox
            routes={routeOptions}
            selectedRoute={selectedRoute}
            onSelectRoute={(route) => {
              setSelectedRoute(route);
              setCurrentPage(1);
            }}
            totalCount={periodInvoices.length}
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAnalytics((prev) => !prev)}
            className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs text-xs h-9 px-3"
          >
            <BarChart2 className="w-3.5 h-3.5 text-slate-500" />
            {showAnalytics ? "Hide Analytics" : "Show Analytics"}
          </Button>

          <select
            aria-label="Sort By"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SalesSortBy);
              setCurrentPage(1);
            }}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900 shadow-2xs cursor-pointer"
          >
            <option value="newest">Sort By: Newest First</option>
            <option value="amount_desc">Sort By: Highest Amount</option>
            <option value="cases_desc">Sort By: Most Cases</option>
          </select>
        </div>
      </div>

      {/* 5. Full-Width Operational Invoice Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4 min-w-[140px]">Invoice No</th>
                <th className="py-3 px-4 min-w-[110px]">Date</th>
                <th className="py-3 px-4 min-w-[200px]">Retailer &amp; Route</th>
                <th className="py-3 px-4 min-w-[125px]">Volume</th>
                <th className="py-3 px-4 min-w-[130px] text-right">
                  Invoice Total
                </th>
                <th className="py-3 px-4 min-w-[100px]">Status</th>
                <th className="py-3 px-4 w-32 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-400">
                    No invoices found matching the selected filters.
                  </td>
                </tr>
              ) : (
                paginatedInvoices.map((inv) => {
                  const metrics = getInvoiceMetrics(inv);
                  return (
                    <tr
                      key={inv.Invoice_ID}
                      onClick={() => setSelectedInvoice(inv)}
                      className="hover:bg-slate-50/75 transition-colors cursor-pointer"
                    >
                      {/* 1. Invoice No */}
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {inv.Invoice_No}
                      </td>

                      {/* 2. Date */}
                      <td className="py-3 px-4 text-slate-700 font-medium whitespace-nowrap">
                        {inv.Invoice_Date}
                      </td>

                      {/* 3. Retailer & Route */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {inv.Retailer_Name}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {inv.Retailer_Code} &bull; {inv.Beat}
                        </div>
                      </td>

                      {/* 4. Volume */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 tabular-nums">
                          {metrics.cases} Cases
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          {inv.Lines.length}{" "}
                          {inv.Lines.length === 1 ? "SKU" : "SKUs"}
                        </div>
                      </td>

                      {/* 5. Invoice Total */}
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                        NPR {metrics.revenue.toLocaleString()}
                      </td>

                      {/* 6. Status */}
                      <td className="py-3 px-4">
                        <Badge variant="Active">Invoiced</Badge>
                      </td>

                      {/* 7. Actions */}
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedInvoice(inv)}
                          className="text-xs border-slate-200 text-slate-700 hover:bg-slate-50 h-8"
                        >
                          View Invoice
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. 10-Row Pagination Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-1">
        <div>
          Showing{" "}
          <span className="font-semibold text-slate-900">
            {startItemIndex}-{endItemIndex}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-900">
            {filteredAndSortedInvoices.length}
          </span>{" "}
          invoices
        </div>

        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                disabled={safePage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              />
            </PaginationItem>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(
              (pageNum) => (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    isActive={pageNum === safePage}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </PaginationLink>
                </PaginationItem>
              )
            )}

            <PaginationItem>
              <PaginationNext
                disabled={safePage === totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>

      {/* Slide-out Invoice Details Drawer */}
      <InvoiceDetailsSheet
        invoice={selectedInvoice}
        isOpen={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />

      {/* Upgraded Create Invoice Modal */}
      <CreateSecondarySaleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmitSale={handleCreateSale}
        nextInvoiceSequence={nextInvoiceSequence}
      />
    </div>
  );
}

export default function DistributorSalesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-xs text-slate-500">
          Loading sales ledger...
        </div>
      }
    >
      <SalesPageInner />
    </Suspense>
  );
}

