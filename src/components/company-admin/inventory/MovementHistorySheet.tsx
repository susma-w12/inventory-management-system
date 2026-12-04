"use client";

import React, { useState, useEffect } from "react";
import {
  History,
  Calendar,
  ArrowRight,
  ShieldCheck,
  Filter,
  Loader2,
} from "lucide-react";
import type { InventoryLedgerRow } from "@/types";
import { Sheet } from "@/components/ui/Sheet";
import { Badge } from "@/components/ui/badge";
import { formatFMCGQuantity, formatNepalDate } from "@/lib/utils";
import { getVariantMovementHistoryAction } from "@/app/company-admin/inventory/actions";
import type { MovementHistoryItem } from "@/lib/company-admin/inventory";

interface MovementHistorySheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRow: InventoryLedgerRow | null;
}

export function MovementHistorySheet({
  isOpen,
  onClose,
  selectedRow,
}: MovementHistorySheetProps) {
  const [movementFilter, setMovementFilter] = useState<string>("all");
  const [movements, setMovements] = useState<MovementHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      if (!isOpen || !selectedRow) return;
      setIsLoading(true);
      setLoadError(null);
      const res = await getVariantMovementHistoryAction(selectedRow.variantId);
      if (!active) return;
      if (res.ok && res.data) {
        setMovements(res.data);
      } else {
        setMovements([]);
        setLoadError(res.error || "Unable to load movement history.");
      }
      setIsLoading(false);
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, [isOpen, selectedRow]);

  if (!selectedRow) return null;

  const filteredMovements = movements.filter((mov) => {
    if (movementFilter === "all") return true;
    if (movementFilter === "opening_balance") {
      return mov.movementType === "OPENING_BALANCE";
    }
    if (movementFilter === "dispatch") {
      return (
        mov.movementType === "DISPATCH_OUT" ||
        mov.movementType === "DISPATCH_IN_TRANSIT" ||
        mov.movementType === "STOCK_TRANSFER_OUT"
      );
    }
    if (movementFilter === "receipt") {
      return (
        mov.movementType === "GOODS_RECEIPT" ||
        mov.movementType === "PURCHASE_RECEIPT" ||
        mov.movementType === "STOCK_TRANSFER_IN"
      );
    }
    if (movementFilter === "sale") {
      return (
        mov.movementType === "INVOICE_SALE" ||
        mov.movementType === "SALES_RETURN"
      );
    }
    if (movementFilter === "damage") {
      return mov.movementType === "DAMAGE_WRITE_OFF";
    }
    if (movementFilter === "adjustment") {
      return (
        mov.movementType === "ADJUSTMENT_ADD" ||
        mov.movementType === "ADJUSTMENT_REMOVE"
      );
    }
    return true;
  });

  const getMovementBadgeVariant = (type: string) => {
    switch (type) {
      case "OPENING_BALANCE":
        return "info";
      case "DISPATCH_OUT":
      case "DISPATCH_IN_TRANSIT":
      case "STOCK_TRANSFER_OUT":
        return "warning";
      case "GOODS_RECEIPT":
      case "PURCHASE_RECEIPT":
      case "STOCK_TRANSFER_IN":
      case "ADJUSTMENT_ADD":
        return "success";
      case "INVOICE_SALE":
        return "neutral";
      case "DAMAGE_WRITE_OFF":
      case "ADJUSTMENT_REMOVE":
        return "danger";
      default:
        return "neutral";
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      width="2xl"
      title={
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-emerald-600" />
          <span>Movement History Ledger</span>
        </div>
      }
      description={`${selectedRow.variantName} (${selectedRow.skuCode}) | Pack Size: 1 ${selectedRow.caseUnitName} = ${selectedRow.caseFactor} ${selectedRow.baseUnit}s`}
    >
      <div className="space-y-6">
        {/* Variant Overview Header Card */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-semibold uppercase text-gray-400">
              Current Calculated Network Balance
            </span>
            <div className="text-xl font-bold text-emerald-800 mt-0.5">
              {formatFMCGQuantity(
                selectedRow.totalQty,
                selectedRow.caseFactor,
                selectedRow.caseUnitName,
                selectedRow.baseUnit
              )}
            </div>
            <div className="text-xs text-gray-500 font-mono">
              {selectedRow.totalQty.toLocaleString()} {selectedRow.baseUnit}s
              across all nodes
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-medium">
              {movements.length} Ledger Events
            </span>
          </div>
        </div>

        {/* Movement Type Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Filter className="w-3.5 h-3.5 text-gray-400 shrink-0" />
          {[
            { id: "all", label: "All Movements" },
            { id: "opening_balance", label: "Opening Bal" },
            { id: "adjustment", label: "Adjustments" },
            { id: "damage", label: "Damages" },
            { id: "dispatch", label: "Dispatches" },
            { id: "receipt", label: "Receipts" },
            { id: "sale", label: "Secondary Sales" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setMovementFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                movementFilter === tab.id
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Timeline / Ledger Events Table */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="p-8 text-center bg-gray-50 rounded-xl text-gray-500 text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>Loading movement history...</span>
            </div>
          ) : loadError ? (
            <div className="p-8 text-center bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
              {loadError}
            </div>
          ) : filteredMovements.length === 0 ? (
            <div className="p-8 text-center bg-gray-50 rounded-xl text-gray-400 text-xs">
              No stock movements found under filter &ldquo;{movementFilter}
              &rdquo;.
            </div>
          ) : (
            filteredMovements.map((mov) => {
              const caseFactor = selectedRow.caseFactor || 24;
              const caseUnit = selectedRow.caseUnitName || "Case";
              const baseUnit = selectedRow.baseUnit || "Piece";

              return (
                <div
                  key={mov.id}
                  className="p-4 rounded-xl border border-gray-200 bg-white shadow-xs space-y-2 hover:border-emerald-300 transition-colors"
                >
                  {/* Top Row: Date, Badge, Qty */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant={getMovementBadgeVariant(mov.movementType)}>
                        {mov.movementType.replaceAll("_", " ")}
                      </Badge>
                      <span className="font-semibold text-gray-900 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {formatNepalDate(mov.movementDate)}
                      </span>
                    </div>

                    {/* FMCG Formatted Quantity */}
                    <div className="text-right">
                      <span className="font-bold text-sm text-gray-900">
                        {formatFMCGQuantity(
                          mov.quantityBase,
                          caseFactor,
                          caseUnit,
                          baseUnit
                        )}
                      </span>
                      <span className="block text-[10px] text-gray-400 font-mono">
                        {mov.quantityBase.toLocaleString()} {baseUnit}s
                      </span>
                    </div>
                  </div>

                  {/* Node Routing: From -> To */}
                  <div className="flex items-center gap-2 text-xs text-gray-700 bg-gray-50/70 p-2.5 rounded-lg">
                    <span className="font-medium truncate max-w-[180px]">
                      {mov.fromWarehouseName || "External / Outside"}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="font-medium truncate max-w-[180px]">
                      {mov.toWarehouseName || "External / Write-off"}
                    </span>
                  </div>

                  {/* Metadata: Challan, Batch, Reason, User */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {mov.batchCode && (
                        <span className="font-mono text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                          Batch: {mov.batchCode}
                        </span>
                      )}
                      {mov.referenceNo && (
                        <span className="font-mono text-gray-700">
                          Ref: <strong>{mov.referenceNo}</strong>
                        </span>
                      )}
                      {mov.reasonCode && (
                        <span className="text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded font-medium">
                          Reason: {mov.reasonCode}
                        </span>
                      )}
                      <span className="text-gray-500">
                        By: <strong className="text-gray-700">{mov.createdByName}</strong>
                      </span>
                    </div>

                    <span className="font-mono text-gray-400">
                      ID: {mov.id.slice(0, 8)}
                    </span>
                  </div>
                  {mov.notes && (
                    <div className="text-[11px] text-gray-500 italic">
                      {mov.notes}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Ledger Immutability Disclaimer */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-gray-200 text-slate-600 text-xs flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-[11px] leading-relaxed">
            <strong>Data Dictionary Invariant (INV-1):</strong> Stock movements
            are permanent and append-only. No records can be modified or deleted.
            Balances are derived dynamically by summing stock receipts against
            dispatches, sales, and verified adjustments.
          </div>
        </div>
      </div>
    </Sheet>
  );
}
