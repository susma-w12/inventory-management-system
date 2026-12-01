"use client";

import React from "react";
import Link from "next/link";
import { Warehouse, ArrowUpRight } from "lucide-react";
import { DistributorGodownStockItem } from "@/lib/mockData";
import { formatNPR } from "@/lib/utils";

interface GodownStockBreakdownProps {
  stock: DistributorGodownStockItem[];
}

export function GodownStockBreakdown({ stock }: GodownStockBreakdownProps) {
  const totalValue = stock.reduce((sum, item) => sum + item.cases * (item.ratePerCase ?? 0), 0);
  const totalCases = stock.reduce((sum, item) => sum + item.cases, 0);

  // Group by warehouse
  const warehouseMap = new Map<string, { name: string; code: string; cases: number; value: number; skus: number }>();
  for (const item of stock) {
    const whId = item.warehouseId ?? "wh-teku";
    const existing = warehouseMap.get(whId) ?? {
      name: item.warehouseName ?? "Teku Main Godown",
      code: item.warehouseCode ?? "WH-DWH-01",
      cases: 0,
      value: 0,
      skus: 0,
    };
    existing.cases += item.cases;
    existing.value += item.cases * (item.ratePerCase ?? 0);
    existing.skus += 1;
    warehouseMap.set(whId, existing);
  }
  const warehouses = Array.from(warehouseMap.values()).sort((a, b) => b.value - a.value);

  // Group by category
  const categoryMap = new Map<string, { category: string; cases: number; value: number }>();
  for (const item of stock) {
    const existing = categoryMap.get(item.category) ?? {
      category: item.category,
      cases: 0,
      value: 0,
    };
    existing.cases += item.cases;
    existing.value += item.cases * (item.ratePerCase ?? 0);
    categoryMap.set(item.category, existing);
  }
  const categories = Array.from(categoryMap.values()).sort((a, b) => b.value - a.value);

  const barColors = ["bg-slate-900", "bg-emerald-600", "bg-indigo-600", "bg-amber-500"];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
              <Warehouse className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Godown &amp; Category Mix
              </h2>
              <p className="text-xs text-slate-500">
                {totalCases.toLocaleString()} Cases &bull; {formatNPR(totalValue)} total value
              </p>
            </div>
          </div>
          <Link
            href="/distributor/inventory"
            className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
          >
            Inventory <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Warehouse Split */}
        <div className="space-y-2.5 mb-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            By Warehouse
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {warehouses.map((wh) => {
              const pct = totalValue > 0 ? Math.round((wh.value / totalValue) * 100) : 0;
              return (
                <div
                  key={wh.code}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200/80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {wh.name}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums shrink-0">
                      {pct}%
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 tabular-nums mt-1">
                    {formatNPR(wh.value)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {wh.cases} Cases &bull; {wh.skus} SKUs
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            By Product Category
          </div>
          {categories.map((cat, idx) => {
            const pct = totalValue > 0 ? Math.round((cat.value / totalValue) * 100) : 0;
            return (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{cat.category}</span>
                  <span className="text-slate-900 font-semibold tabular-nums">
                    {formatNPR(cat.value)}{" "}
                    <span className="text-slate-400 font-normal">({cat.cases} Cs)</span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${barColors[idx % barColors.length]}`}
                    style={{ width: `${Math.max(pct, 4)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
