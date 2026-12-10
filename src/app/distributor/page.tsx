import React from "react";
import Link from "next/link";
import {
  Receipt,
  ClipboardList,
  Boxes,
  Truck,
  ShoppingCart,
  Store,
  ArrowUpRight,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatNPR } from "@/lib/utils";
import { SecondarySalesChart } from "@/components/distributor/dashboard/SecondarySalesChart";
import { GodownStockBreakdown } from "@/components/distributor/dashboard/GodownStockBreakdown";
import { OperationsQueueCard } from "@/components/distributor/dashboard/OperationsQueueCard";
import { InventoryAlertsCard } from "@/components/distributor/dashboard/InventoryAlertsCard";
import { getDistributorDashboardData } from "@/lib/distributor/dashboard";
import { requireDistributorAdminContext } from "@/lib/distributor/warehouses";

export const dynamic = "force-dynamic";

export default async function DistributorDashboardPage() {
  const auth = await requireDistributorAdminContext();

  if (!auth.ok) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-800">
        {auth.error}
      </div>
    );
  }

  const data = await getDistributorDashboardData(auth.organizationId);

  // 1. Secondary Sales KPI
  const totalInvoicedNPR = data.invoices.reduce(
    (sum, inv) => sum + inv.Total_Amount_NPR,
    0,
  );
  const totalInvoicedCases = data.invoices.reduce(
    (sum, inv) => sum + inv.Total_Cases,
    0,
  );

  // 2. Pending Sales Orders KPI
  const pendingSalesOrders = data.salesOrders.filter(
    (o) => o.status === "pending_billing",
  );
  const pendingSalesCases = pendingSalesOrders.reduce(
    (sum, o) => sum + o.volumeCases,
    0,
  );
  const pendingSalesValue = pendingSalesOrders.reduce(
    (sum, o) =>
      sum + o.items.reduce((s, item) => s + item.cases * item.unitPriceNPR, 0),
    0,
  );

  // 3. Godown Stock KPI
  const totalStockValue = data.stock.reduce(
    (sum, item) => sum + item.cases * (item.ratePerCase ?? 0),
    0,
  );
  const totalStockCases = data.stock.reduce((sum, item) => sum + item.cases, 0);
  const actionRequiredSkus = data.stock.filter(
    (s) => s.status === "low_stock" || s.status === "out_of_stock",
  ).length;

  // 4. Inbound Deliveries KPI
  const inTransitReceipts = data.receipts.filter(
    (r) => r.Status === "in_transit",
  );
  const inTransitCases = inTransitReceipts.reduce(
    (sum, r) => sum + r.Total_Cases,
    0,
  );
  const exceptionReceipts = data.receipts.filter(
    (r) => r.Status === "exception",
  ).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Distributor Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {data.organizationName} ({data.organizationCode}) &bull;{" "}
            {data.warehouseNames}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/distributor/orders">
            <Button
              size="sm"
              className="bg-slate-900 hover:bg-slate-800 text-white shadow-2xs text-xs h-8"
            >
              <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
              Create Purchase Order
            </Button>
          </Link>
          <Link href="/distributor/retailer-orders">
            <Button
              size="sm"
              variant="outline"
              className="border-slate-200 text-slate-700 hover:bg-slate-50 text-xs h-8"
            >
              <ClipboardList className="w-3.5 h-3.5 mr-1.5" />
              Sales Orders
            </Button>
          </Link>
          <Link href="/distributor/sales/new">
            <Button
              size="sm"
              variant="outline"
              className="border-slate-200 text-slate-700 hover:bg-slate-50 text-xs h-8"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              New Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* Top 4 Compact Bento KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Secondary Sales */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <Receipt className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Secondary Sales
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {formatNPR(totalInvoicedNPR)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {data.invoices.length} Invoices &bull; {totalInvoicedCases} Cases
            </div>
          </div>
        </div>

        {/* Card 2: Pending Sales Orders */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Pending Sales Orders
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {pendingSalesOrders.length} Orders
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {pendingSalesCases} Cases &bull; Est.{" "}
              {formatNPR(pendingSalesValue)}
            </div>
          </div>
        </div>

        {/* Card 3: Godown Stock Value */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Boxes className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Inventory Value
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {formatNPR(totalStockValue)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {totalStockCases} Cases &bull; {actionRequiredSkus} SKUs need
              reorder
            </div>
          </div>
        </div>

        {/* Card 4: Inbound Deliveries */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Inbound Deliveries
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {inTransitReceipts.length} In-Transit
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {inTransitCases} Cases arriving &bull; {exceptionReceipts} GRN
              exceptions
            </div>
          </div>
        </div>
      </div>

      {/* Charts & Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <SecondarySalesChart trendData={data.trendData} />
        </div>
        <div className="lg:col-span-5">
          <GodownStockBreakdown stock={data.stock} />
        </div>
      </div>

      {/* Operational Queue & Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <OperationsQueueCard
            salesOrders={data.salesOrders}
            receipts={data.receipts}
            purchaseOrders={data.purchaseOrders}
          />
        </div>
        <div className="lg:col-span-1">
          <InventoryAlertsCard stock={data.stock} />
        </div>
      </div>

      {/* Bottom Row: Recent Secondary Invoices & Top Retailers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Invoices */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Recent Invoices
                </h2>
                <p className="text-xs text-slate-500">
                  Latest secondary sales billed to retailers
                </p>
              </div>
            </div>
            <Link
              href="/distributor/sales"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
            >
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Invoice</th>
                  <th className="py-2.5 px-4">Retailer</th>
                  <th className="py-2.5 px-4 text-right">Cases</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data.invoices.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-slate-400"
                    >
                      No invoices recorded yet.
                    </td>
                  </tr>
                ) : (
                  data.invoices.slice(0, 5).map((inv) => (
                    <tr
                      key={inv.Invoice_ID}
                      className="hover:bg-slate-50/70"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        <div>{inv.Invoice_No}</div>
                        <div className="text-[11px] font-normal text-slate-400">
                          {inv.Invoice_Date}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">
                          {inv.Retailer_Name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {inv.Beat}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                        {inv.Total_Cases}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatNPR(inv.Total_Amount_NPR)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Retailers */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Top Active Retailers
                </h2>
                <p className="text-xs text-slate-500">
                  Highest order frequency across assigned beats
                </p>
              </div>
            </div>
            <Link
              href="/distributor/retailers"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
            >
              Directory <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {data.topRetailers.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-slate-400">
                No retailers onboarded yet.
              </div>
            ) : (
              data.topRetailers.map((ret) => (
                <div
                  key={ret.Retailer_ID}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {ret.Name}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {ret.Code}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {ret.Beat}
                      {ret.Proprietor ? ` • ${ret.Proprietor}` : ""}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-semibold text-slate-900 tabular-nums">
                        {ret.Total_Orders ?? 0} Orders
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        ret.Status === "active"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-medium"
                          : "bg-slate-100 text-slate-600 border-slate-200 text-[10px] font-medium"
                      }
                    >
                      {ret.Status === "active" ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
