"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Truck,
  Plus,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type {
  CompanyTransferLineItem,
  CompanyTransferListItem,
  TransfersPageData,
} from "@/lib/company-admin/transfers";
import { confirmInternalTransferReceiptAction } from "@/app/company-admin/transfers/actions";
import { TransferTable } from "@/components/company-admin/transfers/TransferTable";
import { TransferLinesSheet } from "@/components/company-admin/transfers/TransferLinesSheet";
import { ReceiptConfirmModal } from "@/components/company-admin/transfers/ReceiptConfirmModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { formatNepalDate } from "@/lib/utils";

interface TransfersClientProps {
  initialData: TransfersPageData;
}

export function TransfersClient({ initialData }: TransfersClientProps) {
  const router = useRouter();
  const transfers: CompanyTransferListItem[] = initialData.transfers;
  const transferLines: CompanyTransferLineItem[] = initialData.transferLines;

  const [activeTab, setActiveTab] = useState<
    "all" | "pending" | "completed" | "exceptions"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [originFilter, setOriginFilter] = useState("all");
  const [destinationFilter, setDestinationFilter] = useState("all");
  const [timeframeFilter, setTimeframeFilter] = useState("30_days");
  const [sortBy, setSortBy] = useState<
    "date_desc" | "date_asc" | "transit_desc" | "id" | "volume"
  >("date_desc");

  const [selectedTransferForDetails, setSelectedTransferForDetails] =
    useState<CompanyTransferListItem | null>(null);
  const [transferForReceipt, setTransferForReceipt] =
    useState<CompanyTransferListItem | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const currentDate = useMemo(() => new Date(), []);

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const getDaysInTransit = (dispatchedAt: string) => {
    const dispatchDate = new Date(dispatchedAt);
    const diffMs = currentDate.getTime() - dispatchDate.getTime();
    return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  };

  const tabCounts = useMemo(() => {
    const pendingCount = transfers.filter((t) => t.Status === "pending").length;
    const completedCount = transfers.filter(
      (t) => t.Status === "completed"
    ).length;
    const exceptionsCount = transfers.filter(
      (t) => t.Status === "completed_with_exception"
    ).length;
    const agingCount = transfers.filter(
      (t) => t.Status === "pending" && getDaysInTransit(t.Dispatched_At) > 3
    ).length;

    return {
      all: transfers.length,
      pending: pendingCount,
      completed: completedCount,
      exceptions: exceptionsCount,
      aging: agingCount,
    };
  }, [transfers]);

  const originLocations = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of transfers) {
      map.set(t.From_Location_ID, t.fromWarehouseName || t.From_Location_ID);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [transfers]);

  const destinationLocations = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of transfers) {
      map.set(t.To_Location_ID, t.toWarehouseName || t.To_Location_ID);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [transfers]);

  const filteredAndSortedTransfers = useMemo(() => {
    let result = [...transfers];

    if (activeTab === "pending") {
      result = result.filter((t) => t.Status === "pending");
    } else if (activeTab === "completed") {
      result = result.filter((t) => t.Status === "completed");
    } else if (activeTab === "exceptions") {
      result = result.filter((t) => t.Status === "completed_with_exception");
    }

    if (timeframeFilter !== "all_time") {
      const days =
        timeframeFilter === "7_days" ? 7 : timeframeFilter === "90_days" ? 90 : 30;
      const cutoff = new Date(
        currentDate.getTime() - days * 24 * 60 * 60 * 1000
      );
      result = result.filter((t) => new Date(t.Dispatched_At) >= cutoff);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((t) => {
        const fromLoc = (t.fromWarehouseName || "").toLowerCase();
        const toLoc = (t.toWarehouseName || "").toLowerCase();
        return (
          t.Transfer_ID.toLowerCase().includes(q) ||
          t.Reference_No.toLowerCase().includes(q) ||
          fromLoc.includes(q) ||
          toLoc.includes(q) ||
          (t.poNumber || "").toLowerCase().includes(q)
        );
      });
    }

    if (statusFilter !== "all") {
      result = result.filter((t) => t.Status === statusFilter);
    }

    if (originFilter !== "all") {
      result = result.filter((t) => t.From_Location_ID === originFilter);
    }

    if (destinationFilter !== "all") {
      result = result.filter((t) => t.To_Location_ID === destinationFilter);
    }

    result.sort((a, b) => {
      if (sortBy === "date_desc") {
        return (
          new Date(b.Dispatched_At).getTime() -
          new Date(a.Dispatched_At).getTime()
        );
      }
      if (sortBy === "date_asc") {
        return (
          new Date(a.Dispatched_At).getTime() -
          new Date(b.Dispatched_At).getTime()
        );
      }
      if (sortBy === "transit_desc") {
        return (
          getDaysInTransit(b.Dispatched_At) - getDaysInTransit(a.Dispatched_At)
        );
      }
      if (sortBy === "id") {
        return a.Reference_No.localeCompare(b.Reference_No);
      }
      if (sortBy === "volume") {
        const getVol = (tId: string) =>
          transferLines
            .filter((tl) => tl.Transfer_ID === tId)
            .reduce((s, l) => s + l.Dispatched_Qty, 0);
        return getVol(b.Transfer_ID) - getVol(a.Transfer_ID);
      }
      return 0;
    });

    return result;
  }, [
    transfers,
    transferLines,
    activeTab,
    timeframeFilter,
    searchQuery,
    statusFilter,
    originFilter,
    destinationFilter,
    sortBy,
    currentDate,
  ]);

  const paginatedTransfers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedTransfers.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedTransfers, currentPage, pageSize]);

  const totalPages =
    Math.ceil(filteredAndSortedTransfers.length / pageSize) || 1;

  const handleConfirmInternalReceipt = async (data: {
    isException: boolean;
    reason?: string;
    exceptionQtyCases?: number;
  }) => {
    if (!transferForReceipt) return;
    const res = await confirmInternalTransferReceiptAction({
      transferId: transferForReceipt.Transfer_ID,
      isException: data.isException,
      reason: data.reason,
      exceptionQtyCases: data.exceptionQtyCases,
    });

    if (!res.success) {
      addToast({
        type: "error",
        title: "Receipt Confirmation Failed",
        description: res.error,
      });
      return;
    }

    addToast({
      type: "success",
      title: "Internal Transfer Received",
      description: `Confirmed receipt for ${transferForReceipt.Reference_No}.`,
    });
    setTransferForReceipt(null);
    router.refresh();
  };

  const handleExportCSV = (transfersToExport = filteredAndSortedTransfers) => {
    const headers = [
      "Transfer ID",
      "Challan Ref No",
      "Origin Location",
      "Destination Location",
      "Dispatched Date",
      "Days In Transit",
      "Total Cases",
      "Total Base Units",
      "Status",
    ];

    const csvContent = [
      headers.join(","),
      ...transfersToExport.map((t) => {
        const lines = transferLines.filter(
          (tl) => tl.Transfer_ID === t.Transfer_ID
        );
        const totalCases = lines.reduce((acc, l) => {
          const factor = l.factorToBase || 24;
          return acc + Math.floor(l.Dispatched_Qty / factor);
        }, 0);
        const totalUnits = lines.reduce((s, l) => s + l.Dispatched_Qty, 0);
        const days = getDaysInTransit(t.Dispatched_At);

        return [
          `"${t.Transfer_ID.slice(0, 8).toUpperCase()}"`,
          `"${t.Reference_No}"`,
          `"${t.fromWarehouseName}"`,
          `"${t.toWarehouseName}"`,
          `"${formatNepalDate(t.Dispatched_At)}"`,
          days,
          totalCases,
          totalUnits,
          `"${t.Status}"`,
        ].join(",");
      }),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `himalayan_fmcg_transfers_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({
      type: "success",
      title: "Export Completed",
      description: `Exported ${transfersToExport.length} stock transfers to CSV.`,
    });
  };

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Stock Transfers
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Track multi-node warehouse movements, highway dispatches, and receiver consignment status
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/company-admin/transfers/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Dispatch
          </Link>
        </div>
      </div>

      {/* 2. TABS & EXPORT ROW */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 gap-3">
        <div className="flex items-center gap-6">
          <button
            onClick={() => {
              setActiveTab("all");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative ${
              activeTab === "all"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            All Transfers
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
              ({tabCounts.all})
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("pending");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative ${
              activeTab === "pending"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            In-Transit
            {tabCounts.pending > 0 && (
              <span
                className={`ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                  tabCounts.aging > 0
                    ? "bg-rose-100 text-rose-800"
                    : "bg-sky-100 text-sky-800"
                }`}
              >
                {tabCounts.pending}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab("completed");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative ${
              activeTab === "completed"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Completed
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
              ({tabCounts.completed})
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("exceptions");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative ${
              activeTab === "exceptions"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Exceptions
            {tabCounts.exceptions > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800">
                {tabCounts.exceptions}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 pb-2 sm:pb-0">
          <button
            onClick={() => handleExportCSV()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export
          </button>
        </div>
      </div>

      {/* 3. TOOLBAR & FILTERS ROW */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={timeframeFilter}
            onChange={(e) => {
              setTimeframeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="30_days">Last 30 days</option>
            <option value="7_days">Last 7 days</option>
            <option value="90_days">Last 90 days</option>
            <option value="all_time">All Time</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as
                  | "date_desc"
                  | "date_asc"
                  | "transit_desc"
                  | "id"
                  | "volume"
              )
            }
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="date_desc">Sort by: Date (Newest)</option>
            <option value="date_asc">Sort by: Date (Oldest)</option>
            <option value="transit_desc">Sort by: Days in Transit</option>
            <option value="id">Sort by: Transfer ID</option>
            <option value="volume">Sort by: Highest Volume</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search transfers..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="all">Status: All</option>
            <option value="pending">In-Transit</option>
            <option value="completed">Completed</option>
            <option value="completed_with_exception">Exceptions</option>
          </select>

          <select
            value={originFilter}
            onChange={(e) => {
              setOriginFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="all">Origin: All</option>
            {originLocations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>

          <select
            value={destinationFilter}
            onChange={(e) => {
              setDestinationFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="all">Destination: All</option>
            {destinationLocations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. DATA TABLE */}
      <TransferTable
        transfers={paginatedTransfers}
        transferLines={transferLines}
        onViewLinesClick={(t) => setSelectedTransferForDetails(t)}
        onViewDiscrepancyClick={(t) => setSelectedTransferForDetails(t)}
        onConfirmReceiptClick={(t) => setTransferForReceipt(t)}
      />

      {/* 5. PAGINATION & FOOTER */}
      <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3 pt-1">
        <div>
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {filteredAndSortedTransfers.length === 0
              ? 0
              : (currentPage - 1) * pageSize + 1}
          </span>{" "}
          to{" "}
          <span className="font-semibold text-slate-800">
            {Math.min(
              currentPage * pageSize,
              filteredAndSortedTransfers.length
            )}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">
            {filteredAndSortedTransfers.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${
                currentPage === page
                  ? "bg-[#162B4C] text-white"
                  : "border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {page}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span>Show</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* DRAWERS & MODALS */}
      <TransferLinesSheet
        isOpen={Boolean(selectedTransferForDetails)}
        onClose={() => setSelectedTransferForDetails(null)}
        transfer={selectedTransferForDetails}
        transferLines={transferLines}
      />

      <ReceiptConfirmModal
        key={transferForReceipt?.Transfer_ID || "receipt-modal"}
        isOpen={Boolean(transferForReceipt)}
        onClose={() => setTransferForReceipt(null)}
        transfer={transferForReceipt}
        onConfirm={handleConfirmInternalReceipt}
      />

      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
