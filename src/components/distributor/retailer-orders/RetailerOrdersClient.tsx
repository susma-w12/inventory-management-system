"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  Clock,
  Boxes,
  Banknote,
  Search,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  RouteCombobox,
  RouteOption,
} from "@/components/distributor/retailers/RouteCombobox";
import type { DistributorRetailerOrderItem } from "@/lib/distributor/retailer-orders";

interface RetailerOrdersClientProps {
  initialOrders: DistributorRetailerOrderItem[];
}

export function RetailerOrdersClient({
  initialOrders,
}: RetailerOrdersClientProps) {
  const router = useRouter();
  const orders = initialOrders;
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoute, setSelectedRoute] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Extract distinct routes for combobox
  const routeOptions = useMemo<RouteOption[]>(() => {
    const routeCounts = new Map<string, number>();
    orders.forEach((o) => {
      const r = o.route || "General";
      routeCounts.set(r, (routeCounts.get(r) || 0) + 1);
    });
    return Array.from(routeCounts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([beat, count]) => ({
        value: beat,
        count,
      }));
  }, [orders]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (selectedRoute !== "all" && order.route !== selectedRoute) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesNo = order.orderNumber.toLowerCase().includes(q);
        const matchesRetailer = order.retailerName.toLowerCase().includes(q);
        const matchesCode = order.retailerCode.toLowerCase().includes(q);
        const matchesSalesman = order.salesmanName.toLowerCase().includes(q);
        const matchesRoute = order.route.toLowerCase().includes(q);
        return (
          matchesNo ||
          matchesRetailer ||
          matchesCode ||
          matchesSalesman ||
          matchesRoute
        );
      }
      return true;
    });
  }, [orders, selectedRoute, searchQuery]);

  // Pagination
  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedOrders = filteredOrders.slice(startIndex, startIndex + pageSize);

  const pendingOrders = orders.filter((o) => o.status === "pending_billing");
  const totalPendingOrders = pendingOrders.length;
  const totalPendingCases = pendingOrders.reduce(
    (sum, o) => sum + o.volumeCases,
    0,
  );
  const totalPendingValueNPR = pendingOrders.reduce(
    (sum, o) =>
      sum +
      o.items.reduce(
        (itemSum, item) => itemSum + item.cases * item.unitPriceNPR,
        0,
      ),
    0,
  );

  return (
    <div className="space-y-5">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Sales Orders
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Orders booked by salesmen in the field, awaiting billing and dispatch.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/distributor/sales/new">
            <Button
              size="sm"
              className="bg-slate-900 hover:bg-slate-800 text-white shadow-xs text-xs h-9 px-3.5"
            >
              + Create Direct Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. Compact Bento Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Pending Invoices */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white border border-slate-200 rounded-xl shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-amber-50/70 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Pending Invoices
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {totalPendingOrders} Orders
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Awaiting processing
            </div>
          </div>
        </div>

        {/* Card 2: Queued Volume */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white border border-slate-200 rounded-xl shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Boxes className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Queued Volume
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {totalPendingCases} Cases
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              To be picked &amp; dispatched
            </div>
          </div>
        </div>

        {/* Card 3: Queued Value */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white border border-slate-200 rounded-xl shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Banknote className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Queued Value
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              NPR {totalPendingValueNPR.toLocaleString("en-US")}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Estimated invoice value
            </div>
          </div>
        </div>
      </div>

      {/* 3. Toolbar: Search & Route Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            type="text"
            placeholder="Search order no, retailer, code, or salesman..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-9 h-9 text-xs bg-white border-slate-200 shadow-2xs placeholder:text-slate-400"
          />
        </div>

        <RouteCombobox
          routes={routeOptions}
          selectedRoute={selectedRoute}
          totalCount={orders.length}
          onSelectRoute={(val: string) => {
            setSelectedRoute(val);
            setCurrentPage(1);
          }}
        />
      </div>

      {/* 4. Table */}
      <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-2xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 font-semibold">
            <tr>
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Retailer Store</th>
              <th className="py-3 px-4">Salesman Name</th>
              <th className="py-3 px-4">Order Date</th>
              <th className="py-3 px-4 text-right">Volume</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  <ClipboardList className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-xs font-medium text-slate-600">
                    No retailer orders found
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Try adjusting your search query or route filter.
                  </p>
                </td>
              </tr>
            ) : (
              paginatedOrders.map((order) => {
                const statusBadge =
                  order.rawStatus === "INVOICED" ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Invoiced
                    </span>
                  ) : order.rawStatus === "PARTLY_INVOICED" ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                      Partly Invoiced
                    </span>
                  ) : order.rawStatus === "CANCELLED" ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                      Cancelled
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                      Pending Invoice
                    </span>
                  );

                return (
                  <tr
                    key={order.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <span className="font-mono font-semibold text-slate-900">
                        {order.orderNumber}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {order.retailerName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5">
                        <span>{order.retailerCode}</span>
                        <span>&bull;</span>
                        <span className="font-sans text-slate-400">
                          {order.route}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">
                        {order.salesmanName}
                      </div>
                      {order.salesmanPhone && (
                        <div className="text-[10.5px] text-slate-400 font-mono">
                          {order.salesmanPhone}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono">
                      {order.orderDate}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {order.volumeCases} Cases
                      </span>
                      <div className="text-[10.5px] text-slate-400">
                        {order.items.length} SKU{order.items.length > 1 ? "s" : ""}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">{statusBadge}</td>
                    <td className="py-3 px-4 text-right">
                      {order.status === "pending_billing" ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            router.push(
                              `/distributor/sales/new?orderId=${encodeURIComponent(
                                order.orderNumber,
                              )}`,
                            )
                          }
                          className="text-xs h-7 px-3 bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs font-medium"
                        >
                          Process Order
                          <ArrowRight className="w-3 h-3 ml-1 text-slate-400" />
                        </Button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 5. Pagination */}
      {filteredOrders.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-1">
          <div>
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {startIndex + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-slate-800">
              {Math.min(startIndex + pageSize, filteredOrders.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-800">
              {filteredOrders.length}
            </span>{" "}
            retailer orders
          </div>

          <Pagination className="justify-end w-auto mx-0">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }).map((_, i) => (
                <PaginationItem key={i}>
                  <PaginationLink
                    isActive={safePage === i + 1}
                    onClick={() => setCurrentPage(i + 1)}
                  >
                    {i + 1}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
