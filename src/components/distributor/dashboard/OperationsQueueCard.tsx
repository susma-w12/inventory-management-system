"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Truck,
  ShoppingCart,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  FieldRetailerOrder,
  DistributorReceipt,
} from "@/types";
import { DistributorPrimaryOrderView } from "@/lib/mockData";
import { formatNPR } from "@/lib/utils";

interface OperationsQueueCardProps {
  salesOrders: FieldRetailerOrder[];
  receipts: DistributorReceipt[];
  purchaseOrders: DistributorPrimaryOrderView[];
}

export function OperationsQueueCard({
  salesOrders,
  receipts,
  purchaseOrders,
}: OperationsQueueCardProps) {
  const [activeTab, setActiveTab] = useState<"sales_orders" | "inbound" | "purchase_orders">(
    "sales_orders"
  );

  const pendingSalesCount = salesOrders.filter((o) => o.status === "pending_billing").length;
  const inTransitCount = receipts.filter((r) => r.Status === "in_transit").length;
  const activePoCount = purchaseOrders.filter(
    (po) => po.status === "submitted" || po.status === "approved" || po.status === "dispatched"
  ).length;

  const viewAllHref =
    activeTab === "sales_orders"
      ? "/distributor/retailer-orders"
      : activeTab === "inbound"
      ? "/distributor/receipts"
      : "/distributor/orders";

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden flex flex-col">
      {/* Header + Tabs */}
      <div className="px-5 pt-4 pb-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("sales_orders")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === "sales_orders"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Sales Orders
            {pendingSalesCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-amber-100 text-amber-800 tabular-nums">
                {pendingSalesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("inbound")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === "inbound"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            Inbound GRNs
            {inTransitCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-blue-100 text-blue-800 tabular-nums">
                {inTransitCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("purchase_orders")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === "purchase_orders"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Purchase Orders
            {activePoCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-slate-200 text-slate-800 tabular-nums">
                {activePoCount}
              </span>
            )}
          </button>
        </div>

        <Link
          href={viewAllHref}
          className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 self-end sm:self-auto"
        >
          Open Full Queue <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Tab Content */}
      <div className="divide-y divide-slate-100 flex-1">
        {activeTab === "sales_orders" &&
          salesOrders.slice(0, 5).map((order) => {
            const estValue = order.items.reduce(
              (sum, item) => sum + item.cases * item.unitPriceNPR,
              0
            );
            const isPending = order.status === "pending_billing";
            return (
              <div
                key={order.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-900 tabular-nums">
                      {order.orderNumber}
                    </span>
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {order.retailerName}
                    </span>
                    <Badge
                      variant="outline"
                      className={
                        isPending
                          ? "bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-medium"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-medium"
                      }
                    >
                      {isPending ? "Pending Invoice" : "Invoiced"}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Route: {order.route} &bull; Rep: {order.salesmanName} &bull; {order.orderDate}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 self-end sm:self-center">
                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-900 tabular-nums">
                      {formatNPR(estValue)}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {order.volumeCases} Cases
                    </div>
                  </div>
                  <Link
                    href="/distributor/retailer-orders"
                    className="px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    {isPending ? "Invoice" : "View"}
                  </Link>
                </div>
              </div>
            );
          })}

        {activeTab === "inbound" &&
          receipts.slice(0, 5).map((rcp) => {
            const statusConfig =
              rcp.Status === "in_transit"
                ? {
                    label: "In-Transit",
                    cls: "bg-blue-50 text-blue-700 border-blue-200",
                    icon: Clock,
                  }
                : rcp.Status === "exception"
                ? {
                    label: "Exception",
                    cls: "bg-rose-50 text-rose-700 border-rose-200",
                    icon: AlertTriangle,
                  }
                : {
                    label: "Completed",
                    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
                    icon: CheckCircle2,
                  };

            return (
              <div
                key={rcp.Receipt_ID}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-900 tabular-nums">
                      {rcp.Reference_No}
                    </span>
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {rcp.From_Location_Name}
                    </span>
                    <Badge
                      variant="outline"
                      className={`${statusConfig.cls} text-[10px] font-medium`}
                    >
                      {statusConfig.label}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Vehicle: {rcp.Vehicle_No} ({rcp.Driver_Name}) &bull; Dispatched{" "}
                    {rcp.Dispatched_Date}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 self-end sm:self-center">
                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-900 tabular-nums">
                      {rcp.Total_Cases} Cases
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {rcp.SKU_Count} SKUs
                    </div>
                  </div>
                  <Link
                    href="/distributor/receipts"
                    className="px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    {rcp.Status === "in_transit" ? "Receive GRN" : "View GRN"}
                  </Link>
                </div>
              </div>
            );
          })}

        {activeTab === "purchase_orders" &&
          purchaseOrders.slice(0, 5).map((po) => {
            const statusMap: Record<string, { label: string; cls: string }> = {
              submitted: { label: "Submitted", cls: "bg-amber-50 text-amber-700 border-amber-200" },
              approved: { label: "Approved", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
              dispatched: { label: "Dispatched", cls: "bg-blue-50 text-blue-700 border-blue-200" },
              received: { label: "Received", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
              rejected: { label: "Rejected", cls: "bg-rose-50 text-rose-700 border-rose-200" },
            };
            const st = statusMap[po.status] ?? {
              label: po.status,
              cls: "bg-slate-50 text-slate-700 border-slate-200",
            };

            return (
              <div
                key={po.orderId}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-900 tabular-nums">
                      {po.orderNumber}
                    </span>
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {po.destinationWarehouse}
                    </span>
                    <Badge variant="outline" className={`${st.cls} text-[10px] font-medium`}>
                      {st.label}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Issued: {po.orderDate} &bull; Req. Delivery: {po.requiredDeliveryDate}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 self-end sm:self-center">
                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-900 tabular-nums">
                      {formatNPR(po.orderValueNPR)}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {po.totalCases} Cases &bull; {po.skuCount} SKUs
                    </div>
                  </div>
                  <Link
                    href="/distributor/orders"
                    className="px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    View PO
                  </Link>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
