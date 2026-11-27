"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Boxes,
  PlusCircle,
  Warehouse,
} from "lucide-react";
import { LowStockAlert } from "@/types";
import { formatFMCGQuantity } from "@/lib/utils";

interface LowStockAlertsTableProps {
  alerts: LowStockAlert[];
}

export function LowStockAlertsTable({ alerts }: LowStockAlertsTableProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Low Stock &amp; Reorder Alerts
              </h2>
              <p className="text-xs text-gray-500">
                Hubs and depots operating below safety stock buffer
              </p>
            </div>
          </div>
          <Link
            href="/company-admin/inventory"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 group"
          >
            Inventory Ledger
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {alerts.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-xs">
            All warehouse nodes maintain adequate safety stock.
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-400 uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 font-semibold">SKU &amp; Product</th>
                  <th className="py-2.5 font-semibold">Location</th>
                  <th className="py-2.5 font-semibold">Available Stock</th>
                  <th className="py-2.5 font-semibold">Safety Min</th>
                  <th className="py-2.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {alerts.map((item) => {
                  const isCritical = item.severity === "critical";

                  return (
                    <tr
                      key={`${item.variantId}-${item.locationId}`}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 pr-2">
                        <div className="font-bold text-gray-900">
                          {item.variantName}
                        </div>
                        <div className="text-[11px] text-gray-400 font-mono">
                          {item.skuCode}
                        </div>
                      </td>
                      <td className="py-3 pr-2 whitespace-nowrap">
                        <div className="text-gray-700 flex items-center gap-1">
                          <Warehouse className="w-3 h-3 text-gray-400" />
                          <span>{item.locationName}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-2 whitespace-nowrap">
                        <div className="font-bold text-gray-900">
                          {formatFMCGQuantity(
                            item.currentStockBase,
                            item.caseFactor,
                            item.caseUnit,
                            item.baseUnit
                          )}
                        </div>
                        <div className="text-[10px]">
                          {isCritical ? (
                            <span className="text-red-600 font-semibold flex items-center gap-0.5">
                              <AlertTriangle className="w-3 h-3" /> Critical Deficit
                            </span>
                          ) : (
                            <span className="text-amber-600 font-medium">
                              Low Reserve
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-2 text-gray-600 whitespace-nowrap font-medium">
                        {formatFMCGQuantity(
                          item.minThresholdBase,
                          item.caseFactor,
                          item.caseUnit,
                          item.baseUnit
                        )}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <Link
                          href="/company-admin/transfers"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Dispatch +{item.reorderSuggestionCases} Cs
                        </Link>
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
        <span>Safety buffer automatically factors 14 days lead time</span>
        <span className="font-medium text-gray-700">Auto-Reorder Engine</span>
      </div>
    </div>
  );
}
