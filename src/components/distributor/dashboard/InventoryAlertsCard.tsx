"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, CalendarClock, ArrowUpRight, PackageX } from "lucide-react";
import { DistributorGodownStockItem } from "@/lib/mockData";

interface InventoryAlertsCardProps {
  stock: DistributorGodownStockItem[];
}

export function InventoryAlertsCard({ stock }: InventoryAlertsCardProps) {
  const lowOrOutItems = stock.filter(
    (s) => s.status === "out_of_stock" || s.status === "low_stock"
  );

  // Check near-expiry (< 90 days from 2026-11-29 reference date)
  const refDate = new Date("2026-11-29T00:00:00Z");
  const nearExpiryItems = stock.filter((item) => {
    const exp = new Date(item.expiryDate);
    const diffDays = Math.ceil((exp.getTime() - refDate.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 90;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden flex flex-col justify-between h-full">
      <div>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Stock &amp; Expiry Alerts
              </h2>
              <p className="text-xs text-slate-500">
                {lowOrOutItems.length} stock alerts &bull; {nearExpiryItems.length} expiry risk
              </p>
            </div>
          </div>
          <Link
            href="/distributor/inventory"
            className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
          >
            View All <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {lowOrOutItems.map((item) => {
            const isOut = item.status === "out_of_stock";
            return (
              <div
                key={`${item.warehouseId}-${item.variantId}`}
                className="px-5 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {isOut && <PackageX className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {item.variantName}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {item.warehouseName} &bull; Min {item.reorderLevelCases} Cs
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums border ${
                      isOut
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    }`}
                  >
                    {isOut ? "0 Cases" : `${item.cases} Cases`}
                  </span>
                </div>
              </div>
            );
          })}

          {nearExpiryItems.map((item) => (
            <div
              key={`exp-${item.warehouseId}-${item.variantId}`}
              className="px-5 py-3 flex items-center justify-between gap-3 bg-rose-50/30"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {item.variantName}
                  </span>
                </div>
                <div className="text-[11px] text-rose-600 font-medium mt-0.5">
                  Exp: {item.expiryDate} &bull; Batch {item.batchCode}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                &lt; 90 Days
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
        <span className="text-[11px] text-slate-500">
          Replenish low SKUs from Central Hub
        </span>
        <Link
          href="/distributor/orders"
          className="text-xs font-semibold text-slate-900 hover:underline inline-flex items-center gap-1"
        >
          Create PO <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
