"use client";

import React, { useState, useMemo } from "react";
import {
  Truck,
  AlertCircle,
  CheckCircle2,
  Layers,
  Calendar,
  RefreshCw,
  MapPin,
  FileText,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import type {
  TransferWarehouseOption,
  WarehouseBatchStockOption,
} from "@/lib/company-admin/transfers";
import type { OrderWithDetails } from "./OrderDetailsSheet";

export interface CreateOrderDispatchPayload {
  orderId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  challanNumber: string;
  dispatchDate: string;
  vehicleNo?: string;
  driverName?: string;
  driverPhone?: string;
  notes?: string;
  lines: {
    variantId: string;
    batchId: string | null;
    caseQty: number;
  }[];
}

interface CreateOrderDispatchModalProps {
  isOpen: boolean;
  order: OrderWithDetails | null;
  sourceWarehouses: TransferWarehouseOption[];
  distributorGodowns: TransferWarehouseOption[];
  batchesByWarehouseVariant: Record<string, WarehouseBatchStockOption[]>;
  isSubmitting?: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmit: (dispatchData: CreateOrderDispatchPayload) => void;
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

function generateChallanRef(): string {
  return `DC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function CreateOrderDispatchModal({
  isOpen,
  order,
  sourceWarehouses,
  distributorGodowns,
  batchesByWarehouseVariant,
  isSubmitting = false,
  serverError = null,
  onClose,
  onSubmit,
}: CreateOrderDispatchModalProps) {
  const matchingGodowns = useMemo(() => {
    if (!order) return [];
    return distributorGodowns.filter(
      (g) => g.organizationId === order.Distributor_ID
    );
  }, [distributorGodowns, order]);

  const defaultSourceId = useMemo(() => {
    if (!order || sourceWarehouses.length === 0) return "";
    const remainingVariants = order.lines
      .filter((l) => l.remainingCases > 0)
      .map((l) => l.Variant_ID);

    const withStock = sourceWarehouses.find((wh) =>
      remainingVariants.some((variantId) => {
        const batches = batchesByWarehouseVariant[`${wh.id}::${variantId}`] || [];
        return batches.some((b) => b.availableCases > 0);
      })
    );
    return withStock?.id || sourceWarehouses[0]?.id || "";
  }, [order, sourceWarehouses, batchesByWarehouseVariant]);

  const defaultDestId = useMemo(() => {
    if (!order) return "";
    if (
      order.destinationWarehouseId &&
      matchingGodowns.some((g) => g.id === order.destinationWarehouseId)
    ) {
      return order.destinationWarehouseId;
    }
    return matchingGodowns[0]?.id || "";
  }, [order, matchingGodowns]);

  const [fromWarehouseId, setFromWarehouseId] = useState(defaultSourceId);
  const [toWarehouseId, setToWarehouseId] = useState(defaultDestId);
  const [challanNumber, setChallanNumber] = useState(generateChallanRef);
  const [dispatchDate, setDispatchDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [vehicleNo, setVehicleNo] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [lines, setLines] = useState<DispatchLineDraft[]>(() => {
    if (!order) return [];
    return order.lines
      .filter((l) => l.remainingCases > 0)
      .map((l) => {
        const batches = defaultSourceId
          ? batchesByWarehouseVariant[`${defaultSourceId}::${l.Variant_ID}`] || []
          : [];
        const totalAvailable = batches.reduce(
          (sum, b) => sum + b.availableCases,
          0
        );
        return {
          variantId: l.Variant_ID,
          batchId: batches.length > 1 ? "FEFO" : batches[0]?.batchId || "",
          orderedCases: l.orderedCases,
          dispatchedCases: l.dispatchedCases,
          remainingCases: l.remainingCases,
          dispatchCases: Math.min(l.remainingCases, totalAvailable),
          factor: l.unitFactor || 24,
          variantName: l.variant?.Variant_Name || "SKU Item",
          skuCode: l.variant?.SKU_Code || l.Variant_ID,
        };
      });
  });
  const [error, setError] = useState("");

  if (!order) return null;

  const getAvailableBatches = (warehouseId: string, variantId: string) =>
    warehouseId
      ? batchesByWarehouseVariant[`${warehouseId}::${variantId}`] || []
      : [];

  const getAvailableForSelection = (
    warehouseId: string,
    variantId: string,
    batchId: string
  ) => {
    const batches = getAvailableBatches(warehouseId, variantId);
    if (batches.length === 0) return 0;
    if (!batchId || batchId === "FEFO") {
      return batches.reduce((sum, b) => sum + b.availableCases, 0);
    }
    const matched = batches.find((b) => (b.batchId || "") === batchId);
    return matched ? matched.availableCases : 0;
  };

  const handleSourceChange = (newSourceId: string) => {
    setFromWarehouseId(newSourceId);
    setError("");
    setLines((prev) =>
      prev.map((item) => {
        const batches = getAvailableBatches(newSourceId, item.variantId);
        const totalAvailable = batches.reduce(
          (sum, b) => sum + b.availableCases,
          0
        );
        const nextBatchId =
          batches.length > 1 ? "FEFO" : batches[0]?.batchId || "";
        return {
          ...item,
          batchId: nextBatchId,
          dispatchCases: Math.min(item.remainingCases, totalAvailable),
        };
      })
    );
  };

  const handleQtyChange = (variantId: string, rawValue: string) => {
    const parsed = rawValue === "" ? 0 : Math.max(0, parseInt(rawValue, 10) || 0);
    setError("");
    setLines((prev) =>
      prev.map((item) => {
        if (item.variantId !== variantId) return item;
        return { ...item, dispatchCases: Math.min(item.remainingCases, parsed) };
      })
    );
  };

  const handleBatchChange = (variantId: string, batchId: string) => {
    setError("");
    setLines((prev) =>
      prev.map((item) =>
        item.variantId === variantId ? { ...item, batchId } : item
      )
    );
  };

  const handleFillMax = () => {
    setError("");
    setLines((prev) =>
      prev.map((item) => {
        const available = getAvailableForSelection(
          fromWarehouseId,
          item.variantId,
          item.batchId
        );
        return {
          ...item,
          dispatchCases: Math.min(item.remainingCases, available),
        };
      })
    );
  };

  const totalDispatchCases = lines.reduce((acc, l) => acc + l.dispatchCases, 0);
  const totalRemainingCases = lines.reduce(
    (acc, l) => acc + l.remainingCases,
    0
  );
  const isFullFulfillment =
    totalDispatchCases > 0 &&
    lines.every((l) => l.dispatchCases === l.remainingCases);
  const isPartialFulfillment =
    totalDispatchCases > 0 && totalDispatchCases < totalRemainingCases;

  const hasInsufficientStockLine = lines.some((item) => {
    if (item.dispatchCases <= 0) return false;
    const available = getAvailableForSelection(
      fromWarehouseId,
      item.variantId,
      item.batchId
    );
    return item.dispatchCases > available;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!fromWarehouseId) {
      setError("Please select a fulfillment source warehouse.");
      return;
    }
    if (!toWarehouseId) {
      setError("Distributor has no active destination godown configured.");
      return;
    }
    if (!challanNumber.trim()) {
      setError("Please enter a valid Dispatch Challan / Consignment Number.");
      return;
    }
    if (!dispatchDate) {
      setError("Please select a valid dispatch date.");
      return;
    }
    if (totalDispatchCases <= 0) {
      setError(
        "At least one SKU line must have a dispatch quantity greater than zero."
      );
      return;
    }

    for (const item of lines) {
      if (item.dispatchCases <= 0) continue;
      if (item.dispatchCases > item.remainingCases) {
        setError(
          `Dispatch quantity for ${item.skuCode} cannot exceed remaining balance (${item.remainingCases} Cases).`
        );
        return;
      }
      const available = getAvailableForSelection(
        fromWarehouseId,
        item.variantId,
        item.batchId
      );
      if (item.dispatchCases > available) {
        setError(
          `Insufficient stock for ${item.skuCode} in the selected warehouse/batch. Available: ${available} Cases, Requested: ${item.dispatchCases} Cases.`
        );
        return;
      }
    }

    const payloadLines = lines
      .filter((l) => l.dispatchCases > 0)
      .map((l) => ({
        variantId: l.variantId,
        batchId: l.batchId && l.batchId !== "FEFO" ? l.batchId : null,
        caseQty: l.dispatchCases,
      }));

    onSubmit({
      orderId: order.Distributor_Order_ID,
      fromWarehouseId,
      toWarehouseId,
      challanNumber: challanNumber.trim(),
      dispatchDate,
      vehicleNo: vehicleNo.trim() || undefined,
      driverName: driverName.trim() || undefined,
      driverPhone: driverPhone.trim() || undefined,
      notes: notes.trim() || undefined,
      lines: payloadLines,
    });
  };

  const displayError = error || serverError;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Truck className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            Create Dispatch for Order{" "}
            {order.poNumber || order.Distributor_Order_ID.slice(0, 8).toUpperCase()}
          </span>
        </div>
      }
      description={`Customer: ${order.distributor?.Name || "Distributor"} • Requested Delivery: ${order.Requested_Date}`}
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {displayError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{displayError}</span>
          </div>
        )}

        {/* Fulfillment Summary Banner */}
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
                Dispatching {totalDispatchCases} Cases out of{" "}
                {totalRemainingCases} Remaining Cases
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold">
            {totalDispatchCases} Cases
          </span>
        </div>

        {/* Section 1: Routing & Document Details */}
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 uppercase tracking-wider">
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            <span>Routing &amp; Challan Details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fulfillment Source (Depot){" "}
                <span className="text-red-500">*</span>
              </label>
              <select
                value={fromWarehouseId}
                onChange={(e) => handleSourceChange(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              >
                {sourceWarehouses.length === 0 ? (
                  <option value="">No active company warehouses</option>
                ) : (
                  sourceWarehouses.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Destination Godown (Distributor){" "}
                <span className="text-red-500">*</span>
              </label>
              <select
                value={toWarehouseId}
                onChange={(e) => {
                  setToWarehouseId(e.target.value);
                  setError("");
                }}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              >
                {matchingGodowns.length === 0 ? (
                  <option value="">No active distributor godowns</option>
                ) : (
                  matchingGodowns.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.code})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dispatch Challan / Consignment #{" "}
                <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  required
                  value={challanNumber}
                  onChange={(e) => {
                    setChallanNumber(e.target.value);
                    setError("");
                  }}
                  placeholder="DC-2026-1001"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
                />
                <button
                  type="button"
                  onClick={() => setChallanNumber(generateChallanRef())}
                  title="Generate new challan number"
                  className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dispatch Date <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  required
                  value={dispatchDate}
                  onChange={(e) => {
                    setDispatchDate(e.target.value);
                    setError("");
                  }}
                  className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Transport & Logistics Details */}
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 uppercase tracking-wider">
            <Truck className="w-3.5 h-3.5 text-slate-500" />
            <span>Transport &amp; Logistics</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Vehicle Number
              </label>
              <input
                type="text"
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                placeholder="e.g. Ba 2 Kha 4412"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Driver Name
              </label>
              <input
                type="text"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="e.g. Ramesh Tamang"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Driver Phone
              </label>
              <input
                type="tel"
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="e.g. 9841000000"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-medium text-slate-700 mb-1">
              <FileText className="w-3 h-3 text-slate-400" />
              <span>Dispatch Remarks / Notes</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional delivery instructions, seal number, or handling notes..."
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 resize-none"
            />
          </div>
        </div>

        {/* Section 3: SKUs Table */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Order Line Allocation &amp; Batch Assignment
            </label>
            <button
              type="button"
              onClick={handleFillMax}
              className="text-[11px] font-medium text-[#162B4C] hover:underline"
            >
              Auto-fill available max
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium text-[11px]">
                  <th className="py-2.5 px-3">SKU Variant</th>
                  <th className="py-2.5 px-3 text-center">Ordered</th>
                  <th className="py-2.5 px-3 text-center">Shipped</th>
                  <th className="py-2.5 px-3 text-center">Balance</th>
                  <th className="py-2.5 px-3 text-center">Available</th>
                  <th className="py-2.5 px-3 min-w-[130px]">
                    Dispatch Qty (Cases)
                  </th>
                  <th className="py-2.5 px-3 min-w-[170px]">
                    Batch Allocation
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {lines.map((item) => {
                  const availableBatches = getAvailableBatches(
                    fromWarehouseId,
                    item.variantId
                  );
                  const availableForSelection = getAvailableForSelection(
                    fromWarehouseId,
                    item.variantId,
                    item.batchId
                  );
                  const isLineOverStock =
                    item.dispatchCases > availableForSelection;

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

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            availableForSelection === 0
                              ? "bg-rose-50 text-rose-700"
                              : availableForSelection < item.remainingCases
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {availableForSelection} Cs
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={item.remainingCases}
                            value={item.dispatchCases}
                            onChange={(e) =>
                              handleQtyChange(item.variantId, e.target.value)
                            }
                            className={`w-20 px-2 py-1 text-center bg-white border rounded-md text-slate-900 font-semibold focus:outline-none focus:ring-1 ${
                              isLineOverStock
                                ? "border-rose-300 focus:ring-rose-400"
                                : "border-slate-200 focus:ring-slate-400"
                            }`}
                          />
                          <span className="text-[11px] text-slate-500">
                            Cases
                          </span>
                        </div>
                        {isLineOverStock && (
                          <span className="block mt-0.5 text-[10px] text-rose-600 font-medium">
                            Only {availableForSelection} Cs available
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
                            <>
                              {availableBatches.length > 1 && (
                                <option value="FEFO">
                                  FEFO Auto (
                                  {availableBatches.reduce(
                                    (sum, b) => sum + b.availableCases,
                                    0
                                  )}{" "}
                                  Cs)
                                </option>
                              )}
                              {availableBatches.map((b) => (
                                <option
                                  key={b.batchId || "unbatched"}
                                  value={b.batchId || ""}
                                >
                                  {b.batchCode} ({b.availableCases} Cs
                                  {b.expiryDate
                                    ? ` • Exp ${b.expiryDate.slice(0, 7)}`
                                    : ""}
                                  )
                                </option>
                              ))}
                            </>
                          ) : (
                            <option value="">No available stock</option>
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
            disabled={isSubmitting}
            className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              isSubmitting ||
              totalDispatchCases <= 0 ||
              hasInsufficientStockLine
            }
            className="px-4 py-1.5 rounded-lg text-white bg-[#162B4C] hover:bg-[#0F1D33] font-medium shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Creating Dispatch..." : "Confirm & Create Dispatch"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
