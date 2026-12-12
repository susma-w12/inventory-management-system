"use client";

import React, { useState } from "react";
import { X, Scale, AlertCircle, Building2 } from "lucide-react";
import type { InventoryLedgerRow } from "@/types";
import type {
  CompanyAdjustmentType,
  WritableWarehouseOption,
} from "@/lib/company-admin/inventory";

export interface StockAdjustmentSubmitInput {
  variantId: string;
  warehouseId: string;
  adjustmentType: CompanyAdjustmentType;
  quantityBase: number;
  reasonCode: string;
  notes: string;
  batchCode?: string;
  mfgDate?: string;
  expiryDate?: string;
}

interface StockAdjustModalProps {
  isOpen: boolean;
  onClose: () => void;
  row: InventoryLedgerRow | null;
  warehouses: WritableWarehouseOption[];
  onConfirmAdjustment: (
    data: StockAdjustmentSubmitInput
  ) => Promise<boolean> | boolean | void;
  isSubmitting?: boolean;
}

export function StockAdjustModal({
  isOpen,
  onClose,
  row,
  warehouses,
  onConfirmAdjustment,
  isSubmitting = false,
}: StockAdjustModalProps) {
  const [warehouseId, setWarehouseId] = useState<string>(warehouses[0]?.id || "");
  const [adjustmentType, setAdjustmentType] =
    useState<CompanyAdjustmentType>("ADJUSTMENT_ADD");
  const [casesQty, setCasesQty] = useState<string>("");
  const [reasonCode, setReasonCode] = useState<string>("CYCLE_COUNT_AUDIT");
  const [remarks, setRemarks] = useState<string>("");
  const [batchCode, setBatchCode] = useState<string>("");
  const [mfgDate, setMfgDate] = useState<string>("");
  const [expiryDate, setExpiryDate] = useState<string>("");
  const [error, setError] = useState<string>("");

  if (!isOpen || !row) return null;

  const selectedWarehouse =
    warehouses.find((w) => w.id === warehouseId) || warehouses[0];
  const selectedNode = row.nodeStocks?.find(
    (n) => n.locationId === selectedWarehouse?.id
  );
  const warehouseOnHandBase = selectedNode?.quantity || 0;
  const warehouseReservedBase = selectedNode?.reservedQuantity || 0;
  const warehouseAvailableBase =
    selectedNode?.availableQuantity ??
    Math.max(0, warehouseOnHandBase - warehouseReservedBase);

  // Adding stock follows the product master's batch and expiry rules.
  const showBatch = adjustmentType === "ADJUSTMENT_ADD" && row.tracksBatch;
  const showExpiry = showBatch && row.tracksExpiry;

  const currentWarehouseCases = Math.floor(warehouseOnHandBase / row.caseFactor);
  const parsedCases = parseInt(casesQty, 10);
  const deltaBase =
    !isNaN(parsedCases) && parsedCases > 0 ? parsedCases * row.caseFactor : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!selectedWarehouse) {
      setError("Please select a company warehouse.");
      return;
    }
    if (isNaN(parsedCases) || parsedCases <= 0) {
      setError("Please enter a positive adjustment quantity (in cases).");
      return;
    }
    if (!reasonCode.trim()) {
      setError("Reason code is required.");
      return;
    }
    if (showBatch && !batchCode.trim()) {
      setError("This product tracks batches. Enter a batch or lot code.");
      return;
    }
    if (showExpiry && !expiryDate) {
      setError("This product tracks expiry. Select an expiry date.");
      return;
    }
    if (showBatch && mfgDate && expiryDate && expiryDate < mfgDate) {
      setError("Expiry date cannot be earlier than the manufacturing date.");
      return;
    }
    if (
      (adjustmentType === "ADJUSTMENT_REMOVE" ||
        adjustmentType === "DAMAGE_WRITE_OFF") &&
      deltaBase > warehouseAvailableBase
    ) {
      setError(
        `Insufficient available stock at ${selectedWarehouse.name}. Available: ${warehouseAvailableBase.toLocaleString()} ${row.baseUnit}s (Reserved: ${warehouseReservedBase.toLocaleString()}).`
      );
      return;
    }

    const ok = await onConfirmAdjustment({
      variantId: row.variantId,
      warehouseId: selectedWarehouse.id,
      adjustmentType,
      quantityBase: deltaBase,
      reasonCode,
      notes: remarks.trim() || "Warehouse audit reconciliation",
      batchCode: showBatch ? batchCode.trim().toUpperCase() : undefined,
      mfgDate: showBatch ? mfgDate : undefined,
      expiryDate: showExpiry ? expiryDate : undefined,
    });

    if (ok !== false) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-700">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Stock Adjustment
              </h2>
              <p className="text-xs text-slate-500">
                Record physical count reconciliation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1.5 hover:bg-slate-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="text-xs font-semibold text-slate-900">
              {row.variantName}
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              SKU: {row.skuCode} &bull; 1 Case = {row.caseFactor} {row.baseUnit}s
            </div>
            <div className="text-xs text-slate-700 pt-1 flex justify-between">
              <span>Warehouse On-Hand:</span>
              <span className="font-semibold text-slate-900">
                {currentWarehouseCases} Cases (
                {warehouseOnHandBase.toLocaleString()} {row.baseUnit}s)
              </span>
            </div>
            <div className="text-[11px] text-slate-500 flex justify-between">
              <span>Available (Excl. Reserved):</span>
              <span className="font-mono font-medium text-slate-700">
                {warehouseAvailableBase.toLocaleString()} {row.baseUnit}s
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Company Warehouse *
            </label>
            <div className="relative">
              <Building2 className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <select
                value={selectedWarehouse?.id || ""}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
                required
              >
                {warehouses.length === 0 ? (
                  <option value="">No active company warehouses</option>
                ) : (
                  warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.code})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Adjustment Type *
            </label>
            <select
              value={adjustmentType}
              onChange={(e) => {
                const next = e.target.value as CompanyAdjustmentType;
                setAdjustmentType(next);
                if (next === "DAMAGE_WRITE_OFF") {
                  setReasonCode("DAMAGE_EXPIRY_WRITEOFF");
                }
              }}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              required
            >
              <option value="ADJUSTMENT_ADD">Add Stock (Surplus / Audit Gain)</option>
              <option value="ADJUSTMENT_REMOVE">Remove Stock (Audit Shortfall)</option>
              <option value="DAMAGE_WRITE_OFF">Damage / Expiry Write-off</option>
            </select>
          </div>

          {showBatch && (
            <div className="grid grid-cols-2 gap-3">
              <div className={showExpiry ? "" : "col-span-2"}>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Batch / Lot Code *
                </label>
                <input
                  type="text"
                  placeholder="e.g. BAT-2026-OP01"
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mfg Date
                </label>
                <input
                  type="date"
                  value={mfgDate}
                  onChange={(e) => setMfgDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
                />
              </div>

              {showExpiry && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Expiry Date *
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
                    required
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Adjustment Quantity (Cases) *
            </label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 5"
              value={casesQty}
              onChange={(e) => setCasesQty(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              required
            />
            {deltaBase > 0 && (
              <p
                className={`text-[11px] mt-1 font-medium ${
                  adjustmentType === "ADJUSTMENT_ADD"
                    ? "text-emerald-600"
                    : "text-rose-600"
                }`}
              >
                Impact: {adjustmentType === "ADJUSTMENT_ADD" ? "+" : "-"}
                {parsedCases} Cases ({deltaBase.toLocaleString()} {row.baseUnit}s)
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Reason Code *
            </label>
            <select
              value={reasonCode}
              onChange={(e) => setReasonCode(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              required
            >
              <option value="CYCLE_COUNT_AUDIT">Periodic Cycle Count Audit</option>
              <option value="DAMAGE_EXPIRY_WRITEOFF">
                Damaged / Expired Stock Write-off
              </option>
              <option value="TRANSIT_BREAKAGE">
                Highway Transit Handling Loss
              </option>
              <option value="FOUND_STOCK">Surplus / Found Stock</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Audit Notes / Remarks
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Verified by Balaju warehouse supervisor during weekly physical count"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedWarehouse}
              className="px-4 py-2 text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] rounded-lg transition-colors shadow-xs disabled:opacity-50"
            >
              {isSubmitting ? "Recording..." : "Record Adjustment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
