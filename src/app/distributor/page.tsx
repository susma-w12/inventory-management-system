"use client";

import React from "react";
import Link from "next/link";
import {
  PackageCheck,
  ShoppingCart,
  Boxes,
  Receipt,
  ArrowRight,
  Truck,
  AlertTriangle,
  Store,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  MOCK_DISTRIBUTOR_RECEIPTS,
  MOCK_SECONDARY_INVOICES,
  MOCK_DISTRIBUTOR_PRIMARY_ORDERS,
  MOCK_DISTRIBUTOR_GODOWN_STOCK,
} from "@/lib/mockData";

export default function DistributorDashboardPage() {
  const pendingReceipts = MOCK_DISTRIBUTOR_RECEIPTS.filter(
    (r) => r.Status === "in_transit"
  );
  const activeOrders = MOCK_DISTRIBUTOR_PRIMARY_ORDERS.filter(
    (o) => o.status === "submitted" || o.status === "dispatched"
  );
  const lowStockItems = MOCK_DISTRIBUTOR_GODOWN_STOCK.filter(
    (s) => s.status === "low_stock" || s.status === "out_of_stock"
  );
  const totalGodownCases = MOCK_DISTRIBUTOR_GODOWN_STOCK.reduce(
    (sum, item) => sum + item.cases,
    0
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Distributor Operations
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Kathmandu Suppliers (DIS-KTM-01) &bull; Teku Godown Facility (WH-DWH-01)
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2.5">
          <Link href="/distributor/orders">
            <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white shadow-xs text-xs">
              <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
              Place Order to Company
            </Button>
          </Link>
          <Link href="/distributor/sales">
            <Button size="sm" variant="outline" className="border-slate-200 text-xs">
              <Receipt className="w-3.5 h-3.5 mr-1.5" />
              New Retailer Sale
            </Button>
          </Link>
        </div>
      </div>

      {/* Operational KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Today's Secondary Sales */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Today's Secondary Sales
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">36 Cases</div>
          <div className="text-xs text-slate-500 mt-1">
            NPR 86,400 across 4 retailer dispatches
          </div>
        </div>

        {/* Metric 2: Teku Godown Stock */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Teku Godown Stock
            </span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {totalGodownCases} Cases
          </div>
          <div className="text-xs text-slate-500 mt-1">
            4 of 5 catalog SKUs available on-hand
          </div>
        </div>

        {/* Metric 3: Inbound Consignments (Awaiting GRN) */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Inbound Consignments
            </span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {pendingReceipts.length} Consignment
          </div>
          <div className="text-xs text-slate-500 mt-1">
            30 Cases In-Transit from Birgunj Hub
          </div>
        </div>

        {/* Metric 4: Active Primary Orders */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Primary Orders
            </span>
            <div className="p-2 rounded-lg bg-purple-50 text-purple-600 border border-purple-100">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {activeOrders.length} Active
          </div>
          <div className="text-xs text-slate-500 mt-1">
            1 Pending Approval &bull; 1 In-Transit
          </div>
        </div>
      </div>

      {/* Main Grid: Inbound Consignments & Low Stock Warnings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Inbound Consignments (Awaiting GRN) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Inbound Dispatches Awaiting GRN
                </h2>
                <p className="text-xs text-slate-500">
                  Incoming consignments dispatched from Company Central &amp; Regional Depots
                </p>
              </div>
              <Link href="/distributor/receipts">
                <Button variant="ghost" size="sm" className="text-xs text-slate-600 hover:text-slate-900">
                  View All Receipts <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {pendingReceipts.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No pending consignments in transit.
                </div>
              ) : (
                pendingReceipts.map((receipt) => (
                  <div
                    key={receipt.Receipt_ID}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-slate-900 font-mono">
                          {receipt.Reference_No}
                        </span>
                        <Badge
                          variant="outline"
                          className="bg-amber-50 text-amber-700 border-amber-200 text-[10px]"
                        >
                          In-Transit
                        </Badge>
                      </div>
                      <div className="text-xs text-slate-600">
                        From: <span className="font-medium text-slate-800">{receipt.From_Location_Name}</span> ({receipt.From_City})
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Dispatched on {receipt.Dispatched_Date} &bull; Vehicle: {receipt.Vehicle_No} ({receipt.Driver_Name})
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right sm:pr-2">
                        <div className="font-semibold text-xs text-slate-900">
                          {receipt.Total_Cases} Cases
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {receipt.SKU_Count} SKUs
                        </div>
                      </div>
                      <Link href="/distributor/receipts">
                        <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white text-xs">
                          Receive Goods
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Secondary Sales Invoices */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Recent Secondary Sales Invoices
                </h2>
                <p className="text-xs text-slate-500">
                  Sales orders delivered and invoiced to retail outlets across Kathmandu
                </p>
              </div>
              <Link href="/distributor/sales">
                <Button variant="ghost" size="sm" className="text-xs text-slate-600 hover:text-slate-900">
                  View All Sales <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-medium text-slate-500">
                    <th className="py-2.5 px-4 font-semibold">Invoice No</th>
                    <th className="py-2.5 px-4 font-semibold">Retailer Outlet</th>
                    <th className="py-2.5 px-4 font-semibold">Volume</th>
                    <th className="py-2.5 px-4 font-semibold">Total Amount</th>
                    <th className="py-2.5 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {MOCK_SECONDARY_INVOICES.slice(0, 3).map((inv) => (
                    <tr key={inv.Invoice_ID} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-slate-900">
                        {inv.Invoice_No}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{inv.Retailer_Name}</div>
                        <div className="text-[11px] text-slate-400">{inv.Beat}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{inv.Total_Cases} Cases</div>
                        <div className="text-[11px] text-slate-400">{inv.SKU_Count} SKUs</div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        NPR {inv.Total_Amount_NPR.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant="outline"
                          className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]"
                        >
                          Invoiced
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Godown Stock Health & Low Stock Alerts */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">
                Godown Stock Health
              </h2>
              <Link href="/distributor/inventory">
                <span className="text-[11px] font-medium text-blue-600 hover:underline">
                  Full Ledger &rarr;
                </span>
              </Link>
            </div>

            <div className="divide-y divide-slate-100 mt-1">
              {MOCK_DISTRIBUTOR_GODOWN_STOCK.map((item) => (
                <div key={item.variantId} className="py-3 flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <div className="font-medium text-xs text-slate-900 truncate">
                      {item.variantName}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {item.skuCode} &bull; Batch {item.batchCode}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-xs text-slate-900">
                      {item.cases} Cases
                    </div>
                    {item.status === "healthy" && (
                      <span className="text-[10px] text-emerald-600 font-medium">Available</span>
                    )}
                    {item.status === "low_stock" && (
                      <span className="text-[10px] text-amber-600 font-medium">Low Stock</span>
                    )}
                    {item.status === "out_of_stock" && (
                      <span className="text-[10px] text-rose-600 font-medium">Out of Stock</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {lowStockItems.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-100">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs flex items-start gap-2 text-amber-800">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <span className="font-semibold">{lowStockItems.length} SKUs require replenishment.</span>
                    <p className="text-[11px] text-amber-700 mt-0.5">
                      Place a primary purchase order to the Central Hub to avoid retail delivery stockouts.
                    </p>
                    <Link href="/distributor/orders" className="inline-block mt-2 font-semibold text-amber-900 hover:underline">
                      Reorder from Principal &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
