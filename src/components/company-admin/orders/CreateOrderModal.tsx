"use client";

import React, { useState } from "react";
import { Plus, Trash2, ShoppingCart, Calendar } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  MOCK_DISTRIBUTORS,
  MOCK_VARIANTS,
  MOCK_VARIANT_UNITS,
} from "@/lib/mockData";
import { OrderWithDetails, OrderLineWithFulfillment } from "./OrderDetailsSheet";

interface CreateOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (newOrder: OrderWithDetails) => void;
}

export function CreateOrderModal({
  isOpen,
  onClose,
  onSubmit,
}: CreateOrderModalProps) {
  const [distributorId, setDistributorId] = useState(
    MOCK_DISTRIBUTORS[0]?.Distributor_ID || ""
  );
  const [requestedDate, setRequestedDate] = useState("2026-11-28");
  const [lines, setLines] = useState<{ variantId: string; cases: number }[]>([
    { variantId: MOCK_VARIANTS[0]?.Variant_ID || "", cases: 10 },
  ]);

  const handleAddLine = () => {
    setLines([...lines, { variantId: MOCK_VARIANTS[0]?.Variant_ID || "", cases: 5 }]);
  };

  const handleRemoveLine = (idx: number) => {
    if (lines.length > 1) {
      setLines(lines.filter((_, i) => i !== idx));
    }
  };

  const handleLineChange = (
    index: number,
    field: "variantId" | "cases",
    val: string | number
  ) => {
    const updated = [...lines];
    if (field === "variantId") {
      updated[index].variantId = val as string;
    } else {
      updated[index].cases = Number(val) || 0;
    }
    setLines(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dist = MOCK_DISTRIBUTORS.find((d) => d.Distributor_ID === distributorId);
    const orderId = `ord-${Date.now().toString().slice(-4)}`;

    let totalCases = 0;
    const formattedLines: OrderLineWithFulfillment[] = lines.map((l, i) => {
      const variant = MOCK_VARIANTS.find((v) => v.Variant_ID === l.variantId);
      const unit = MOCK_VARIANT_UNITS.find((u) => u.Variant_ID === l.variantId);
      const factor = unit?.Factor_To_Base || 24;
      totalCases += l.cases;

      return {
        Order_Line_ID: `ol-${orderId}-${i + 1}`,
        Distributor_Order_ID: orderId,
        Variant_ID: l.variantId,
        Ordered_Qty: l.cases * factor,
        orderedCases: l.cases,
        dispatchedQty: 0,
        dispatchedCases: 0,
        remainingQty: l.cases * factor,
        remainingCases: l.cases,
        receivedQty: 0,
        receivedCases: 0,
        variant,
        unitFactor: factor,
        caseUnit: unit?.Unit_Name || "Case",
        baseUnit: variant?.Base_Unit || "Piece",
      };
    });

    const newOrder: OrderWithDetails = {
      Distributor_Order_ID: orderId,
      Business_ID: "bus-001",
      Distributor_ID: distributorId,
      Status: "submitted",
      derivedStatus: "submitted",
      Requested_Date: requestedDate,
      Created_By: "usr-001",
      Created_At: new Date().toISOString(),
      distributor: dist,
      lines: formattedLines,
      linkedTransfers: [],
      totalOrderedCases: totalCases,
      totalDispatchedCases: 0,
      totalRemainingCases: totalCases,
    };

    onSubmit(newOrder);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            Create Distributor Purchase Order
          </span>
        </div>
      }
      description="Record an incoming purchase order from a distributor godown"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* Distributor Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Distributor Account <span className="text-red-500">*</span>
          </label>
          <select
            value={distributorId}
            onChange={(e) => setDistributorId(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium text-slate-900"
            required
          >
            {MOCK_DISTRIBUTORS.map((d) => (
              <option key={d.Distributor_ID} value={d.Distributor_ID}>
                {d.Name}
              </option>
            ))}
          </select>
        </div>

        {/* Requested Delivery Date */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Requested Delivery Date
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={requestedDate}
              onChange={(e) => setRequestedDate(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium text-slate-900"
            />
          </div>
        </div>

        {/* Dynamic Line Items */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900 uppercase tracking-wider text-[11px]">
              Order SKUs (Cases)
            </span>
            <button
              type="button"
              onClick={handleAddLine}
              className="text-slate-700 font-medium hover:text-slate-900 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Line
            </button>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {lines.map((line, idx) => {
              const variant = MOCK_VARIANTS.find(
                (v) => v.Variant_ID === line.variantId
              );

              return (
                <div
                  key={idx}
                  className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2"
                >
                  <select
                    value={line.variantId}
                    onChange={(e) =>
                      handleLineChange(idx, "variantId", e.target.value)
                    }
                    className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-slate-400"
                  >
                    {MOCK_VARIANTS.map((v) => (
                      <option key={v.Variant_ID} value={v.Variant_ID}>
                        {v.Variant_Name} ({v.SKU_Code})
                      </option>
                    ))}
                  </select>

                  <div className="w-24 flex items-center gap-1">
                    <input
                      type="number"
                      min="1"
                      value={line.cases}
                      onChange={(e) =>
                        handleLineChange(idx, "cases", e.target.value)
                      }
                      className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-md text-xs text-center font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                      placeholder="Cases"
                    />
                    <span className="text-slate-500 font-medium text-[11px]">
                      Cs
                    </span>
                  </div>

                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(idx)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 bg-[#162B4C] text-white rounded-lg hover:bg-[#0F1D33] font-medium shadow-2xs transition-colors"
          >
            Submit Order
          </button>
        </div>
      </form>
    </Modal>
  );
}
