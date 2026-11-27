"use client";

import React from "react";
import {
  ShoppingCart,
  Calendar,
  CheckCircle2,
  XCircle,
  Truck,
  Clock,
  AlertTriangle,
  Building2,
  Package,
  Layers,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import {
  DistributorOrder,
  DistributorOrderLine,
  Distributor,
  ProductVariant,
  Transfer,
  DistributorOrderStatus,
} from "@/types";
import { formatNepalDate } from "@/lib/utils";
import { MOCK_LOCATIONS } from "@/lib/mockData";

export interface OrderLineWithFulfillment extends DistributorOrderLine {
  variant?: ProductVariant;
  unitFactor?: number;
  caseUnit?: string;
  baseUnit?: string;
  orderedCases: number;
  dispatchedQty: number; // in base units
  dispatchedCases: number;
  remainingQty: number; // in base units
  remainingCases: number;
  receivedQty: number; // in base units
  receivedCases: number;
}

export interface OrderWithDetails extends DistributorOrder {
  distributor?: Distributor;
  lines: OrderLineWithFulfillment[];
  linkedTransfers: Transfer[];
  derivedStatus: DistributorOrderStatus;
  totalOrderedCases: number;
  totalDispatchedCases: number;
  totalRemainingCases: number;
}

interface OrderDetailsSheetProps {
  order: OrderWithDetails | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove: (order: OrderWithDetails) => void;
  onReject: (order: OrderWithDetails) => void;
  onCreateDispatch: (order: OrderWithDetails) => void;
}

export function OrderDetailsSheet({
  order,
  isOpen,
  onClose,
  onApprove,
  onReject,
  onCreateDispatch,
}: OrderDetailsSheetProps) {
  if (!order) return null;

  const getLocationName = (locationId: string) => {
    return MOCK_LOCATIONS.find((l) => l.Location_ID === locationId)?.Name || locationId;
  };

  const getDaysInTransit = (dispatchedAt: string) => {
    const diff = new Date().getTime() - new Date(dispatchedAt).getTime();
    return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)));
  };

  const renderStatus = (status: DistributorOrderStatus | string) => {
    switch (status) {
      case "submitted":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Pending Approval
          </span>
        );
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
            Approved
          </span>
        );
      case "partly_dispatched":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            Partly Dispatched
          </span>
        );
      case "dispatched":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Dispatched
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Completed
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            Rejected
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            {status}
          </span>
        );
    }
  };

  const isPending = order.Status === "submitted";
  const canDispatch =
    order.Status === "approved" ||
    order.Status === "partly_dispatched" ||
    (order.Status !== "rejected" &&
      order.Status !== "cancelled" &&
      order.totalRemainingCases > 0);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <div>
            <span className="font-mono text-sm font-semibold text-slate-900">
              {order.Distributor_Order_ID.toUpperCase()}
            </span>
            <span className="text-[11px] text-slate-500 block font-normal">
              Primary Distributor Purchase Order
            </span>
          </div>
        </div>
      }
    >
      <div className="p-6 space-y-6 text-xs">
        {/* Status & Quick Action Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div>
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-1">
              Order Lifecycle Status
            </span>
            {renderStatus(order.Status)}
          </div>

          <div className="flex items-center gap-2">
            {isPending && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onApprove(order);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve Order
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onReject(order);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 shadow-2xs transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject
                </button>
              </>
            )}

            {canDispatch && (
              <button
                type="button"
                onClick={() => {
                  onCreateDispatch(order);
                  onClose();
                }}
                className="inline-flex items-center px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#162B4C] text-white hover:bg-[#0F1D33] shadow-2xs transition-colors"
              >
                Create Dispatch
              </button>
            )}
          </div>
        </div>

        {/* Rejection Alert */}
        {order.Status === "rejected" && order.Rejection_Reason && (
          <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-xl text-xs space-y-1">
            <span className="font-semibold flex items-center gap-1.5 text-rose-700">
              <AlertTriangle className="w-4 h-4" /> Reason for Rejection
            </span>
            <p className="text-rose-900 leading-relaxed pl-5.5">
              {order.Rejection_Reason}
            </p>
          </div>
        )}

        {/* Distributor & Date Information */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-slate-400">
              Distributor Account
            </div>
            <div className="font-medium text-slate-900 text-xs">
              {order.distributor?.Name || "Distributor"}
            </div>
            <div className="text-[11px] text-slate-500">
              Contact: {order.distributor?.Contact || "Primary Godown"}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-slate-400">
              Fulfillment Schedule
            </div>
            <div className="font-medium text-slate-900 text-xs flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Req Date: {order.Requested_Date || "Immediate"}
            </div>
            <div className="text-[11px] text-slate-500">
              Order Placed: {formatNepalDate(order.Created_At)}
            </div>
          </div>
        </div>

        {/* SKUs & Fulfillment Matrix */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Ordered SKUs &amp; Fulfillment Balance ({order.lines.length})
            </h4>
            <span className="text-[11px] text-slate-500 font-medium">
              Total Ordered: {order.totalOrderedCases} Cases
            </span>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium text-[11px]">
                  <th className="py-2.5 px-3">SKU Variant</th>
                  <th className="py-2.5 px-3 text-center">Ordered</th>
                  <th className="py-2.5 px-3 text-center">Dispatched</th>
                  <th className="py-2.5 px-3 text-center">Remaining</th>
                  <th className="py-2.5 px-3 text-right">Line Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {order.lines.map((line, idx) => {
                  const isFulfilled = line.remainingCases === 0;
                  const isPartial =
                    line.dispatchedCases > 0 && line.remainingCases > 0;

                  return (
                    <tr key={line.Order_Line_ID || idx} className="hover:bg-slate-50/50">
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">
                          {line.variant?.Variant_Name || "SKU Item"}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {line.variant?.SKU_Code || line.Variant_ID} • 1 Case = {line.unitFactor || 24} {line.baseUnit}s
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center font-medium text-slate-700">
                        {line.orderedCases} Cases
                      </td>

                      <td className="py-3 px-3 text-center font-medium text-slate-700">
                        {line.dispatchedCases} Cases
                      </td>

                      <td className="py-3 px-3 text-center font-bold text-slate-900">
                        {line.remainingCases} Cases
                      </td>

                      <td className="py-3 px-3 text-right">
                        {isFulfilled ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Fulfilled
                          </span>
                        ) : isPartial ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                            Partially Shipped
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            Awaiting Dispatch
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Linked Shipments / Consignments */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-slate-500" />
              Linked Shipments ({order.linkedTransfers.length})
            </h4>
            {order.linkedTransfers.length > 0 && (
              <span className="text-[11px] text-slate-400">
                Transfers fulfilling this purchase order
              </span>
            )}
          </div>

          {order.linkedTransfers.length === 0 ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-400">
              <p className="font-medium text-slate-600">No shipments linked yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isPending
                  ? "Approve this order to generate consignment challans."
                  : "Click 'Create Dispatch' above to dispatch goods from warehouse."}
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white">
              {order.linkedTransfers.map((t) => {
                const days = getDaysInTransit(t.Dispatched_At);
                const fromName = getLocationName(t.From_Location_ID);
                const toName = getLocationName(t.To_Location_ID);

                return (
                  <div key={t.Transfer_ID} className="p-3.5 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-slate-900">
                          {t.Transfer_ID.toUpperCase()}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="font-mono text-slate-600">
                          {t.Reference_No}
                        </span>
                      </div>

                      {/* Consignment Status */}
                      <div>
                        {t.Status === "completed" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Completed
                          </span>
                        )}
                        {t.Status === "pending" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                            In-Transit
                          </span>
                        )}
                        {t.Status === "completed_with_exception" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            Discrepancy Exception
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <div>
                        {fromName} &rarr; {toName}
                      </div>
                      <div className="flex items-center gap-1">
                        {t.Status === "pending" ? (
                          <>
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{days} {days === 1 ? "Day" : "Days"} Aging</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                            <span>Delivered</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Sheet>
  );
}
