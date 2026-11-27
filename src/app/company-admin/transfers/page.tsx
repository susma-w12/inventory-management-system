"use client";

import React, { useState, useMemo } from "react";
import {
  Truck,
  Plus,
  Search,
  Download,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";
import {
  MOCK_TRANSFERS,
  MOCK_TRANSFER_LINES,
  MOCK_LOCATIONS,
  MOCK_VARIANTS,
  MOCK_VARIANT_UNITS,
  MOCK_BUSINESS,
} from "@/lib/mockData";
import { Transfer, TransferLine } from "@/types";
import { TransferTable } from "@/components/company-admin/transfers/TransferTable";
import {
  CreateDispatchModal,
  DispatchLineItem,
} from "@/components/company-admin/transfers/CreateDispatchModal";
import { TransferLinesSheet } from "@/components/company-admin/transfers/TransferLinesSheet";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { formatNepalDate } from "@/lib/utils";

export default function TransfersPage() {
  const [transfers, setTransfers] = useState<Transfer[]>(() => MOCK_TRANSFERS);
  const [transferLines, setTransferLines] = useState<TransferLine[]>(() => MOCK_TRANSFER_LINES);
  const [activeTab, setActiveTab] = useState<"all" | "pending" | "completed" | "exceptions">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [originFilter, setOriginFilter] = useState("all");
  const [destinationFilter, setDestinationFilter] = useState("all");
  const [timeframeFilter, setTimeframeFilter] = useState("30_days");
  const [sortBy, setSortBy] = useState<"date_desc" | "date_asc" | "transit_desc" | "id" | "volume">("date_desc");

  // Modals & Drawers
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [selectedTransferForDetails, setSelectedTransferForDetails] = useState<Transfer | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const currentDate = new Date("2026-11-19T00:00:00Z");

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

  const getLocation = (id: string) => MOCK_LOCATIONS.find((l) => l.Location_ID === id);

  const getVariantPackaging = (variantId: string) => {
    const u = MOCK_VARIANT_UNITS.find((unit) => unit.Variant_ID === variantId);
    return u?.Factor_To_Base || 24;
  };

  // Tab counts
  const tabCounts = useMemo(() => {
    const pendingCount = transfers.filter((t) => t.Status === "pending").length;
    const completedCount = transfers.filter((t) => t.Status === "completed").length;
    const exceptionsCount = transfers.filter((t) => t.Status === "completed_with_exception").length;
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

  // Origins & Destinations for filters
  const originLocations = useMemo(() => {
    const set = new Set(transfers.map((t) => t.From_Location_ID));
    return Array.from(set).map((id) => ({
      id,
      name: getLocation(id)?.Name || id,
    }));
  }, [transfers]);

  const destinationLocations = useMemo(() => {
    const set = new Set(transfers.map((t) => t.To_Location_ID));
    return Array.from(set).map((id) => ({
      id,
      name: getLocation(id)?.Name || id,
    }));
  }, [transfers]);

  // Filtered and Sorted Transfers
  const filteredAndSortedTransfers = useMemo(() => {
    let result = [...transfers];

    // Tab filter
    if (activeTab === "pending") {
      result = result.filter((t) => t.Status === "pending");
    } else if (activeTab === "completed") {
      result = result.filter((t) => t.Status === "completed");
    } else if (activeTab === "exceptions") {
      result = result.filter((t) => t.Status === "completed_with_exception");
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((t) => {
        const fromLoc = getLocation(t.From_Location_ID)?.Name.toLowerCase() || "";
        const toLoc = getLocation(t.To_Location_ID)?.Name.toLowerCase() || "";
        return (
          t.Transfer_ID.toLowerCase().includes(q) ||
          t.Reference_No.toLowerCase().includes(q) ||
          fromLoc.includes(q) ||
          toLoc.includes(q)
        );
      });
    }

    // Status filter
    if (statusFilter !== "all") {
      result = result.filter((t) => t.Status === statusFilter);
    }

    // Origin filter
    if (originFilter !== "all") {
      result = result.filter((t) => t.From_Location_ID === originFilter);
    }

    // Destination filter
    if (destinationFilter !== "all") {
      result = result.filter((t) => t.To_Location_ID === destinationFilter);
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === "date_desc") {
        return new Date(b.Dispatched_At).getTime() - new Date(a.Dispatched_At).getTime();
      }
      if (sortBy === "date_asc") {
        return new Date(a.Dispatched_At).getTime() - new Date(b.Dispatched_At).getTime();
      }
      if (sortBy === "transit_desc") {
        return getDaysInTransit(b.Dispatched_At) - getDaysInTransit(a.Dispatched_At);
      }
      if (sortBy === "id") {
        return a.Transfer_ID.localeCompare(b.Transfer_ID);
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
    searchQuery,
    statusFilter,
    originFilter,
    destinationFilter,
    sortBy,
  ]);

  // Paginated Rows
  const paginatedTransfers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedTransfers.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedTransfers, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredAndSortedTransfers.length / pageSize) || 1;

  // CSV Export Handler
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
        const fromLoc = getLocation(t.From_Location_ID)?.Name || t.From_Location_ID;
        const toLoc = getLocation(t.To_Location_ID)?.Name || t.To_Location_ID;
        const lines = transferLines.filter((tl) => tl.Transfer_ID === t.Transfer_ID);
        const totalCases = lines.reduce((acc, l) => {
          const factor = getVariantPackaging(l.Variant_ID);
          return acc + Math.floor(l.Dispatched_Qty / factor);
        }, 0);
        const totalUnits = lines.reduce((s, l) => s + l.Dispatched_Qty, 0);
        const days = getDaysInTransit(t.Dispatched_At);

        return [
          `"${t.Transfer_ID.toUpperCase()}"`,
          `"${t.Reference_No}"`,
          `"${fromLoc}"`,
          `"${toLoc}"`,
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
    link.setAttribute("download", `himalayan_fmcg_transfers_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({
      type: "success",
      title: "Export Completed",
      description: `Exported ${transfersToExport.length} stock transfers to CSV.`,
    });
  };

  // Handle Create Dispatch Submit
  const handleCreateDispatchSubmit = (data: {
    fromLocationId: string;
    toLocationId: string;
    referenceNo: string;
    lines: DispatchLineItem[];
  }) => {
    const newTransferId = `trf-00${transfers.length + 1}`;
    const newTransfer: Transfer = {
      Transfer_ID: newTransferId,
      Business_ID: MOCK_BUSINESS.Business_ID,
      From_Location_ID: data.fromLocationId,
      To_Location_ID: data.toLocationId,
      Distributor_Order_ID: null,
      Reference_No: data.referenceNo.trim(),
      Status: "pending",
      Dispatched_At: currentDate.toISOString(),
      Completed_At: null,
      Created_By: "usr-002",
    };

    const newLines: TransferLine[] = data.lines.map((line, idx) => {
      const factor = getVariantPackaging(line.variantId);
      return {
        Transfer_Line_ID: `tl-${newTransferId}-${idx + 1}`,
        Transfer_ID: newTransferId,
        Variant_ID: line.variantId,
        Batch_ID: line.batchId,
        Dispatched_Qty: line.caseQty * factor,
        Received_Qty: null,
        Exception_Qty: null,
        Exception_Reason: null,
      };
    });

    setTransfers([newTransfer, ...transfers]);
    setTransferLines([...newLines, ...transferLines]);
    setIsDispatchModalOpen(false);

    addToast({
      type: "success",
      title: "Dispatch Shipment Created",
      description: `Consignment ${newTransfer.Reference_No} created. Goods transferred to In-Transit highway fleet.`,
    });
  };

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER (Clean, matching Inventory Page) */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Stock Transfers</h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Track multi-node warehouse movements, highway dispatches, and receiver consignment status
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsDispatchModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Dispatch
          </button>
        </div>
      </div>

      {/* 2. TABS & EXPORT ROW (Matching Inventory Page) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 gap-3">
        {/* Underline Tabs */}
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
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">({tabCounts.all})</span>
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
                  tabCounts.aging > 0 ? "bg-rose-100 text-rose-800" : "bg-sky-100 text-sky-800"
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
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">({tabCounts.completed})</span>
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

        {/* Right side Export */}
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

      {/* 3. TOOLBAR & FILTERS ROW (Matching Inventory Page) */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-1">
        {/* Left Side: Timeframe, Sort, Customize Columns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Timeframe */}
          <select
            value={timeframeFilter}
            onChange={(e) => setTimeframeFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="30_days">Last 30 days</option>
            <option value="7_days">Last 7 days</option>
            <option value="90_days">Last 90 days</option>
            <option value="all_time">All Time</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="date_desc">Sort by: Date (Newest)</option>
            <option value="date_asc">Sort by: Date (Oldest)</option>
            <option value="transit_desc">Sort by: Days in Transit</option>
            <option value="id">Sort by: Transfer ID</option>
            <option value="volume">Sort by: Highest Volume</option>
          </select>
        </div>

        {/* Right Side: Search, Status Filter, Origin Filter, Destination Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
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

          {/* Status Filter */}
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

          {/* Origin Filter */}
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

          {/* Destination Filter */}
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
      />

      {/* 6. PAGINATION & FOOTER (Matching Inventory Page) */}
      <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3 pt-1">
        <div>
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {filteredAndSortedTransfers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
          </span>{" "}
          to{" "}
          <span className="font-semibold text-slate-800">
            {Math.min(currentPage * pageSize, filteredAndSortedTransfers.length)}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">{filteredAndSortedTransfers.length}</span>
        </div>

        {/* Page buttons */}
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

        {/* Page size selector */}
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

      {/* MODALS & DRAWERS */}
      {/* 1. Create Dispatch Modal */}
      <CreateDispatchModal
        isOpen={isDispatchModalOpen}
        onClose={() => setIsDispatchModalOpen(false)}
        onSubmit={handleCreateDispatchSubmit}
      />

      {/* 2. Transfer Lines / Discrepancy Drawer */}
      <TransferLinesSheet
        isOpen={Boolean(selectedTransferForDetails)}
        onClose={() => setSelectedTransferForDetails(null)}
        transfer={selectedTransferForDetails}
        transferLines={transferLines}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}