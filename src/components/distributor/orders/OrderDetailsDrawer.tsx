"use client";

import React from "react";
import {
  ShoppingCart,
  Calendar,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  Package,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DistributorPrimaryOrderView } from "@/lib/mockData";

interface OrderDetailsDrawerProps {
  order: DistributorPrimaryOrderView | null;
  isOpen: boolean;
  onClose: () => void;
}

export function OrderDetailsDrawer({
  order,
  isOpen,
  onClose,
}: OrderDetailsDrawerProps) {
  if (!order) return null;

  // Exact dynamic calculation of total cases and total requisition value from line items
  const calculatedTotalCases = order.items.reduce(
    (sum, item) => sum + (item.cases || 0),
    0
  );
  const calculatedTotalValueNPR = order.items.reduce(
    (sum, item) => sum + (item.cases || 0) * (item.unitPriceNPR || 0),
    0
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "submitted":
        return (
          <Badge
            variant="outline"
            className="bg-amber-50 text-amber-700 border-amber-200 font-semibold text-xs"
          >
            Pending Approval
          </Badge>
        );
      case "approved":
        return (
          <Badge
            variant="outline"
            className="bg-blue-50 text-blue-700 border-blue-200 font-semibold text-xs"
          >
            Approved
          </Badge>
        );
      case "dispatched":
        return (
          <Badge
            variant="outline"
            className="bg-purple-50 text-purple-700 border-purple-200 font-semibold text-xs"
          >
            In-Transit
          </Badge>
        );
      case "completed":
        return (
          <Badge
            variant="outline"
            className="bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold text-xs"
          >
            Completed
          </Badge>
        );
      case "rejected":
        return (
          <Badge
            variant="outline"
            className="bg-rose-50 text-rose-700 border-rose-200 font-semibold text-xs"
          >
            Rejected
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const steps = [
    { key: "submitted", label: "Submitted", done: true },
    {
      key: "approved",
      label: "Approved",
      done: order.status === "approved" || order.status === "dispatched" || order.status === "completed",
    },
    {
      key: "dispatched",
      label: "Dispatched",
      done: order.status === "dispatched" || order.status === "completed",
    },
    {
      key: "completed",
      label: "Received (GRN)",
      done: order.status === "completed",
    },
  ];

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-slate-900">
                {order.orderNumber}
              </span>
              {getStatusBadge(order.status)}
            </div>
            <p className="text-xs text-slate-500 font-normal">
              Primary Replenishment Requisition
            </p>
          </div>
        </div>
      }
      description={`Submitted on ${order.orderDate} by Kathmandu Suppliers`}
      width="xl"
    >
      <div className="space-y-6 text-xs">
        {/* 1. Fulfillment Progress Timeline */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80">
          <h4 className="font-semibold text-slate-700 text-xs mb-3">
            Fulfillment Stage
          </h4>
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-slate-200 -z-0" />
            {steps.map((s, idx) => (
              <div
                key={s.key}
                className="flex flex-col items-center gap-1.5 z-10 bg-slate-50 px-1"
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    s.done
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {s.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    s.done ? "text-slate-900 font-semibold" : "text-slate-400"
                  }`}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Destination & Requisition Metadata */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-semibold">
              <MapPin className="w-3.5 h-3.5" />
              <span>DELIVERY GODOWN</span>
            </div>
            <p className="font-bold text-slate-900">Teku Godown Facility</p>
            <p className="text-[11px] text-slate-500 font-mono">WH-DWH-01 &bull; Kathmandu</p>
          </div>

          <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-semibold">
              <Calendar className="w-3.5 h-3.5" />
              <span>ORDER TIMESTAMPS</span>
            </div>
            <p className="font-bold text-slate-900">{order.orderDate}</p>
            <p className="text-[11px] text-slate-500">Standard lead time: 24-48h</p>
          </div>
        </div>

        {/* 3. Linked Consignment Notice (if dispatched) */}
        {order.linkedTransferId && (
          <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-xl text-purple-900 flex items-start gap-2.5">
            <Truck className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Goods Dispatched from Central Depot</span>
              <p className="text-[11px] text-purple-800 mt-0.5">
                Consignment Reference:{" "}
                <span className="font-mono font-bold">
                  {order.linkedTransferId.toUpperCase()}
                </span>
                . In transit for delivery to Teku Godown.
              </p>
            </div>
          </div>
        )}

        {/* 4. Line Items Table */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-900 text-xs">
              Ordered SKUs ({order.items.length})
            </h4>
            <span className="text-[11px] font-semibold text-slate-500">
              Total: {calculatedTotalCases} Cases
            </span>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Item / SKU</th>
                  <th className="py-2.5 px-3 text-right">Volume</th>
                  <th className="py-2.5 px-3 text-right">Rate / Case</th>
                  <th className="py-2.5 px-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">
                        {item.variantName}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {item.skuCode}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      {item.cases} Cases
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600 font-mono">
                      NPR {item.unitPriceNPR.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 font-mono">
                      NPR {(item.cases * item.unitPriceNPR).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5. Total Requisition Value */}
        <div className="p-4 bg-slate-900 text-white rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">
              Total Requisition Value
            </div>
            <div className="text-xs text-slate-300">
              Excluding applicable VAT and freight credits
            </div>
          </div>
          <div className="text-xl font-extrabold text-white font-mono">
            NPR {calculatedTotalValueNPR.toLocaleString()}
          </div>
        </div>

        {/* Close Button */}
        <div className="flex justify-end pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="text-xs border-slate-200"
          >
            Close Details
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
