"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import type {
  LowStockSkuRow,
  WarehouseValuationRow,
} from "@/lib/company-admin/reports";
import { WarehouseValuationChart } from "./ReportCharts";
import { formatNPR } from "@/lib/utils";

interface WarehouseStockReportProps {
  warehouses: WarehouseValuationRow[];
  lowStockItems: LowStockSkuRow[];
  lowStockThresholdCases: number;
}

export function WarehouseStockReport({
  warehouses,
  lowStockItems,
  lowStockThresholdCases,
}: WarehouseStockReportProps) {
  const [search, setSearch] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState<string>("all");

  const filteredLowStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lowStockItems.filter((item) => {
      if (warehouseFilter !== "all" && item.warehouseId !== warehouseFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.productName.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.warehouseName.toLowerCase().includes(q)
      );
    });
  }, [lowStockItems, search, warehouseFilter]);

  return (
    <div className="space-y-4">
      <WarehouseValuationChart warehouses={warehouses} />

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#162B4C]">
              Warehouse Valuation Summary
            </h3>
            <p className="text-xs text-slate-500">
              Active company facilities, capacity utilization, and trade stock
              value
            </p>
          </div>
          <Link
            href="/company-admin/warehouses"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#162B4C] hover:text-[#22A2EA] transition-colors"
          >
            Manage Warehouses
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Warehouse</th>
                <th className="py-2.5 px-4">Code</th>
                <th className="py-2.5 px-4 text-right">Active SKUs</th>
                <th className="py-2.5 px-4 text-right">Available Cases</th>
                <th className="py-2.5 px-4 text-right">Utilization</th>
                <th className="py-2.5 px-4 text-right">Stock Value (NPR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {warehouses.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-slate-500 text-xs"
                  >
                    No active company warehouses found.
                  </td>
                </tr>
              ) : (
                warehouses.map((wh) => (
                  <tr
                    key={wh.id}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {wh.name}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {wh.code}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                      {wh.skuCount}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700 font-medium">
                      {wh.totalCases.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                      {wh.utilizationPct !== null
                        ? `${wh.utilizationPct}%`
                        : "—"}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900">
                      {formatNPR(wh.stockValueNPR)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#162B4C]">
              Low-Stock Alert List (≤ {lowStockThresholdCases} cases)
            </h3>
            <p className="text-xs text-slate-500">
              SKUs at or below your configured low-stock threshold
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or product..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
              />
            </div>

            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400"
            >
              <option value="all">All Warehouses</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Product & SKU</th>
                <th className="py-2.5 px-4">Warehouse</th>
                <th className="py-2.5 px-4 text-right">Available Cases</th>
                <th className="py-2.5 px-4 text-right">Threshold</th>
                <th className="py-2.5 px-4 text-right">Stock Value</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredLowStock.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-slate-500 text-xs"
                  >
                    No SKUs are currently below the {lowStockThresholdCases}
                    -case threshold.
                  </td>
                </tr>
              ) : (
                filteredLowStock.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {item.productName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {item.sku}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {item.warehouseName}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-rose-600">
                      {item.availableCases.toLocaleString()} cases
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-500">
                      {item.thresholdCases} cases
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                      {formatNPR(item.valueNPR)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href="/company-admin/inventory"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#162B4C] hover:text-[#22A2EA] transition-colors"
                      >
                        Restock
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
