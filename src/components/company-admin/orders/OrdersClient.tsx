"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type {
  CompanyOrderWithDetails,
  OrdersPageData,
} from "@/lib/company-admin/orders";
import {
  approveOrderAction,
  createOrderDispatchAction,
  rejectOrderAction,
} from "@/app/company-admin/orders/actions";
import { OrdersTable } from "@/components/company-admin/orders/OrdersTable";
import { OrderDetailsSheet } from "@/components/company-admin/orders/OrderDetailsSheet";
import {
  CreateOrderDispatchModal,
  type CreateOrderDispatchPayload,
} from "@/components/company-admin/orders/CreateOrderDispatchModal";
import { RejectOrderModal } from "@/components/company-admin/orders/RejectOrderModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { formatNepalDate } from "@/lib/utils";

interface OrdersClientProps {
  initialData: OrdersPageData;
}

export function OrdersClient({ initialData }: OrdersClientProps) {
  const router = useRouter();
  const enrichedOrders = initialData.orders;
  const distributors = initialData.distributors;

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

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [rejectingOrder, setRejectingOrder] =
    useState<CompanyOrderWithDetails | null>(null);
  const [dispatchingOrder, setDispatchingOrder] =
    useState<CompanyOrderWithDetails | null>(null);
  const [isSubmittingDispatch, setIsSubmittingDispatch] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };
  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const selectedOrder = useMemo(
    () =>
      selectedOrderId
        ? enrichedOrders.find(
            (o) => o.Distributor_Order_ID === selectedOrderId
          ) || null
        : null,
    [enrichedOrders, selectedOrderId]
  );

  const tabCounts = useMemo(() => {
    const counts = {
      all: enrichedOrders.length,
      submitted: 0,
      approved: 0,
      partly_dispatched: 0,
      dispatched: 0,
      completed: 0,
      rejected: 0,
    };
    for (const o of enrichedOrders) {
      if (o.Status in counts) {
        counts[o.Status as keyof typeof counts] += 1;
      }
    }
    return counts;
  }, [enrichedOrders]);

  const filteredAndSortedOrders = useMemo(() => {
    let result = [...enrichedOrders];

    if (activeTab !== "all") {
      result = result.filter((o) => o.Status === activeTab);
    }

    if (distributorFilter !== "all") {
      result = result.filter((o) => o.Distributor_ID === distributorFilter);
    }

    if (timeframeFilter !== "all_time") {
      const now = new Date();
      const days =
        timeframeFilter === "7_days" ? 7 : timeframeFilter === "90_days" ? 90 : 30;
      const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      result = result.filter((o) => new Date(o.Created_At) >= cutoff);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((o) => {
        const matchesId =
          o.Distributor_Order_ID.toLowerCase().includes(q) ||
          (o.poNumber || "").toLowerCase().includes(q);
        const matchesDist = (o.distributor?.Name || "")
          .toLowerCase()
          .includes(q);
        const matchesSku = o.lines.some((l) =>
          (l.variant?.Variant_Name || "").toLowerCase().includes(q)
        );
        return matchesId || matchesDist || matchesSku;
      });
    }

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
        return (a.poNumber || a.Distributor_Order_ID).localeCompare(
          b.poNumber || b.Distributor_Order_ID
        );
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

  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedOrders.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedOrders, currentPage, pageSize]);

  const totalPages =
    Math.ceil(filteredAndSortedOrders.length / pageSize) || 1;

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
          o.linkedTransfers.map((t) => t.Reference_No).join("; ") || "None";

        return [
          `"${o.poNumber || o.Distributor_Order_ID}"`,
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

  const handleViewOrder = (order: CompanyOrderWithDetails) => {
    setSelectedOrderId(order.Distributor_Order_ID);
    setIsSheetOpen(true);
  };

  const handleApproveOrder = async (order: CompanyOrderWithDetails) => {
    const res = await approveOrderAction(order.Distributor_Order_ID);
    if (!res.success) {
      addToast({
        type: "error",
        title: "Approval Failed",
        description: res.error,
      });
      return;
    }

    addToast({
      type: "success",
      title: "Order Approved",
      description: `Order ${order.poNumber} approved for warehouse dispatch.`,
    });
    router.refresh();
  };

  const handleConfirmReject = async (orderId: string, reason: string) => {
    const res = await rejectOrderAction(orderId, reason);
    if (!res.success) {
      addToast({
        type: "error",
        title: "Rejection Failed",
        description: res.error,
      });
      return;
    }

    addToast({
      type: "info",
      title: "Order Rejected",
      description: "Order rejected and distributor notified.",
    });
    setRejectingOrder(null);
    router.refresh();
  };

  const handleConfirmCreateDispatch = async (
    data: CreateOrderDispatchPayload
  ) => {
    setDispatchError(null);
    setIsSubmittingDispatch(true);

    const res = await createOrderDispatchAction({
      orderId: data.orderId,
      fromWarehouseId: data.fromWarehouseId,
      toWarehouseId: data.toWarehouseId,
      challanNumber: data.challanNumber,
      dispatchDate: data.dispatchDate,
      vehicleNo: data.vehicleNo,
      driverName: data.driverName,
      driverPhone: data.driverPhone,
      notes: data.notes,
      lines: data.lines,
    });

    setIsSubmittingDispatch(false);

    if (!res.success) {
      setDispatchError(res.error);
      return;
    }

    setDispatchingOrder(null);
    addToast({
      type: "success",
      title: "Consignment Dispatched",
      description: `Challan #${res.challanNumber} created. Goods are now in transit.`,
    });
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER */}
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

      {/* 2. TABS ROW */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 gap-3">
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
                  | "id"
                  | "distributor"
                  | "volume"
              )
            }
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="date_desc">Sort by: Date (Newest)</option>
            <option value="date_asc">Sort by: Date (Oldest)</option>
            <option value="id">Sort by: Order ID</option>
            <option value="distributor">Sort by: Distributor</option>
            <option value="volume">Sort by: Volume (Cases)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search orders, SKUs..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </div>

          <select
            value={distributorFilter}
            onChange={(e) => {
              setDistributorFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="all">Distributor: All</option>
            {distributors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. DATA TABLE */}
      <OrdersTable
        orders={paginatedOrders}
        onViewOrder={handleViewOrder}
        onApproveOrder={handleApproveOrder}
        onRejectOrder={(ord) => setRejectingOrder(ord)}
        onCreateDispatch={(ord) => {
          setDispatchError(null);
          setDispatchingOrder(ord);
        }}
      />

      {/* 5. PAGINATION & FOOTER */}
      <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3 pt-1">
        <div>
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {filteredAndSortedOrders.length === 0
              ? 0
              : (currentPage - 1) * pageSize + 1}
          </span>{" "}
          to{" "}
          <span className="font-semibold text-slate-800">
            {Math.min(
              currentPage * pageSize,
              filteredAndSortedOrders.length
            )}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">
            {filteredAndSortedOrders.length}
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
      </div>

      {/* DRAWERS & MODALS */}
      <OrderDetailsSheet
        order={selectedOrder}
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        onApprove={handleApproveOrder}
        onReject={(ord) => {
          setIsSheetOpen(false);
          setRejectingOrder(ord);
        }}
        onCreateDispatch={(ord) => {
          setIsSheetOpen(false);
          setDispatchError(null);
          setDispatchingOrder(ord);
        }}
      />

      <RejectOrderModal
        key={rejectingOrder?.Distributor_Order_ID || "reject-modal"}
        isOpen={Boolean(rejectingOrder)}
        order={rejectingOrder}
        onClose={() => setRejectingOrder(null)}
        onConfirmReject={handleConfirmReject}
      />

      <CreateOrderDispatchModal
        key={dispatchingOrder?.Distributor_Order_ID || "dispatch-modal"}
        isOpen={Boolean(dispatchingOrder)}
        order={dispatchingOrder}
        sourceWarehouses={initialData.sourceWarehouses}
        distributorGodowns={initialData.distributorGodowns}
        batchesByWarehouseVariant={initialData.batchesByWarehouseVariant}
        isSubmitting={isSubmittingDispatch}
        serverError={dispatchError}
        onClose={() => setDispatchingOrder(null)}
        onSubmit={handleConfirmCreateDispatch}
      />

      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
