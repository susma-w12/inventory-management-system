"use client";

import React, { useState } from "react";
import { X, Scale, AlertTriangle } from "lucide-react";
import { InventoryLedgerRow } from "@/types";

interface StockAdjustModalProps {
  isOpen: boolean;
  onClose: () => void;
  row: InventoryLedgerRow | null;
  onConfirmAdjustment: (variantId: string, newTotalQty: number, reason: string) => void;
}

export function StockAdjustModal({
  isOpen,
  onClose,
  row,
  onConfirmAdjustment,
}: StockAdjustModalProps) {
  const [adjustedCases, setAdjustedCases] = useState<string>("");
  const [reasonCode, setReasonCode] = useState<string>("CYCLE_COUNT_AUDIT");
  const [remarks, setRemarks] = useState<string>("");

  if (!isOpen || !row) return null;

  const currentCases = Math.floor(row.totalQty / row.caseFactor);
  const targetCases = adjustedCases !== "" ? parseInt(adjustedCases) : currentCases;
  const differenceCases = (isNaN(targetCases) ? currentCases : targetCases) - currentCases;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalCases = parseInt(adjustedCases);
    if (isNaN(finalCases) || finalCases < 0) return;

    const newTotalQty = finalCases * row.caseFactor;
    onConfirmAdjustment(row.variantId, newTotalQty, `${reasonCode}: ${remarks || "Warehouse audit reconciliation"}`);
    onClose();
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
              <h2 className="text-base font-semibold text-slate-900">Stock Adjustment</h2>
              <p className="text-xs text-slate-500">Record physical count reconciliation</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1.5 hover:bg-slate-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="text-xs font-semibold text-slate-900">{row.variantName}</div>
            <div className="text-[11px] text-slate-500 font-mono">
              SKU: {row.skuCode} &bull; 1 Case = {row.caseFactor} {row.baseUnit}s
            </div>
            <div className="text-xs text-slate-700 pt-1 flex justify-between">
              <span>Current System Ledger:</span>
              <span className="font-semibold text-slate-900">{currentCases} Cases ({row.totalQty.toLocaleString()} {row.baseUnit}s)</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Physical Verified Count (Cases) *
            </label>
            <input
              type="number"
              min="0"
              placeholder={currentCases.toString()}
              value={adjustedCases}
              onChange={(e) => setAdjustedCases(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              required
            />
            {differenceCases !== 0 && adjustedCases !== "" && (
              <p className={`text-[11px] mt-1 font-medium ${differenceCases > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                Variance: {differenceCases > 0 ? `+${differenceCases}` : differenceCases} Cases ({differenceCases * row.caseFactor} {row.baseUnit}s)
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reason Code *</label>
            <select
              value={reasonCode}
              onChange={(e) => setReasonCode(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
            >
              <option value="CYCLE_COUNT_AUDIT">Periodic Cycle Count Audit</option>
              <option value="DAMAGE_EXPIRY_WRITEOFF">Damaged / Expired Stock Write-off</option>
              <option value="TRANSIT_BREAKAGE">Highway Transit Handling Loss</option>
              <option value="FOUND_STOCK">Surplus / Found Stock</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Audit Notes / Remarks</label>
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
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] rounded-lg transition-colors shadow-xs"
            >
              Record Adjustment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}