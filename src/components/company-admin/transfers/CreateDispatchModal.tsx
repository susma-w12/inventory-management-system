"use client";

import React, { useState, useEffect } from "react";
import { Plus, Trash2, AlertCircle, ShoppingCart } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  MOCK_LOCATIONS,
  MOCK_VARIANTS,
  MOCK_VARIANT_UNITS,
  MOCK_BATCHES,
} from "@/lib/mockData";

export interface DispatchLineItem {
  variantId: string;
  batchId: string;
  caseQty: number;
}

export interface InitialDispatchValues {
  orderId?: string;
  fromLocationId?: string;
  toLocationId?: string;
  referenceNo?: string;
  lines?: DispatchLineItem[];
}

interface CreateDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    fromLocationId: string;
    toLocationId: string;
    referenceNo: string;
    lines: DispatchLineItem[];
    orderId?: string;
  }) => void;
  initialValues?: InitialDispatchValues | null;
}

export function CreateDispatchModal({
  isOpen,
  onClose,
  onSubmit,
  initialValues,
}: CreateDispatchModalProps) {
  const [fromLocationId, setFromLocationId] = useState("loc-dep-01");
  const [toLocationId, setToLocationId] = useState("loc-dwh-01");
  const [referenceNo, setReferenceNo] = useState(
    `DC-2026-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [formLines, setFormLines] = useState<DispatchLineItem[]>([
    { variantId: "var-001", batchId: "bat-002", caseQty: 10 },
  ]);
  const [dispatchError, setDispatchError] = useState("");

  useEffect(() => {
    if (initialValues) {
      if (initialValues.fromLocationId) setFromLocationId(initialValues.fromLocationId);
      if (initialValues.toLocationId) setToLocationId(initialValues.toLocationId);
      if (initialValues.referenceNo) setReferenceNo(initialValues.referenceNo);
      if (initialValues.lines && initialValues.lines.length > 0) {
        setFormLines(initialValues.lines);
      }
    } else {
      setReferenceNo(`DC-2026-${Math.floor(1000 + Math.random() * 9000)}`);
    }
  }, [initialValues, isOpen]);

  const getVariantPackaging = (variantId: string) => {
    const v = MOCK_VARIANTS.find((item) => item.Variant_ID === variantId);
    const u = MOCK_VARIANT_UNITS.find((unit) => unit.Variant_ID === variantId);
    return {
      variant: v,
      factor: u?.Factor_To_Base || 24,
      caseUnit: u?.Unit_Name || "Case",
      baseUnit: v?.Base_Unit || "Piece",
    };
  };

  const handleAddLine = () => {
    setFormLines([
      ...formLines,
      { variantId: "var-001", batchId: "bat-001", caseQty: 5 },
    ]);
  };

  const handleRemoveLine = (index: number) => {
    if (formLines.length > 1) {
      setFormLines(formLines.filter((_, i) => i !== index));
    }
  };

  const handleLineChange = (
    index: number,
    field: keyof DispatchLineItem,
    value: any
  ) => {
    const updated = [...formLines];
    updated[index] = { ...updated[index], [field]: value };
    setFormLines(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromLocationId === toLocationId) {
      setDispatchError("Source and Destination locations must be different.");
      return;
    }
    if (formLines.some((l) => l.caseQty <= 0)) {
      setDispatchError("Every dispatch line must have a quantity greater than zero.");
      return;
    }

    onSubmit({
      fromLocationId,
      toLocationId,
      referenceNo,
      lines: formLines,
      orderId: initialValues?.orderId,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        initialValues?.orderId ? (
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-emerald-600" />
            <span>Fulfill Order {initialValues.orderId.toUpperCase()} (Dispatch Challan)</span>
          </div>
        ) : (
          "Create Stock Dispatch (Phase 1 Transfer)"
        )
      }
      description={
        initialValues?.orderId
          ? "Pre-populated with requested distributor quantities. Select batch allocation and dispatch."
          : "Select source depot, destination distributor, and specify variant line items."
      }
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {dispatchError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{dispatchError}</span>
          </div>
        )}

        {/* Locations Routing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Source Node (Depot) *
            </label>
            <select
              value={fromLocationId}
              onChange={(e) => setFromLocationId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            >
              {MOCK_LOCATIONS.filter(
                (l) => l.Type === "depot" || l.Type === "central_warehouse"
              ).map((loc) => (
                <option key={loc.Location_ID} value={loc.Location_ID}>
                  {loc.Name} ({loc.Code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Destination (Distributor) *
            </label>
            <select
              value={toLocationId}
              onChange={(e) => setToLocationId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            >
              {MOCK_LOCATIONS.filter(
                (l) => l.Type === "distributor_warehouse"
              ).map((loc) => (
                <option key={loc.Location_ID} value={loc.Location_ID}>
                  {loc.Name} ({loc.Code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Reference Challan Number */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Dispatch Challan / Vehicle Slip Number *
          </label>
          <input
            type="text"
            required
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-900 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          />
        </div>

        {/* Multi-line Product Lines */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
              Product Lines to Dispatch
            </label>
            <button
              type="button"
              onClick={handleAddLine}
              className="text-xs text-emerald-700 font-semibold hover:text-emerald-800 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product Line
            </button>
          </div>

          {formLines.map((line, idx) => {
            const packaging = getVariantPackaging(line.variantId);
            const totalBaseUnits = line.caseQty * packaging.factor;

            return (
              <div
                key={idx}
                className="p-3 bg-gray-50/80 rounded-xl border border-gray-200 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">
                      SKU Variant
                    </label>
                    <select
                      value={line.variantId}
                      onChange={(e) =>
                        handleLineChange(idx, "variantId", e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:border-emerald-600"
                    >
                      {MOCK_VARIANTS.map((v) => (
                        <option key={v.Variant_ID} value={v.Variant_ID}>
                          {v.Variant_Name} ({v.SKU_Code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">
                      Production Batch
                    </label>
                    <select
                      value={line.batchId}
                      onChange={(e) =>
                        handleLineChange(idx, "batchId", e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 font-mono focus:outline-none focus:border-emerald-600"
                    >
                      {MOCK_BATCHES.filter(
                        (b) => b.Variant_ID === line.variantId
                      ).map((batch) => (
                        <option key={batch.Batch_ID} value={batch.Batch_ID}>
                          {batch.Batch_Code}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">
                      Quantity ({packaging.caseUnit}s)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={line.caseQty}
                      onChange={(e) =>
                        handleLineChange(
                          idx,
                          "caseQty",
                          parseInt(e.target.value) || 0
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 font-bold focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="sm:col-span-1 text-right">
                    {formLines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(idx)}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-[11px] text-emerald-800 font-medium flex items-center justify-between bg-emerald-50/60 px-2.5 py-1 rounded-md">
                  <span>
                    Packaging: 1 {packaging.caseUnit} = {packaging.factor}{" "}
                    {packaging.baseUnit}s
                  </span>
                  <span className="font-bold">
                    Total: {line.caseQty} {packaging.caseUnit}s ={" "}
                    {totalBaseUnits} {packaging.baseUnit}s
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
          >
            Confirm Dispatch to In-Transit
          </button>
        </div>
      </form>
    </Modal>
  );
}
