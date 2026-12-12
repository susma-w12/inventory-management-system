"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronRight,
  MoreHorizontal,
  FileText,
  Scale,
} from "lucide-react";
import { InventoryLedgerRow, NodeStockBreakdown } from "@/types";
import { Badge } from "@/components/ui/badge";

interface StockTableProps {
  rows: InventoryLedgerRow[];
  disableExpand?: boolean;
  onInspectLedger: (variantId: string) => void;
  onAdjustStock: (row: InventoryLedgerRow) => void;
}

export function StockTable({
  rows,
  disableExpand = false,
  onInspectLedger,
  onAdjustStock,
}: StockTableProps) {
  const [expandedRowIds, setExpandedRowIds] = useState<Set<string>>(new Set());
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number } | null>(null);

  useEffect(() => {
    if (!activeMenuId) return;
    const closeMenu = () => {
      setActiveMenuId(null);
      setMenuPosition(null);
    };
    window.addEventListener("scroll", closeMenu, true);
    window.addEventListener("resize", closeMenu);
    return () => {
      window.removeEventListener("scroll", closeMenu, true);
      window.removeEventListener("resize", closeMenu);
    };
  }, [activeMenuId]);

  const toggleRow = (variantId: string) => {
    setExpandedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(variantId)) {
        next.delete(variantId);
      } else {
        next.add(variantId);
      }
      return next;
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-medium text-slate-500">
              {!disableExpand && <th className="py-3 px-3 w-10 text-center"></th>}
              <th className="py-3 px-4 min-w-[130px] font-semibold text-slate-600">ID SKU</th>
              <th className="py-3 px-4 min-w-[240px] font-semibold text-slate-600">Item Name</th>
              <th className="py-3 px-4 min-w-[140px] font-semibold text-slate-600">Category</th>
              <th className="py-3 px-4 min-w-[140px] font-semibold text-slate-600">Total Network Stock</th>
              <th className="py-3 px-4 min-w-[180px] font-semibold text-slate-600">Network Distribution</th>
              <th className="py-3 px-4 w-16 text-right font-semibold text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={disableExpand ? 6 : 7} className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <p className="text-sm font-medium text-slate-600">No inventory items found</p>
                    <p className="text-xs text-slate-400">Try adjusting your filters, search keyword, or status.</p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const isExpanded = expandedRowIds.has(row.variantId);
                const cases = Math.floor(row.totalQty / row.caseFactor);
                const inTransitCases = Math.floor((row.inTransitQty || 0) / row.caseFactor);
                const isMenuOpen = activeMenuId === row.variantId;
                const physicalNodeStocks = (row.nodeStocks || []).filter(
                  (n) => n.locationType !== "in_transit"
                );
                const stockedCount =
                  row.stockedNodeCount ??
                  physicalNodeStocks.filter((n) => n.quantity > 0).length;
                const totalNodes =
                  row.totalNodeCount ?? physicalNodeStocks.length;
                const hasStockout =
                  row.hasLocalizedStockout ??
                  physicalNodeStocks.some((n) => n.quantity <= 0);

                return (
                  <React.Fragment key={row.variantId}>
                    {/* Main Row (Summary) */}
                    <tr
                      onClick={disableExpand ? undefined : () => toggleRow(row.variantId)}
                      className={`transition-colors ${
                        disableExpand
                          ? "hover:bg-slate-50/80 bg-white"
                          : `cursor-pointer ${isExpanded ? "bg-slate-50/60" : "hover:bg-slate-50/80 bg-white"}`
                      }`}
                    >
                      {/* Expand / Collapse Chevron */}
                      {!disableExpand && (
                        <td className="py-3.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleRow(row.variantId);
                            }}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-200/50 transition-colors"
                            aria-label={isExpanded ? "Collapse row" : "Expand row"}
                          >
                            <ChevronRight
                              className={`w-4 h-4 transition-transform duration-150 ${
                                isExpanded ? "rotate-90 text-slate-700" : ""
                              }`}
                            />
                          </button>
                        </td>
                      )}

                      {/* ID SKU */}
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-900">
                        {row.skuCode}
                      </td>

                      {/* Item Name */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {row.variantName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {row.brand} &bull; 1 {row.caseUnitName} = {row.caseFactor} {row.baseUnit}s
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 text-slate-600 font-medium">
                        {row.category}
                      </td>

                      {/* Total Network Stock */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {cases.toLocaleString()} {row.caseUnitName}s
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {row.totalQty.toLocaleString()} {row.baseUnit}s
                        </div>
                        {inTransitCases > 0 && (
                          <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                            ({inTransitCases.toLocaleString()} Cases In-Transit)
                          </div>
                        )}
                      </td>

                      {/* Network Distribution / Stocked Locations */}
                      <td className="py-3.5 px-4">
                        {hasStockout ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className="bg-amber-50 text-amber-800 border-amber-200 font-medium"
                            >
                              {stockedCount} of {totalNodes} Locations Stocked
                            </Badge>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className="bg-emerald-50 text-emerald-800 border-emerald-200 font-medium"
                            >
                              {stockedCount} of {totalNodes} Locations Stocked
                            </Badge>
                          </div>
                        )}
                      </td>

                      {/* Actions Menu */}
                      <td className="py-3.5 px-4 text-right relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isMenuOpen) {
                              setActiveMenuId(null);
                              setMenuPosition(null);
                            } else {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setMenuPosition({
                                top: rect.bottom + 4,
                                right: window.innerWidth - rect.right,
                              });
                              setActiveMenuId(row.variantId);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {isMenuOpen && menuPosition && (
                          <>
                            {/* Backdrop */}
                            <div
                              className="fixed inset-0 z-40"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId(null);
                                setMenuPosition(null);
                              }}
                            />

                            {/* Popover Menu */}
                            <div
                              style={{ top: menuPosition.top, right: menuPosition.right }}
                              className="fixed z-50 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-left animate-in fade-in zoom-in-95 duration-100"
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                  setMenuPosition(null);
                                  onInspectLedger(row.variantId);
                                }}
                                className="w-full px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                              >
                                <FileText className="w-3.5 h-3.5 text-slate-400" />
                                Inspect Ledger Trail
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                  setMenuPosition(null);
                                  onAdjustStock(row);
                                }}
                                className="w-full px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                              >
                                <Scale className="w-3.5 h-3.5 text-slate-400" />
                                Request Adjustment
                              </button>
                            </div>
                          </>
                        )}
                      </td>
                    </tr>

                    {/* Expanded Row (Granular Location Detail) */}
                    {!disableExpand && isExpanded && (
                      <tr className="bg-slate-50/40">
                        <td colSpan={7} className="py-3 px-4 pl-12 pr-6">
                          <div className="bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
                            {/* Sub-header */}
                            <div className="px-4 py-2 bg-slate-50/75 border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
                              <div className="font-semibold text-slate-700">
                                Location Stock Breakdown: <span className="text-slate-900">{row.variantName}</span>
                              </div>
                            </div>

                            {/* Nested Sub-Table */}
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/30 text-[11px] font-medium text-slate-500">
                                  <th className="py-2.5 px-4 font-semibold">Warehouse</th>
                                  <th className="py-2.5 px-4 font-semibold">Operating Entity</th>
                                  <th className="py-2.5 px-4 font-semibold">On-Hand Stock</th>
                                  <th className="py-2.5 px-4 font-semibold">Location Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {physicalNodeStocks.map((node: NodeStockBreakdown) => (
                                  <tr
                                    key={node.locationId}
                                    className="hover:bg-slate-50/60 transition-colors"
                                  >
                                    {/* Warehouse Name & Code */}
                                    <td className="py-2.5 px-4">
                                      <div className="font-semibold text-slate-900">
                                        {node.locationName}
                                      </div>
                                      <div className="text-[11px] text-slate-400 font-mono">
                                        {node.locationCode} &bull; {node.city}
                                      </div>
                                    </td>

                                    {/* Operating Entity */}
                                    <td className="py-2.5 px-4 text-slate-600">
                                      {node.operatingEntity}
                                    </td>

                                    {/* On-Hand Stock */}
                                    <td className="py-2.5 px-4">
                                      <div className="font-semibold text-slate-900">
                                        {node.cases.toLocaleString()} {row.caseUnitName}s
                                      </div>
                                      <div className="text-[11px] text-slate-400 font-mono">
                                        {node.quantity.toLocaleString()} {row.baseUnit}s
                                      </div>
                                    </td>

                                    {/* Location Status Badge */}
                                    <td className="py-2.5 px-4">
                                      {node.status === "available" && (
                                        <Badge
                                          variant="outline"
                                          className="bg-emerald-50 text-emerald-700 border-emerald-200"
                                        >
                                          Available
                                        </Badge>
                                      )}
                                      {node.status === "low_stock" && (
                                        <Badge
                                          variant="outline"
                                          className="bg-amber-50 text-amber-700 border-amber-200"
                                        >
                                          Low Stock
                                        </Badge>
                                      )}
                                      {node.status === "out_of_stock" && (
                                        <Badge
                                          variant="outline"
                                          className="bg-rose-50 text-rose-700 border-rose-200"
                                        >
                                          Out of Stock
                                        </Badge>
                                      )}
                                      {node.status === "in_transit" && (
                                        <Badge
                                          variant="outline"
                                          className="bg-sky-50 text-sky-700 border-sky-200"
                                        >
                                          In-Transit
                                        </Badge>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
