"use client";

import React, { useState, useMemo } from "react";
import {
  ShoppingCart,
  Search,
  Download,
  Clock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Truck,
  Layers,
  XCircle,
} from "lucide-react";
import {
  MOCK_DISTRIBUTOR_ORDERS,
  MOCK_DISTRIBUTORS,
  MOCK_VARIANTS,
  MOCK_VARIANT_UNITS,
  MOCK_TRANSFERS,
  MOCK_TRANSFER_LINES,
  MOCK_BUSINESS,
} from "@/lib/mockData";
import {
  DistributorOrder,
  DistributorOrderLine,
  Transfer,
  TransferLine,
  DistributorOrderStatus,
} from "@/types";
import {
  OrdersTable,
} from "@/components/company-admin/orders/OrdersTable";
import {
  OrderDetailsSheet,
  OrderWithDetails,
  OrderLineWithFulfillment,
} from "@/components/company-admin/orders/OrderDetailsSheet";
import { CreateOrderDispatchModal } from "@/components/company-admin/orders/CreateOrderDispatchModal";
import { RejectOrderModal } from "@/components/company-admin/orders/RejectOrderModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { formatNepalDate } from "@/lib/utils";

export default function DistributorOrdersPage() {
  const [rawOrders, setRawOrders] = useState<
    (DistributorOrder & { lines: DistributorOrderLine[] })[]
  >(() => MOCK_DISTRIBUTOR_ORDERS);
  const [transfers, setTransfers] = useState<Transfer[]>(() => MOCK_TRANSFERS);
  const [transferLines, setTransferLines] = useState<TransferLine[]>(
    () => MOCK_TRANSFER_LINES
  );

  // Tab & Filters
  const [activeTab, setActiveTab] = useState<
    | "all"
    | "submitted"
    | "approved"
    | "partly_dispatched"
    | "dispatched"
    | "completed"
    | "rejected"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [distributorFilter, setDistributorFilter] = useState("all");
  const [timeframeFilter, setTimeframeFilter] = useState("30_days");
  const [sortBy, setSortBy] = useState<
    "date_desc" | "date_asc" | "id" | "distributor" | "volume"
  >("date_desc");

  // Modals & Drawers
  const [selectedOrder, setSelectedOrder] = useState<OrderWithDetails | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [rejectingOrder, setRejectingOrder] = useState<OrderWithDetails | null>(null);
  const [dispatchingOrder, setDispatchingOrder] = useState<OrderWithDetails | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };
  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Dynamically enrich orders with lines, linked shipments, and calculated fulfillment
  const enrichedOrders = useMemo<OrderWithDetails[]>(() => {
    return rawOrders.map((ord) => {
      const dist = MOCK_DISTRIBUTORS.find(
        (d) => d.Distributor_ID === ord.Distributor_ID
      );
      const linkedTransfers = transfers.filter(
        (t) => t.Distributor_Order_ID === ord.Distributor_Order_ID
      );
      const linkedTransferIds = linkedTransfers.map((t) => t.Transfer_ID);
      const relevantTransferLines = transferLines.filter((tl) =>
        linkedTransferIds.includes(tl.Transfer_ID)
      );

      let totalOrderedCases = 0;
      let totalDispatchedCases = 0;
      let totalRemainingCases = 0;

      const lines: OrderLineWithFulfillment[] = ord.lines.map((l) => {
        const variant = MOCK_VARIANTS.find((v) => v.Variant_ID === l.Variant_ID);
        const unit = MOCK_VARIANT_UNITS.find(
          (u) => u.Variant_ID === l.Variant_ID
        );
        const factor = unit?.Factor_To_Base || 24;
        const caseUnit = unit?.Unit_Name || "Case";
        const baseUnit = variant?.Base_Unit || "Piece";

        // Sum across all linked transfers
        const matchingTLs = relevantTransferLines.filter(
          (tl) => tl.Variant_ID === l.Variant_ID
        );
        const dispatchedQty = matchingTLs.reduce(
          (sum, tl) => sum + (tl.Dispatched_Qty || 0),
          0
        );
        const receivedQty = matchingTLs.reduce(
          (sum, tl) => sum + (tl.Received_Qty || 0),
          0
        );
        const remainingQty = Math.max(0, l.Ordered_Qty - dispatchedQty);

        const orderedCases = Math.floor(l.Ordered_Qty / factor);
        const dispatchedCases = Math.floor(dispatchedQty / factor);
        const remainingCases = Math.ceil(remainingQty / factor);
        const receivedCases = Math.floor(receivedQty / factor);

        totalOrderedCases += orderedCases;
        totalDispatchedCases += dispatchedCases;
        totalRemainingCases += remainingCases;

        return {
          ...l,
          variant,
          unitFactor: factor,
          caseUnit,
          baseUnit,
          orderedCases,
          dispatchedQty,
          dispatchedCases,
          remainingQty,
          remainingCases,
          receivedQty,
          receivedCases,
        };
      });

      // Compute dynamic status following shipments
      let derivedStatus: DistributorOrderStatus = ord.Status as DistributorOrderStatus;
      if (ord.Status === "rejected" || ord.Status === "cancelled") {
        derivedStatus = ord.Status as DistributorOrderStatus;
      } else if (ord.Status === "submitted") {
        derivedStatus = "submitted";
      } else {
        // Post-approval automatic status follows shipments
        if (linkedTransfers.length === 0 || totalDispatchedCases === 0) {
          derivedStatus = "approved";
        } else if (totalRemainingCases > 0) {
          derivedStatus = "partly_dispatched";
        } else {
          // All ordered quantity is dispatched
          const allCompleted = linkedTransfers.every(
            (t) =>
              t.Status === "completed" || t.Status === "completed_with_exception"
          );
          derivedStatus = allCompleted ? "completed" : "dispatched";
        }
      }

      return {
        ...ord,
        Status: derivedStatus,
        derivedStatus,
        distributor: dist,
        lines,
        linkedTransfers,
        totalOrderedCases,
        totalDispatchedCases,
        totalRemainingCases,
      };
    });
  }, [rawOrders, transfers, transferLines]);

  // Tab Badge Counts
  const tabCounts = useMemo(() => {
    return {
      all: enrichedOrders.length,
      submitted: enrichedOrders.filter((o) => o.Status === "submitted").length,
      approved: enrichedOrders.filter((o) => o.Status === "approved").length,
      partly_dispatched: enrichedOrders.filter(
        (o) => o.Status === "partly_dispatched"
      ).length,
      dispatched: enrichedOrders.filter((o) => o.Status === "dispatched").length,
      completed: enrichedOrders.filter((o) => o.Status === "completed").length,
      rejected: enrichedOrders.filter((o) => o.Status === "rejected").length,
    };
  }, [enrichedOrders]);

  // Filtered and Sorted Orders
  const filteredAndSortedOrders = useMemo(() => {
    let result = [...enrichedOrders];

    // Tab filter
    if (activeTab !== "all") {
      result = result.filter((o) => o.Status === activeTab);
    }

    // Distributor filter
    if (distributorFilter !== "all") {
      result = result.filter((o) => o.Distributor_ID === distributorFilter);
    }

    // Timeframe filter
    const now = new Date().getTime();
    if (timeframeFilter === "7_days") {
      result = result.filter(
        (o) => now - new Date(o.Created_At).getTime() <= 7 * 86400000
      );
    } else if (timeframeFilter === "30_days") {
      result = result.filter(
        (o) => now - new Date(o.Created_At).getTime() <= 30 * 86400000
      );
    } else if (timeframeFilter === "90_days") {
      result = result.filter(
        (o) => now - new Date(o.Created_At).getTime() <= 90 * 86400000
      );
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((o) => {
        const matchesId = o.Distributor_Order_ID.toLowerCase().includes(q);
        const matchesDist = (o.distributor?.Name || "").toLowerCase().includes(q);
        const matchesSku = o.lines.some((l) =>
          (l.variant?.Variant_Name || "").toLowerCase().includes(q)
        );
        return matchesId || matchesDist || matchesSku;
      });
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === "date_desc") {
        return (
          new Date(b.Created_At).getTime() - new Date(a.Created_At).getTime()
        );
      }
      if (sortBy === "date_asc") {
        return (
          new Date(a.Created_At).getTime() - new Date(b.Created_At).getTime()
        );
      }
      if (sortBy === "id") {
        return a.Distributor_Order_ID.localeCompare(b.Distributor_Order_ID);
      }
      if (sortBy === "distributor") {
        return (a.distributor?.Name || "").localeCompare(
          b.distributor?.Name || ""
        );
      }
      if (sortBy === "volume") {
        return b.totalOrderedCases - a.totalOrderedCases;
      }
      return 0;
    });

    return result;
  }, [
    enrichedOrders,
    activeTab,
    distributorFilter,
    timeframeFilter,
    searchQuery,
    sortBy,
  ]);

  // Paginated Rows
  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedOrders.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedOrders, currentPage, pageSize]);

  const totalPages =
    Math.ceil(filteredAndSortedOrders.length / pageSize) || 1;

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Order ID",
      "Distributor",
      "Requested Date",
      "Order Date",
      "Volume (SKUs)",
      "Total Ordered Cases",
      "Dispatched Cases",
      "Remaining Cases",
      "Linked Shipments",
      "Order Status",
    ];

    const csvContent = [
      headers.join(","),
      ...filteredAndSortedOrders.map((o) => {
        const distName = o.distributor?.Name || o.Distributor_ID;
        const shipments =
          o.linkedTransfers.map((t) => t.Transfer_ID.toUpperCase()).join("; ") ||
          "None";

        return [
          `"${o.Distributor_Order_ID.toUpperCase()}"`,
          `"${distName}"`,
          `"${o.Requested_Date}"`,
          `"${formatNepalDate(o.Created_At)}"`,
          o.lines.length,
          o.totalOrderedCases,
          o.totalDispatchedCases,
          o.totalRemainingCases,
          `"${shipments}"`,
          `"${o.Status}"`,
        ].join(",");
      }),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `distributor-orders-export-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({
      type: "success",
      title: "Orders Exported",
      description: `Downloaded ${filteredAndSortedOrders.length} orders in CSV format.`,
    });
  };

  // Actions
  const handleViewOrder = (order: OrderWithDetails) => {
    setSelectedOrder(order);
    setIsSheetOpen(true);
  };

  const handleApproveOrder = (order: OrderWithDetails) => {
    setRawOrders((prev) =>
      prev.map((o) =>
        o.Distributor_Order_ID === order.Distributor_Order_ID
          ? { ...o, Status: "approved" }
          : o
      )
    );

    addToast({
      type: "success",
      title: `Order ${order.Distributor_Order_ID.toUpperCase()} Approved`,
      description: `Purchase order approved. Ready to dispatch goods to ${order.distributor?.Name}.`,
    });
  };

  const handleOpenRejectModal = (order: OrderWithDetails) => {
    setRejectingOrder(order);
  };

  const handleConfirmReject = (orderId: string, reason: string) => {
    setRawOrders((prev) =>
      prev.map((o) =>
        o.Distributor_Order_ID === orderId
          ? { ...o, Status: "rejected", Rejection_Reason: reason }
          : o
      )
    );

    setRejectingOrder(null);
    if (selectedOrder?.Distributor_Order_ID === orderId) {
      setIsSheetOpen(false);
    }

    addToast({
      type: "error",
      title: `Order ${orderId.toUpperCase()} Rejected`,
      description: `Rejection registered: ${reason}`,
    });
  };

  const handleOpenCreateDispatch = (order: OrderWithDetails) => {
    setDispatchingOrder(order);
  };

  const handleDispatchSubmitted = (data: {
    orderId: string;
    fromLocationId: string;
    toLocationId: string;
    referenceNo: string;
    lines: {
      variantId: string;
      batchId: string;
      caseQty: number;
    }[];
  }) => {
    const newTransferId = `trf-00${transfers.length + 1}`;
    const newTransfer: Transfer = {
      Transfer_ID: newTransferId,
      Business_ID: MOCK_BUSINESS.Business_ID,
      From_Location_ID: data.fromLocationId,
      To_Location_ID: data.toLocationId,
      Distributor_Order_ID: data.orderId,
      Reference_No: data.referenceNo,
      Status: "pending",
      Dispatched_At: new Date().toISOString(),
      Completed_At: null,
      Created_By: "usr-002",
    };

    const newTLines: TransferLine[] = data.lines.map((l, idx) => {
      const u = MOCK_VARIANT_UNITS.find((unit) => unit.Variant_ID === l.variantId);
      const factor = u?.Factor_To_Base || 24;
      return {
        Transfer_Line_ID: `tl-${newTransferId}-${idx + 1}`,
        Transfer_ID: newTransferId,
        Variant_ID: l.variantId,
        Batch_ID: l.batchId,
        Dispatched_Qty: l.caseQty * factor,
        Received_Qty: null,
        Exception_Qty: null,
        Exception_Reason: null,
      };
    });

    setTransfers([newTransfer, ...transfers]);
    setTransferLines([...newTLines, ...transferLines]);
    setDispatchingOrder(null);

    // Update rawOrder status to let automatic shipment calculation take over
    setRawOrders((prev) =>
      prev.map((o) =>
        o.Distributor_Order_ID === data.orderId
          ? { ...o, Status: "partly_dispatched" }
          : o
      )
    );

    addToast({
      type: "success",
      title: "Consignment Dispatched",
      description: `Challan #${data.referenceNo} generated. Goods are in transit for Order ${data.orderId.toUpperCase()}.`,
    });
  };

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER (Matching Inventory & Transfers) */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Distributor Orders
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage incoming distributor demand and execute dispatch consignments.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export CSV
          </button>
        </div>
      </div>

      {/* 2. TABS & EXPORT ROW (Matching Inventory & Transfers) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 gap-3">
        {/* Underline Tabs */}
        <div className="flex items-center gap-6 overflow-x-auto">
          <button
            onClick={() => {
              setActiveTab("all");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
              activeTab === "all"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            All Orders
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
              ({tabCounts.all})
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("submitted");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
              activeTab === "submitted"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Pending Approval
            {tabCounts.submitted > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                {tabCounts.submitted}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab("approved");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
              activeTab === "approved"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Approved
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
              ({tabCounts.approved})
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("partly_dispatched");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
              activeTab === "partly_dispatched"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Partly Dispatched
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
              ({tabCounts.partly_dispatched})
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("dispatched");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
              activeTab === "dispatched"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Dispatched
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
              ({tabCounts.dispatched})
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("completed");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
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
              setActiveTab("rejected");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
              activeTab === "rejected"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Rejected
            {tabCounts.rejected > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800">
                {tabCounts.rejected}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 3. TOOLBAR & FILTERS ROW (Matching Inventory & Transfers) */}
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
            <option value="id">Sort by: Order ID</option>
            <option value="distributor">Sort by: Distributor</option>
            <option value="volume">Sort by: Volume (Cases)</option>
          </select>
        </div>

        {/* Right Side: Search & Distributor Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative min-w-[240px] flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by order ID or distributor..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          {/* Distributor Filter */}
          <select
            value={distributorFilter}
            onChange={(e) => {
              setDistributorFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="all">All Distributors</option>
            {MOCK_DISTRIBUTORS.map((d) => (
              <option key={d.Distributor_ID} value={d.Distributor_ID}>
                {d.Name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. ORDERS DATA TABLE */}
      <OrdersTable
        orders={paginatedOrders}
        onViewOrder={handleViewOrder}
        onApproveOrder={handleApproveOrder}
        onRejectOrder={handleOpenRejectModal}
        onCreateDispatch={handleOpenCreateDispatch}
      />

      {/* 5. PAGINATION & FOOTER */}
      <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
        <div>
          Showing{" "}
          <span className="font-medium text-slate-900">
            {filteredAndSortedOrders.length === 0
              ? 0
              : (currentPage - 1) * pageSize + 1}
          </span>{" "}
          to{" "}
          <span className="font-medium text-slate-900">
            {Math.min(
              currentPage * pageSize,
              filteredAndSortedOrders.length
            )}
          </span>{" "}
          of{" "}
          <span className="font-medium text-slate-900">
            {filteredAndSortedOrders.length}
          </span>{" "}
          orders
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous
          </button>

          <span className="px-2 text-slate-600 font-medium">
            Page {currentPage} of {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Order Details Sheet Drawer */}
      <OrderDetailsSheet
        order={selectedOrder}
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        onApprove={handleApproveOrder}
        onReject={handleOpenRejectModal}
        onCreateDispatch={handleOpenCreateDispatch}
      />

      {/* Create Order Dispatch Modal */}
      <CreateOrderDispatchModal
        isOpen={!!dispatchingOrder}
        order={dispatchingOrder}
        onClose={() => setDispatchingOrder(null)}
        onSubmit={handleDispatchSubmitted}
      />

      {/* Reject Order Modal */}
      <RejectOrderModal
        isOpen={!!rejectingOrder}
        order={rejectingOrder}
        onClose={() => setRejectingOrder(null)}
        onConfirmReject={handleConfirmReject}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
