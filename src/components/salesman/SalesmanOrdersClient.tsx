"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Plus,
  Search,
  ChevronRight,
  Package,
  MapPin,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SalesmanStatusBadge } from "@/components/salesman/SalesmanStatusBadge";
import type {
  SalesmanOrderDto,
  SalesmanOrderStatus,
} from "@/lib/salesman/orders";

const STATUS_FILTERS: Array<"All" | SalesmanOrderStatus> = [
  "All",
  "New",
  "Partly Invoiced",
  "Invoiced",
  "Cancelled",
];

export function SalesmanOrdersClient({
  orders,
}: {
  orders: SalesmanOrderDto[];
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | SalesmanOrderStatus>(
    "All"
  );

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus =
        statusFilter === "All" || o.status === statusFilter;
      const matchesQuery =
        !q ||
        o.orderRef.toLowerCase().includes(q) ||
        o.retailerName.toLowerCase().includes(q) ||
        o.area.toLowerCase().includes(q) ||
        o.retailerCode.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, search, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#162B4C]">My Orders</h1>
          <p className="text-xs text-slate-500">
            {orders.length} submitted retailer orders
          </p>
        </div>
        <Link
          href="/salesman/orders/new"
          className="inline-flex items-center gap-1.5 bg-[#162B4C] hover:bg-[#1e3a66] text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Order</span>
        </Link>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="relative md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID or retailer name..."
            className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-9 py-2.5 text-sm text-[#162B4C] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15 focus:border-[#162B4C]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors",
                  active
                    ? "bg-[#162B4C] text-white border-[#162B4C]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                )}
              >
                {status}
              </button>
            );
          })}
        </div>
      </div>

      {/* Order Cards */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#162B4C]">
            {orders.length === 0
              ? "No retailer orders submitted yet"
              : "No orders match this filter"}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {orders.length === 0
              ? "Create your first field order using the New Order button."
              : "Try switching the status filter or search query."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredOrders.map((order) => {
            const totalCases = order.items.reduce(
              (sum, item) => sum + item.orderedQty,
              0
            );
            return (
              <Link
                key={order.id}
                href={`/salesman/orders/${order.id}`}
                className="block bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs hover:border-slate-300 active:bg-slate-50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#162B4C] tabular-nums">
                        {order.orderRef}
                      </span>
                      <span className="text-[11px] text-slate-400">&bull;</span>
                      <span className="text-[11px] text-slate-500">
                        {order.submittedDateLabel}, {order.submittedTimeLabel}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-800 truncate mt-1">
                      {order.retailerName}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>
                        {order.area} &bull; {order.retailerCode}
                      </span>
                    </p>
                  </div>
                  <SalesmanStatusBadge status={order.status} />
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-semibold text-slate-700 tabular-nums">
                      {order.items.length} SKUs
                    </span>
                    <span>&bull;</span>
                    <span className="tabular-nums">{totalCases} Cases</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#162B4C] inline-flex items-center gap-0.5">
                    View Order
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
