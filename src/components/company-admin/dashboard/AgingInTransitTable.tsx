"use client";

import React from "react";
import Link from "next/link";
import {
  Truck,
  AlertTriangle,
  Clock,
  ArrowRight,
  Warehouse,
  ShieldAlert,
} from "lucide-react";
import { Transfer, TransferLine } from "@/types";
import { Badge } from "@/components/ui/badge";
import { formatNepalDate, formatFMCGQuantity } from "@/lib/utils";
import {
  MOCK_LOCATIONS,
  MOCK_VARIANT_UNITS,
} from "@/lib/mockData";

interface AgingInTransitTableProps {
  transfers: Transfer[];
  transferLines: TransferLine[];
}

export function AgingInTransitTable({
  transfers,
  transferLines,
}: AgingInTransitTableProps) {
  const currentDate = new Date("2026-11-19T00:00:00Z");

  // Filter transfers that are pending / in-transit
  const pendingTransfers = transfers.filter((t) => t.Status === "pending");

  const getDaysInTransit = (dispatchedAt: string) => {
    const dispatchDate = new Date(dispatchedAt);
    const diffMs = currentDate.getTime() - dispatchDate.getTime();
    return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  };

  const getLocation = (id: string) =>
    MOCK_LOCATIONS.find((l) => l.Location_ID === id);

  const getTransferTotalCases = (transferId: string) => {
    const lines = transferLines.filter((l) => l.Transfer_ID === transferId);
    let totalBase = 0;
    let factor = 24;

    for (const line of lines) {
      totalBase += line.Dispatched_Qty;
      const unit = MOCK_VARIANT_UNITS.find((u) => u.Variant_ID === line.Variant_ID);
      if (unit?.Factor_To_Base) {
        factor = unit.Factor_To_Base;
      }
    }

    return formatFMCGQuantity(totalBase, factor, "Case", "Piece");
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Aging In-Transit Consignments
              </h2>
              <p className="text-xs text-gray-500">
                Active shipments in transit (highlighted red if &gt; 3 days)
              </p>
            </div>
          </div>
          <Link
            href="/company-admin/transfers"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 group"
          >
            All Transfers
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {pendingTransfers.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-xs">
            No consignments currently in transit. All goods received safely.
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-400 uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 font-semibold">Consignment</th>
                  <th className="py-2.5 font-semibold">Route (From → To)</th>
                  <th className="py-2.5 font-semibold">Dispatched</th>
                  <th className="py-2.5 font-semibold">Volume</th>
                  <th className="py-2.5 font-semibold text-right">In-Transit Aging</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pendingTransfers.map((t) => {
                  const days = getDaysInTransit(t.Dispatched_At);
                  const isOverdue = days > 3;
                  const fromLoc = getLocation(t.From_Location_ID);
                  const toLoc = getLocation(t.To_Location_ID);

                  return (
                    <tr
                      key={t.Transfer_ID}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 pr-2">
                        <div className="font-bold text-gray-900 font-mono">
                          {t.Reference_No || t.Transfer_ID}
                        </div>
                        <div className="text-[11px] text-gray-400">
                          {t.Transfer_ID}
                        </div>
                      </td>
                      <td className="py-3 pr-2">
                        <div className="text-gray-900 font-medium">
                          {fromLoc?.Name || "Central Warehouse"}
                        </div>
                        <div className="text-[11px] text-gray-500 flex items-center gap-1">
                          <span>→</span> {toLoc?.Name || "Distributor Godown"}
                        </div>
                      </td>
                      <td className="py-3 pr-2 text-gray-600 whitespace-nowrap">
                        <div className="flex items-center gap-1 font-medium">
                          <Clock className="w-3 h-3 text-gray-400" />
                          {formatNepalDate(t.Dispatched_At)}
                        </div>
                      </td>
                      <td className="py-3 pr-2 font-medium text-gray-800 whitespace-nowrap">
                        {getTransferTotalCases(t.Transfer_ID)}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-100 text-red-700 border border-red-300 animate-pulse">
                            <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                            {days} Days (Delayed)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            <Clock className="w-3 h-3 text-blue-500" />
                            {days} {days === 1 ? "Day" : "Days"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
        <span className="flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
          Shipments &gt; 3 days trigger automated delay inquiries
        </span>
        <span className="font-medium text-gray-700">Nepal Terai & Highway Transit</span>
      </div>
    </div>
  );
}
