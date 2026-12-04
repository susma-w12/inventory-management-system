"use client";

import React from "react";
import { OrderWithDetails } from "./OrderDetailsSheet";
import { DistributorOrderStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface OrdersTableProps {
  orders: OrderWithDetails[];
  onViewOrder: (order: OrderWithDetails) => void;
  onApproveOrder: (order: OrderWithDetails) => void;
  onRejectOrder: (order: OrderWithDetails) => void;
  onCreateDispatch: (order: OrderWithDetails) => void;
}

export function OrdersTable({
  orders,
  onViewOrder,
  onApproveOrder,
  onRejectOrder,
  onCreateDispatch,
}: OrdersTableProps) {
  const renderStatus = (status: DistributorOrderStatus | string) => {
    switch (status) {
      case "submitted":
        return (
          <Badge className="bg-amber-100 text-amber-800 border-transparent">
            Pending
          </Badge>
        );
      case "approved":
        return (
          <Badge className="bg-blue-100 text-blue-800 border-transparent">
            Approved
          </Badge>
        );
      case "partly_dispatched":
        return (
          <Badge className="bg-indigo-100 text-indigo-800 border-transparent">
            Partly Dispatched
          </Badge>
        );
      case "dispatched":
        return (
          <Badge className="bg-sky-100 text-sky-800 border-transparent">
            Dispatched
          </Badge>
        );
      case "completed":
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-transparent">
            Completed
          </Badge>
        );
      case "rejected":
        return (
          <Badge className="bg-red-100 text-red-800 border-transparent">
            Rejected
          </Badge>
        );
      case "cancelled":
        return (
          <Badge className="bg-slate-100 text-slate-700 border-transparent">
            Cancelled
          </Badge>
        );
      default:
        return (
          <Badge className="bg-slate-100 text-slate-700 border-transparent">
            {status}
          </Badge>
        );
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-medium text-slate-500">
              <th className="py-2.5 px-3 w-[100px] font-semibold text-slate-600 whitespace-nowrap">
                Order ID
              </th>
              <th className="py-2.5 px-3 min-w-[160px] font-semibold text-slate-600">
                Distributor
              </th>
              <th className="py-2.5 px-3 w-[120px] font-semibold text-slate-600 whitespace-nowrap">
                Requested Date
              </th>
              <th className="py-2.5 px-3 w-[130px] font-semibold text-slate-600 whitespace-nowrap">
                Volume
              </th>
              <th className="py-2.5 px-3 w-[120px] font-semibold text-slate-600 whitespace-nowrap">
                Linked Shipments
              </th>
              <th className="py-2.5 px-3 w-[130px] font-semibold text-slate-600 whitespace-nowrap">
                Order Status
              </th>
              <th className="py-2.5 px-3 w-[200px] text-right font-semibold text-slate-600 whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <p className="text-sm font-medium text-slate-600">
                      No distributor orders found
                    </p>
                    <p className="text-xs text-slate-400">
                      Try adjusting your filters, search terms, or status tab.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const isPending = order.Status === "submitted";
                const isApproved = order.Status === "approved";
                const isPartlyDispatched = order.Status === "partly_dispatched";
                const canDispatch = isApproved || isPartlyDispatched;

                const skuCount = order.lines.length;
                const totalCases = order.totalOrderedCases || 0;

                return (
                  <tr
                    key={order.Distributor_Order_ID}
                    onClick={() => onViewOrder(order)}
                    className="transition-colors hover:bg-slate-50/80 cursor-pointer bg-white"
                  >
                    {/* Order ID */}
                    <td className="py-3 px-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {order.poNumber || order.Distributor_Order_ID.slice(0, 8).toUpperCase()}
                    </td>

                    {/* Distributor (Clean Name Only, No Code, No PAN) */}
                    <td className="py-3 px-3 font-medium text-slate-900">
                      {order.distributor?.Name || order.Distributor_ID}
                    </td>

                    {/* Requested Delivery Date (No calendar icon) */}
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {order.Requested_Date || "Immediate"}
                    </td>

                    {/* Volume (e.g. 24 Cases • 2 SKUs) */}
                    <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {totalCases} Cases • {skuCount} {skuCount === 1 ? "SKU" : "SKUs"}
                    </td>

                    {/* Linked Shipments */}
                    <td className="py-3 px-3 text-slate-600">
                      {order.linkedTransfers.length === 0 ? (
                        <span className="text-slate-400">None</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1">
                          {order.linkedTransfers.map((t) => (
                            <span
                              key={t.Transfer_ID}
                              className="inline-flex items-center text-[10.5px] font-mono font-medium text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded"
                            >
                              {t.Reference_No}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* Order Status (Shadcn Badge, no dots) */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {renderStatus(order.Status)}
                    </td>

                    {/* Workflow Actions (standard size="sm") */}
                    <td
                      className="py-3 px-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {/* Status: SUBMITTED (Company sees Pending Approval) -> Small Outline Buttons */}
                        {isPending && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => onApproveOrder(order)}
                              className="h-7 px-2 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-slate-200 hover:border-emerald-200"
                              title="Approve Order"
                            >
                              Approve
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => onRejectOrder(order)}
                              className="h-7 px-2 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-slate-200 hover:border-rose-200"
                              title="Reject Order"
                            >
                              Reject
                            </Button>
                          </>
                        )}

                        {/* Status: APPROVED or PARTLY DISPATCHED -> Solid Primary Button (No Icon) */}
                        {canDispatch && (
                          <Button
                            type="button"
                            variant="default"
                            size="sm"
                            onClick={() => onCreateDispatch(order)}
                            className="h-7 px-2.5 text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-xs"
                            title="Create Dispatch Consignment"
                          >
                            Dispatch
                          </Button>
                        )}

                        {/* View Details Button (Ghost button) */}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => onViewOrder(order)}
                          className="h-7 px-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                        >
                          View Details
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
