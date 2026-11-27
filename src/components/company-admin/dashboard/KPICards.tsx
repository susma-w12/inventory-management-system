"use client";

import React from "react";
import {
  Boxes,
  Truck,
  Clock,
  AlertTriangle,
  TrendingUp,
  ShieldAlert,
  ArrowUpRight,
} from "lucide-react";
import { formatFMCGQuantity, formatNPR } from "@/lib/utils";
import {
  InventoryLedgerRow,
  Transfer,
  ExpiryRiskItem,
} from "@/types";
import { MOCK_VARIANTS } from "@/lib/mockData";

interface KPICardsProps {
  ledger: InventoryLedgerRow[];
  transfers: Transfer[];
  expiryItems: ExpiryRiskItem[];
}

export function KPICards({ ledger, transfers, expiryItems }: KPICardsProps) {
  // 1. Total Stock Value across all nodes (Central + Depot + InTransit + Distributors)
  const totalStockValue = ledger.reduce((acc, row) => {
    const variant = MOCK_VARIANTS.find((v) => v.Variant_ID === row.variantId);
    const unitPrice = variant?.Trade_Price || 25;
    return acc + row.totalQty * unitPrice;
  }, 0);

  const totalBaseUnits = ledger.reduce((acc, row) => acc + row.totalQty, 0);

  // 2. In-Transit Value
  const inTransitValue = ledger.reduce((acc, row) => {
    const variant = MOCK_VARIANTS.find((v) => v.Variant_ID === row.variantId);
    const unitPrice = variant?.Trade_Price || 25;
    return acc + row.inTransitQty * unitPrice;
  }, 0);

  const inTransitBaseUnits = ledger.reduce((acc, row) => acc + row.inTransitQty, 0);

  // 3. Pending Receipts
  const pendingTransfers = transfers.filter((t) => t.Status === "pending");
  const overdueTransfers = pendingTransfers.filter((t) => {
    const dispatchDate = new Date(t.Dispatched_At);
    const now = new Date("2026-11-19T00:00:00Z");
    const diffDays = Math.floor(
      (now.getTime() - dispatchDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    return diffDays > 3;
  });

  // 4. Expiry Risk
  const totalRiskValue = expiryItems.reduce(
    (acc, item) => acc + item.totalRiskValueNPR,
    0
  );
  const criticalBatches = expiryItems.filter((i) => i.riskLevel === "critical");

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {/* 1. Total Stock Value */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-105" />
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Stock Value
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            {formatNPR(totalStockValue)}
          </div>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            Volume:{" "}
            <span className="text-gray-700 font-semibold">
              {formatFMCGQuantity(totalBaseUnits, 24, "Case", "Unit")}
            </span>
          </p>
          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-emerald-700 font-medium flex items-center gap-0.5">
              <TrendingUp className="w-3.5 h-3.5" /> +4.2% MoM
            </span>
            <span className="text-gray-400">All 4 Multi-Nodes</span>
          </div>
        </div>
      </div>

      {/* 2. In-Transit Value */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-105" />
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              In-Transit Value
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-xs">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            {formatNPR(inTransitValue)}
          </div>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            Volume:{" "}
            <span className="text-gray-700 font-semibold">
              {formatFMCGQuantity(inTransitBaseUnits, 24, "Case", "Unit")}
            </span>
          </p>
          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-blue-700 font-medium flex items-center gap-1">
              {pendingTransfers.length} active consignment
            </span>
            <span className="text-gray-400">System Transit Node</span>
          </div>
        </div>
      </div>

      {/* 3. Pending Receipts */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-105" />
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Pending Receipts
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-xs">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            {pendingTransfers.length}{" "}
            <span className="text-base font-normal text-gray-500">
              {pendingTransfers.length === 1 ? "Transfer" : "Transfers"}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            {overdueTransfers.length > 0 ? (
              <span className="text-red-600 font-bold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {overdueTransfers.length} Delayed (&gt; 3 Days)
              </span>
            ) : (
              <span className="text-emerald-600 font-semibold">
                All consignments on schedule
              </span>
            )}
          </p>
          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-amber-800 font-medium">Awaiting Gate-In</span>
            <span className="text-gray-400">Two-Phase Engine</span>
          </div>
        </div>
      </div>

      {/* 4. Expiry Risk */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-rose-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-105" />
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Expiry Risk Exposure
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shadow-xs">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            {formatNPR(totalRiskValue)}
          </div>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            {criticalBatches.length > 0 ? (
              <span className="text-rose-600 font-bold">
                {criticalBatches.length} Critical Batch (&lt; 30 Days)
              </span>
            ) : (
              <span className="text-gray-600">No immediate expiry</span>
            )}
          </p>
          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-rose-700 font-medium">FEFO Watchlist</span>
            <span className="text-gray-400">Batch Enforcement</span>
          </div>
        </div>
      </div>
    </div>
  );
}
