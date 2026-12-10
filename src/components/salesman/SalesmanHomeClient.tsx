"use client";

import React from "react";
import Link from "next/link";
import {
  Plus,
  Store,
  ClipboardCheck,
  Clock,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Package,
  Calendar,
} from "lucide-react";
import { SalesmanStatusBadge } from "@/components/salesman/SalesmanStatusBadge";
import type { SalesmanHomeData } from "@/lib/salesman/orders";

export function SalesmanHomeClient({ data }: { data: SalesmanHomeData }) {
  const {
    profile,
    todayLabel,
    assignedRetailersCount,
    ordersTodayCount,
    pendingOrdersCount,
    invoicedOrdersCount,
    recentOrders,
    recentRetailers,
  } = data;

  return (
    <div className="space-y-6">
      {/* Unboxed Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Namaste, {profile.name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Salesman: {profile.employeeCode} &bull; Beat: {profile.territory}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{todayLabel}</span>
          </span>
          <Link
            href="/salesman/orders/new"
            className="inline-flex items-center justify-center gap-1.5 bg-[#162B4C] hover:bg-[#1e3a66] active:scale-[0.99] transition-all text-white font-semibold text-xs h-9 px-4 rounded-lg shadow-xs shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Create Retailer Order</span>
          </Link>
        </div>
      </div>

      {/* Bento KPI Cards */}
      <section
        aria-label="Daily Summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Store className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Assigned Retailers
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {assignedRetailersCount}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-blue-50/70 border border-blue-200/70 text-blue-700 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Orders Today
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {ordersTodayCount}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-amber-50/70 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Pending Orders
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {pendingOrdersCount}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-emerald-50/70 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Invoiced Orders
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {invoicedOrdersCount}
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Content on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Recently Submitted Orders */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#162B4C]">
              Recently Submitted Orders
            </h2>
            <Link
              href="/salesman/orders"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-0.5"
            >
              <span>View all</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
              No retailer orders submitted yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentOrders.map((order) => {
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
                          <span className="text-[11px] text-slate-400">
                            &bull;
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {order.submittedDateLabel}, {order.submittedTimeLabel}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-800 truncate mt-1">
                          {order.retailerName}
                        </p>
                      </div>
                      <SalesmanStatusBadge status={order.status} />
                    </div>

                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Package className="w-3.5 h-3.5 text-slate-400" />
                        <span className="tabular-nums font-medium text-slate-700">
                          {order.items.length} SKUs
                        </span>
                        <span>&bull;</span>
                        <span className="tabular-nums">{totalCases} Cases</span>
                      </span>
                      <span className="text-[11px] font-medium text-slate-600 flex items-center gap-0.5">
                        Details
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Assigned Retailers */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#162B4C]">
              Assigned Retailers
            </h2>
            <Link
              href="/salesman/retailers"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-0.5"
            >
              <span>All retailers</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentRetailers.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
              No retailers assigned to you yet.
            </div>
          ) : (
            <div className="space-y-2">
              {recentRetailers.map((retailer) => (
                <div
                  key={retailer.id}
                  className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#162B4C] truncate">
                      {retailer.shopName}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {retailer.area}
                      </span>
                      <span>&bull;</span>
                      <span className="truncate">
                        {retailer.lastVisitedLabel}
                      </span>
                    </div>
                  </div>
                  <Link
                    href={`/salesman/orders/new?retailerId=${retailer.id}`}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#162B4C] text-xs font-semibold transition-colors"
                  >
                    Book Order
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
