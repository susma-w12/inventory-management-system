"use client";

import React, { useState, useEffect } from "react";
import {
  Truck,
  AlertCircle,
  PackageCheck,
  Calendar,
  Building2,
  CheckCircle2,
  Layers,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  MOCK_LOCATIONS,
  MOCK_VARIANTS,
  MOCK_VARIANT_UNITS,
  MOCK_BATCHES,
} from "@/lib/mockData";
import { OrderWithDetails, OrderLineWithFulfillment } from "./OrderDetailsSheet";
import { formatNepalDate } from "@/lib/utils";

interface CreateOrderDispatchModalProps {
  isOpen: boolean;
  order: OrderWithDetails | null;
  onClose: () => void;
  onSubmit: (dispatchData: {
    orderId: string;
    fromLocationId: string;
    toLocationId: string;
    referenceNo: string;
    lines: {
      variantId: string;
      batchId: string;
      caseQty: number;
    }[];
  }) => void;
}

interface DispatchLineDraft {
  variantId: string;
  batchId: string;
  orderedCases: number;
  dispatchedCases: number;
  remainingCases: number;
  dispatchCases: number;
  factor: number;
  variantName: string;
  skuCode: string;
}

export function CreateOrderDispatchModal({
  isOpen,
  order,
  onClose,
  onSubmit,
}: CreateOrderDispatchModalProps) {
  const [fromLocationId, setFromLocationId] = useState("loc-dep-01");
  const [toLocationId, setToLocationId] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [lines, setLines] = useState<DispatchLineDraft[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (order && isOpen) {
      // Find distributor location
      const distGodown = MOCK_LOCATIONS.find(
        (l) => l.Distributor_ID === order.Distributor_ID
      );
      setToLocationId(distGodown?.Location_ID || "loc-dwh-01");

      // Generate clean Challan No
      setReferenceNo(`DC-2026-${Math.floor(1000 + Math.random() * 9000)}`);
      setError("");

      // Filter lines that still have remaining balance to dispatch
      const drafts: DispatchLineDraft[] = order.lines
        .filter((l) => l.remainingCases > 0)
        .map((l) => {
          const variant =
            l.variant ||
            MOCK_VARIANTS.find((v) => v.Variant_ID === l.Variant_ID);
          const batches = MOCK_BATCHES.filter(
            (b) => b.Variant_ID === l.Variant_ID
          );
          const defaultBatch = batches[0]?.Batch_ID || "bat-001";

          return {
            variantId: l.Variant_ID,
            batchId: defaultBatch,
            orderedCases: l.orderedCases,
            dispatchedCases: l.dispatchedCases,
            remainingCases: l.remainingCases,
            dispatchCases: l.remainingCases, // Defaults to remaining balance
            factor: l.unitFactor || 24,
            variantName: variant?.Variant_Name || "SKU Item",
            skuCode: variant?.SKU_Code || l.Variant_ID,
          };
        });

      setLines(drafts);
    }
  }, [order, isOpen]);

  if (!order) return null;

  const handleQtyChange = (variantId: string, val: number) => {
    setLines((prev) =>
      prev.map((item) => {
        if (item.variantId !== variantId) return item;
        // Clamp between 0 and remainingCases (cannot exceed remaining balance)
        const clamped = Math.max(0, Math.min(item.remainingCases, val));
        return { ...item, dispatchCases: clamped };
      })
    );
  };

  const handleBatchChange = (variantId: string, batchId: string) => {
    setLines((prev) =>
      prev.map((item) =>
        item.variantId === variantId ? { ...item, batchId } : item
      )
    );
  };

  const totalDispatchCases = lines.reduce((acc, l) => acc + l.dispatchCases, 0);
  const totalRemainingCases = lines.reduce((acc, l) => acc + l.remainingCases, 0);
  const isFullFulfillment =
    totalDispatchCases > 0 &&
    lines.every((l) => l.dispatchCases === l.remainingCases);
  const isPartialFulfillment =
    totalDispatchCases > 0 && totalDispatchCases < totalRemainingCases;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!referenceNo.trim()) {
      setError("Please enter a valid Dispatch Challan / Reference Number.");
      return;
    }

    if (totalDispatchCases <= 0) {
      setError("At least one SKU line must have a dispatch quantity greater than zero.");
      return;
    }

    const payloadLines = lines
      .filter((l) => l.dispatchCases > 0)
      .map((l) => ({
        variantId: l.variantId,
        batchId: l.batchId,
        caseQty: l.dispatchCases,
      }));

    onSubmit({
      orderId: order.Distributor_Order_ID,
      fromLocationId,
      toLocationId,
      referenceNo: referenceNo.trim(),
      lines: payloadLines,
    });
  };

  const sourceLocations = MOCK_LOCATIONS.filter(
    (l) => l.Type === "depot" || l.Type === "central_warehouse"
  );
  const destLocation = MOCK_LOCATIONS.find((l) => l.Location_ID === toLocationId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Truck className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            Create Dispatch for Order {order.Distributor_Order_ID.toUpperCase()}
          </span>
        </div>
      }
      description={`Customer: ${order.distributor?.Name || "Distributor"} • Requested Delivery: ${order.Requested_Date}`}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Fulfillment Type Notice */}
        <div
          className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
            isFullFulfillment
              ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
              : isPartialFulfillment
              ? "bg-amber-50/60 border-amber-200 text-amber-900"
              : "bg-slate-50 border-slate-200 text-slate-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {isFullFulfillment ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <Layers className="w-4 h-4 text-amber-600 shrink-0" />
            )}
            <div>
              <p className="font-semibold text-xs">
                {isFullFulfillment
                  ? "Full Order Fulfillment"
                  : isPartialFulfillment
                  ? "Partial Dispatch (Balance will remain for subsequent shipments)"
                  : "Specify quantities to dispatch"}
              </p>
              <p className="text-[11px] opacity-80">
                Dispatching {totalDispatchCases} Cases out of {totalRemainingCases} Remaining Cases
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold">
            {totalDispatchCases} Cases
          </span>
        </div>

        {/* Routing Information */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Fulfillment Source (Depot) <span className="text-red-500">*</span>
            </label>
            <select
              value={fromLocationId}
              onChange={(e) => setFromLocationId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            >
              {sourceLocations.map((loc) => (
                <option key={loc.Location_ID} value={loc.Location_ID}>
                  {loc.Name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Destination Godown (Distributor)
            </label>
            <input
              type="text"
              readOnly
              value={destLocation ? `${destLocation.Name}` : "Distributor Godown"}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 font-medium cursor-not-allowed"
            />
          </div>
        </div>

        {/* Challan Number */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Dispatch Challan / Consignment Slip # <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        {/* SKUs Table */}
        <div className="space-y-2 pt-1">
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">
            Order Line Allocation &amp; Batch Assignment
          </label>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium text-[11px]">
                  <th className="py-2.5 px-3">SKU Variant</th>
                  <th className="py-2.5 px-3 text-center">Ordered</th>
                  <th className="py-2.5 px-3 text-center">Shipped</th>
                  <th className="py-2.5 px-3 text-center">Balance</th>
                  <th className="py-2.5 px-3 min-w-[130px]">Dispatch Qty (Cases)</th>
                  <th className="py-2.5 px-3 min-w-[160px]">Batch Allocation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {lines.map((item) => {
                  const availableBatches = MOCK_BATCHES.filter(
                    (b) => b.Variant_ID === item.variantId
                  );

                  return (
                    <tr key={item.variantId} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900">
                          {item.variantName}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {item.skuCode}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center text-slate-600 font-medium">
                        {item.orderedCases}
                      </td>

                      <td className="py-2.5 px-3 text-center text-slate-400 font-medium">
                        {item.dispatchedCases}
                      </td>

                      <td className="py-2.5 px-3 text-center font-bold text-slate-900">
                        {item.remainingCases}
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={item.remainingCases}
                            value={item.dispatchCases}
                            onChange={(e) =>
                              handleQtyChange(
                                item.variantId,
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="w-20 px-2 py-1 text-center bg-white border border-slate-200 rounded-md text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-slate-400"
                          />
                          <span className="text-[11px] text-slate-500">Cases</span>
                        </div>
                        {item.dispatchCases > item.remainingCases && (
                          <span className="text-[10px] text-red-500">
                            Max {item.remainingCases}
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <select
                          value={item.batchId}
                          onChange={(e) =>
                            handleBatchChange(item.variantId, e.target.value)
                          }
                          className="w-full px-2 py-1 bg-white border border-slate-200 rounded-md text-slate-700 text-[11px] focus:outline-none focus:ring-1 focus:ring-slate-400"
                        >
                          {availableBatches.length > 0 ? (
                            availableBatches.map((b) => (
                              <option key={b.Batch_ID} value={b.Batch_ID}>
                                {b.Batch_Code} (Exp: {b.Expiry_Date.slice(0, 7)})
                              </option>
                            ))
                          ) : (
                            <option value="bat-001">BAT-2026-DEFAULT</option>
                          )}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg text-white bg-[#162B4C] hover:bg-[#0F1D33] font-medium shadow-xs transition-colors"
          >
            Confirm &amp; Create Dispatch
          </button>
        </div>
      </form>
    </Modal>
  );
}
