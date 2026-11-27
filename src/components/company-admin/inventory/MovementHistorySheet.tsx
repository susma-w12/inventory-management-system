"use client";

import React, { useState } from "react";
import {
  History,
  Calendar,
  ArrowRight,
  ShieldCheck,
  Filter,
} from "lucide-react";
import { StockMovement, InventoryLedgerRow, MovementType } from "@/types";
import { MOCK_LOCATIONS, MOCK_STOCK_MOVEMENTS } from "@/lib/mockData";
import { Sheet } from "@/components/ui/Sheet";
import { Badge } from "@/components/ui/badge";
import { formatFMCGQuantity, formatNepalDate } from "@/lib/utils";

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

  if (!selectedRow) return null;

  const variantMovements = MOCK_STOCK_MOVEMENTS.filter(
    (m) => m.Variant_ID === selectedRow.variantId
  );

  const filteredMovements = variantMovements.filter((mov) => {
    if (movementFilter === "all") return true;
    return mov.Movement_Type === movementFilter;
  });

  const getMovementBadgeVariant = (type: MovementType | string) => {
    switch (type) {
      case "opening_balance":
        return "info";
      case "dispatch":
        return "warning";
      case "receipt":
        return "success";
      case "sale":
        return "neutral";
      case "damage":
        return "danger";
      case "adjustment":
        return "warning";
      default:
        return "neutral";
    }
  };

  const getLocationName = (locationId?: string | null) => {
    if (!locationId) return "External / Outside";
    const loc = MOCK_LOCATIONS.find((l) => l.Location_ID === locationId);
    return loc ? loc.Name : locationId;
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
              {selectedRow.totalQty.toLocaleString()} {selectedRow.baseUnit}s across all nodes
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-medium">
              {variantMovements.length} Ledger Events
            </span>
          </div>
        </div>

        {/* Movement Type Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Filter className="w-3.5 h-3.5 text-gray-400 shrink-0" />
          {[
            { id: "all", label: "All Movements" },
            { id: "dispatch", label: "Dispatches" },
            { id: "receipt", label: "Receipts" },
            { id: "sale", label: "Secondary Sales" },
            { id: "damage", label: "Damages" },
            { id: "opening_balance", label: "Opening Bal" },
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
          {filteredMovements.length === 0 ? (
            <div className="p-8 text-center bg-gray-50 rounded-xl text-gray-400 text-xs">
              No stock movements found under filter &ldquo;{movementFilter}&rdquo;.
            </div>
          ) : (
            filteredMovements.map((mov) => {
              const caseFactor = selectedRow.caseFactor || 24;
              const caseUnit = selectedRow.caseUnitName || "Case";
              const baseUnit = selectedRow.baseUnit || "Piece";

              return (
                <div
                  key={mov.Movement_ID}
                  className="p-4 rounded-xl border border-gray-200 bg-white shadow-xs space-y-2 hover:border-emerald-300 transition-colors"
                >
                  {/* Top Row: Date, Badge, Qty */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant={getMovementBadgeVariant(mov.Movement_Type)}>
                        {mov.Movement_Type.replace("_", " ").toUpperCase()}
                      </Badge>
                      <span className="font-semibold text-gray-900 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {formatNepalDate(mov.Movement_Date)}
                      </span>
                    </div>

                    {/* FMCG Formatted Quantity */}
                    <div className="text-right">
                      <span className="font-bold text-sm text-gray-900">
                        {formatFMCGQuantity(mov.Quantity, caseFactor, caseUnit, baseUnit)}
                      </span>
                      <span className="block text-[10px] text-gray-400 font-mono">
                        {mov.Quantity} {baseUnit}s
                      </span>
                    </div>
                  </div>

                  {/* Node Routing: From -> To */}
                  <div className="flex items-center gap-2 text-xs text-gray-700 bg-gray-50/70 p-2.5 rounded-lg">
                    <span className="font-medium truncate max-w-[180px]">
                      {getLocationName(mov.From_Location_ID)}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="font-medium truncate max-w-[180px]">
                      {getLocationName(mov.To_Location_ID)}
                    </span>
                  </div>

                  {/* Metadata: Challan, Counterparty, Reason */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 pt-1">
                    <div className="flex items-center gap-3">
                      {mov.Reference_No && (
                        <span className="font-mono text-gray-700">
                          Ref: <strong>{mov.Reference_No}</strong>
                        </span>
                      )}
                      {mov.Counterparty && (
                        <span className="text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded font-medium">
                          Retailer: {mov.Counterparty}
                        </span>
                      )}
                      {mov.Reason_Code && (
                        <span className="text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded font-medium">
                          Reason: {mov.Reason_Code}
                        </span>
                      )}
                    </div>

                    <span className="font-mono text-gray-400">
                      ID: {mov.Movement_ID}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Ledger Immutability Disclaimer */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-gray-200 text-slate-600 text-xs flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-[11px] leading-relaxed">
            <strong>Data Dictionary Invariant (INV-1):</strong> Stock movements are permanent and append-only. No records can be modified or deleted. Balances are derived dynamically by summing stock receipts against dispatches, sales, and verified adjustments.
          </div>
        </div>
      </div>
    </Sheet>
  );
}
