"use client";

import React, { useState, useMemo, useRef } from "react";
import {
  ShoppingCart,
  Search,
  CheckCircle2,
  Truck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MOCK_DISTRIBUTOR_PRIMARY_ORDERS,
  DistributorPrimaryOrderView,
} from "@/lib/mockData";
import { YourOrderCart, CartItem } from "@/components/distributor/orders/YourOrderCart";
import { OrderRequisitionForm } from "@/components/distributor/orders/OrderRequisitionForm";
import { OrderDetailsDrawer } from "@/components/distributor/orders/OrderDetailsDrawer";

export default function DistributorOrdersPage() {
  const [orders, setOrders] = useState<DistributorPrimaryOrderView[]>(
    MOCK_DISTRIBUTOR_PRIMARY_ORDERS
  );

  // Cart state for the in-page workbench (starts completely empty as requested)
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Order history table filtering & pagination state
  // Default active tab is "submitted" (Pending) to focus user on what needs attention
  const [activeTab, setActiveTab] = useState<
    "all" | "submitted" | "approved" | "dispatched" | "completed"
  >("submitted");
  const [dateFilter, setDateFilter] = useState<
    "30_days" | "90_days" | "this_year" | "all_time"
  >("30_days");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [selectedOrder, setSelectedOrder] = useState<DistributorPrimaryOrderView | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const historySectionRef = useRef<HTMLDivElement>(null);

  // Tab counts for history (reflecting the selected date timeframe)
  const tabCounts = useMemo(() => {
    const dateFiltered = orders.filter((order) => {
      if (dateFilter === "all_time") return true;
      const orderTime = new Date(order.orderDate).getTime();
      const now = new Date("2026-11-25").getTime();
      const diffDays = (now - orderTime) / (1000 * 60 * 60 * 24);

      if (dateFilter === "30_days" && diffDays > 30) return false;
      if (dateFilter === "90_days" && diffDays > 90) return false;
      if (dateFilter === "this_year") {
        return new Date(order.orderDate).getFullYear() === 2026;
      }
      return true;
    });

    return {
      all: dateFiltered.length,
      submitted: dateFiltered.filter((o) => o.status === "submitted").length,
      approved: dateFiltered.filter((o) => o.status === "approved").length,
      dispatched: dateFiltered.filter((o) => o.status === "dispatched").length,
      completed: dateFiltered.filter((o) => o.status === "completed").length,
    };
  }, [orders, dateFilter]);

  // Filtered rows for history (by tab, date filter, and search query)
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // 1. Tab filter
      if (activeTab === "submitted" && order.status !== "submitted") return false;
      if (activeTab === "approved" && order.status !== "approved") return false;
      if (activeTab === "dispatched" && order.status !== "dispatched") return false;
      if (activeTab === "completed" && order.status !== "completed") return false;

      // 2. Date filter
      if (dateFilter !== "all_time") {
        const orderTime = new Date(order.orderDate).getTime();
        const now = new Date("2026-11-25").getTime();
        const diffDays = (now - orderTime) / (1000 * 60 * 60 * 24);

        if (dateFilter === "30_days" && diffDays > 30) return false;
        if (dateFilter === "90_days" && diffDays > 90) return false;
        if (dateFilter === "this_year") {
          return new Date(order.orderDate).getFullYear() === 2026;
        }
      }

      // 3. Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesOrder = order.orderNumber.toLowerCase().includes(q);
        const matchesSku = order.items.some(
          (i) =>
            i.variantName.toLowerCase().includes(q) ||
            i.skuCode.toLowerCase().includes(q)
        );
        return matchesOrder || matchesSku;
      }
      return true;
    });
  }, [orders, activeTab, dateFilter, searchQuery]);

  // Paginated rows limited to 10 per page
  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredOrders.slice(startIndex, startIndex + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;

  // Cart operations
  const handleAddOrUpdateCart = (newItem: CartItem) => {
    setCartItems((prev) => {
      const idx = prev.findIndex((i) => i.variantId === newItem.variantId);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...newItem,
          lineTotal: newItem.pricePerCase * newItem.cases,
        };
        return updated;
      }
      return [...prev, newItem];
    });
  };

  const handleUpdateCases = (variantId: string, cases: number) => {
    if (cases <= 0) {
      handleRemoveItem(variantId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.variantId === variantId
          ? {
              ...item,
              cases,
              lineTotal: item.pricePerCase * cases,
            }
          : item
      )
    );
  };

  const handleRemoveItem = (variantId: string) => {
    setCartItems((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  // Submit Order from Workbench
  const handleSubmitOrder = (remarks: string) => {
    if (cartItems.length === 0) return;

    const totalCases = cartItems.reduce((sum, item) => sum + item.cases, 0);
    const totalValueNPR = cartItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const orderNumber = `ORD-2026-00${Math.floor(110 + Math.random() * 890)}`;
    const today = new Date().toISOString().split("T")[0];

    const newOrder: DistributorPrimaryOrderView = {
      orderId: `dord-${Date.now()}`,
      orderNumber,
      orderDate: today,
      skuCount: cartItems.length,
      totalCases,
      orderValueNPR: totalValueNPR,
      status: "submitted",
      items: cartItems.map((item) => ({
        variantId: item.variantId,
        variantName: item.name,
        skuCode: item.skuCode,
        cases: item.cases,
        unitPriceNPR: item.pricePerCase,
      })),
    };

    setOrders([newOrder, ...orders]);
    setCartItems([]);
    setToastMessage("Order submitted successfully!");

    setTimeout(() => setToastMessage(null), 5000);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold ml-4 p-1"
          >
            &times;
          </button>
        </div>
      )}

      {/* 1. Header (Consistent with Company Admin Panel, No Stepper) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Purchase Orders
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Request stock replenishment from Himalayan FMCG Central Hub to Teku Godown Facility.
          </p>
        </div>
      </div>

      {/* 2. Top Section: 2-Column In-Page Order Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Dynamic Requisition Form Builder */}
        <div className="lg:col-span-8">
          <OrderRequisitionForm
            cartItems={cartItems}
            onAddOrUpdateCart={handleAddOrUpdateCart}
            onUpdateCases={handleUpdateCases}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
          />
        </div>

        {/* Right Column (4 cols): Sticky "Your Order" Cart */}
        <div className="lg:col-span-4">
          <YourOrderCart
            items={cartItems}
            onUpdateCases={handleUpdateCases}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            onSubmitOrder={handleSubmitOrder}
            destination="Kathmandu Suppliers • Teku Godown (WH-DWH-01)"
          />
        </div>
      </div>

      {/* 3. Bottom Section: Order History & Consignment Tracking */}
      <div ref={historySectionRef} className="pt-6 border-t border-slate-200/90 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Order History &amp; Status Tracking
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                {orders.length} Orders
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Historical replenishment purchase orders submitted to Company and real-time dispatch progress.
            </p>
          </div>
        </div>

        {/* Tabs, Date Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Status Tabs (Default: Pending) */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-medium text-slate-600 w-fit overflow-x-auto">
            <button
              onClick={() => {
                setActiveTab("all");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === "all"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "hover:text-slate-900"
              }`}
            >
              All Orders ({tabCounts.all})
            </button>
            <button
              onClick={() => {
                setActiveTab("submitted");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === "submitted"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "hover:text-slate-900"
              }`}
            >
              Pending ({tabCounts.submitted})
            </button>
            <button
              onClick={() => {
                setActiveTab("approved");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === "approved"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "hover:text-slate-900"
              }`}
            >
              Approved ({tabCounts.approved})
            </button>
            <button
              onClick={() => {
                setActiveTab("dispatched");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === "dispatched"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "hover:text-slate-900"
              }`}
            >
              In-Transit ({tabCounts.dispatched})
            </button>
            <button
              onClick={() => {
                setActiveTab("completed");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === "completed"
                  ? "bg-white text-slate-900 font-semibold shadow-2xs"
                  : "hover:text-slate-900"
              }`}
            >
              Completed ({tabCounts.completed})
            </button>
          </div>

          {/* Right side: Date Filter & Search */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* 1. Date Filter Dropdown */}
            <div className="relative">
              <select
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-400 shadow-2xs cursor-pointer"
              >
                <option value="30_days">Last 30 Days</option>
                <option value="90_days">Last 90 Days</option>
                <option value="this_year">This Year</option>
                <option value="all_time">All Time</option>
              </select>
            </div>

            {/* 2. Instant Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search order ID, product SKU..."
                className="pl-9 text-xs h-9 bg-white border-slate-200 rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 px-4 min-w-[150px]">Order ID</th>
                  <th className="py-3 px-4 min-w-[120px]">Order Date</th>
                  <th className="py-3 px-4 min-w-[160px]">Volume</th>
                  <th className="py-3 px-4 min-w-[140px]">Estimated Value</th>
                  <th className="py-3 px-4 min-w-[130px]">Status</th>
                  <th className="py-3 px-4 w-28 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No orders found matching this filter.
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((order) => {
                    const calculatedCases = order.items.reduce(
                      (sum, item) => sum + (item.cases || 0),
                      0
                    );
                    const calculatedTotalNPR = order.items.reduce(
                      (sum, item) => sum + (item.cases || 0) * (item.unitPriceNPR || 0),
                      0
                    );

                    return (
                      <tr
                        key={order.orderId}
                        className="hover:bg-slate-50/60 transition-colors"
                      >
                        {/* 1. Order ID */}
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 font-mono">
                            {order.orderNumber}
                          </div>
                          {order.linkedTransferId && (
                            <div className="text-[11px] text-purple-600 font-medium mt-0.5 inline-flex items-center gap-1">
                              <Truck className="w-3 h-3" />
                              Consignment Active
                            </div>
                          )}
                        </td>

                        {/* 2. Order Date */}
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {order.orderDate}
                        </td>

                        {/* 3. Volume */}
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">
                            {calculatedCases} Cases
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {order.items.length} {order.items.length === 1 ? "SKU" : "SKUs"}
                          </div>
                        </td>

                        {/* 4. Estimated Value (Exact dynamic sum of line items) */}
                        <td className="py-3 px-4 font-semibold text-slate-900 font-mono">
                          NPR {calculatedTotalNPR.toLocaleString()}
                        </td>

                        {/* 5. Status Badge */}
                        <td className="py-3 px-4">
                          {order.status === "submitted" && (
                            <Badge
                              variant="outline"
                              className="bg-amber-50 text-amber-700 border-amber-200 font-medium"
                            >
                              Pending Approval
                            </Badge>
                          )}
                          {order.status === "approved" && (
                            <Badge
                              variant="outline"
                              className="bg-blue-50 text-blue-700 border-blue-200 font-medium"
                            >
                              Approved
                            </Badge>
                          )}
                          {order.status === "dispatched" && (
                            <Badge
                              variant="outline"
                              className="bg-purple-50 text-purple-700 border-purple-200 font-medium"
                            >
                              In-Transit
                            </Badge>
                          )}
                          {order.status === "completed" && (
                            <Badge
                              variant="outline"
                              className="bg-emerald-50 text-emerald-700 border-emerald-200 font-medium"
                            >
                              Completed
                            </Badge>
                          )}
                          {order.status === "rejected" && (
                            <Badge
                              variant="outline"
                              className="bg-rose-50 text-rose-700 border-rose-200 font-medium"
                            >
                              Rejected
                            </Badge>
                          )}
                        </td>

                        {/* 6. Actions */}
                        <td className="py-3 px-4 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedOrder(order)}
                            className="text-xs text-slate-600 hover:text-slate-900 h-8"
                          >
                            View Details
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

        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-1">
          <div>
            Showing{" "}
            <span className="font-semibold text-slate-900">
              {filteredOrders.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-slate-900">
              {Math.min(currentPage * pageSize, filteredOrders.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-900">
              {filteredOrders.length}
            </span>{" "}
            orders
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors shadow-2xs text-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <span className="px-2 text-slate-700 font-medium">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors shadow-2xs text-xs"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. View Details Slide-over Drawer */}
      <OrderDetailsDrawer
        order={selectedOrder}
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
