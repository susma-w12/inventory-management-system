"use client";

import React, { useState } from "react";
import { useMemo } from "react";
import {
  MoreHorizontal,
  FileText,
  Clock,
  CheckCircle2,
  Truck,
  ShieldAlert,
  PackageCheck,
} from "lucide-react";
import type {
  CompanyTransferLineItem,
  CompanyTransferListItem,
} from "@/lib/company-admin/transfers";
import { formatNepalDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface TransferTableProps {
  transfers: CompanyTransferListItem[];
  transferLines: CompanyTransferLineItem[];
  onViewLinesClick: (transfer: CompanyTransferListItem) => void;
  onViewDiscrepancyClick?: (transfer: CompanyTransferListItem) => void;
  onConfirmReceiptClick?: (transfer: CompanyTransferListItem) => void;
}

export function TransferTable({
  transfers,
  transferLines,
  onViewLinesClick,
  onViewDiscrepancyClick,
  onConfirmReceiptClick,
}: TransferTableProps) {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const currentDate = useMemo(() => new Date(), []);

  const getDaysInTransit = (dispatchedAt: string) => {
    const dispatchDate = new Date(dispatchedAt);
    const diffMs = currentDate.getTime() - dispatchDate.getTime();
    return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  };

  const getLinesForTransfer = (transferId: string) =>
    transferLines.filter((tl) => tl.Transfer_ID === transferId);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-medium text-slate-500">
              <th className="py-3 px-4 min-w-[120px] font-semibold text-slate-600">Transfer ID</th>
              <th className="py-3 px-4 min-w-[140px] font-semibold text-slate-600">Challan / Ref No</th>
              <th className="py-3 px-4 min-w-[180px] font-semibold text-slate-600">Origin (From)</th>
              <th className="py-3 px-4 min-w-[180px] font-semibold text-slate-600">Destination (To)</th>
              <th className="py-3 px-4 min-w-[130px] font-semibold text-slate-600">Dispatched Date</th>
              <th className="py-3 px-4 min-w-[140px] font-semibold text-slate-600">In-Transit Aging</th>
              <th className="py-3 px-4 min-w-[140px] font-semibold text-slate-600">Volume</th>
              <th className="py-3 px-4 min-w-[130px] font-semibold text-slate-600">Consignment Status</th>
              <th className="py-3 px-4 w-16 text-right font-semibold text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {transfers.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <p className="text-sm font-medium text-slate-600">No stock transfers found</p>
                    <p className="text-xs text-slate-400">Try adjusting your filters, date range, or search keyword.</p>
                  </div>
                </td>
              </tr>
            ) : (
              transfers.map((t) => {
                const lines = getLinesForTransfer(t.Transfer_ID);
                const daysInTransit = getDaysInTransit(t.Dispatched_At);
                const isMenuOpen = activeMenuId === t.Transfer_ID;

                const skuCount = new Set(lines.map((l) => l.Variant_ID)).size || (lines.length > 0 ? lines.length : 1);
                const totalCases = lines.reduce((acc, l) => {
                  const factor = l.factorToBase || 24;
                  return acc + Math.floor(l.Dispatched_Qty / factor);
                }, 0);

                return (
                  <tr
                    key={t.Transfer_ID}
                    className="transition-colors hover:bg-slate-50/80 bg-white"
                  >
                    {/* Transfer ID */}
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-900">
                      {t.Transfer_ID.slice(0, 8).toUpperCase()}
                    </td>

                    {/* Reference No */}
                    <td className="py-3.5 px-4 font-mono font-medium text-[#162B4C]">
                      {t.Reference_No}
                    </td>

                    {/* Origin */}
                    <td className="py-3.5 px-4 font-medium text-slate-900">
                      {t.fromWarehouseName || t.From_Location_ID}
                    </td>

                    {/* Destination */}
                    <td className="py-3.5 px-4 font-medium text-slate-900">
                      {t.toWarehouseName || t.To_Location_ID}
                    </td>

                    {/* Dispatched Date (No calendar icon) */}
                    <td className="py-3.5 px-4 text-slate-700">
                      {formatNepalDate(t.Dispatched_At)}
                    </td>

                    {/* In-Transit Aging */}
                    <td className="py-3.5 px-4 text-slate-600">
                      {t.Status === "pending" ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {daysInTransit} {daysInTransit === 1 ? "Day" : "Days"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          Delivered
                        </span>
                      )}
                    </td>

                    {/* Volume (Cases and SKU count) */}
                    <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {totalCases} Cases ({skuCount} {skuCount === 1 ? "SKU" : "SKUs"})
                    </td>

                    {/* Consignment Status Badge */}
                    <td className="py-3.5 px-4">
                      {t.Status === "completed" && (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                          Completed
                        </Badge>
                      )}

                      {t.Status === "pending" && (
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                          In-Transit
                        </Badge>
                      )}

                      {t.Status === "completed_with_exception" && (
                        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                          Exception
                        </Badge>
                      )}
                    </td>

                    {/* Actions Menu */}
                    <td className="py-3.5 px-4 text-right relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuId(isMenuOpen ? null : t.Transfer_ID);
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {isMenuOpen && (
                        <>
                          {/* Backdrop */}
                          <div
                            className="fixed inset-0 z-20"
                            onClick={() => setActiveMenuId(null)}
                          />

                          {/* Popover Menu */}
                          <div className="absolute right-4 top-10 z-30 w-52 bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-left animate-in fade-in zoom-in-95 duration-100">
                            <button
                              onClick={() => {
                                setActiveMenuId(null);
                                onViewLinesClick(t);
                              }}
                              className="w-full px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                            >
                              <FileText className="w-3.5 h-3.5 text-slate-400" />
                              View Shipment Lines & Batches
                            </button>

                            {t.Status === "completed_with_exception" && onViewDiscrepancyClick && (
                              <button
                                onClick={() => {
                                  setActiveMenuId(null);
                                  onViewDiscrepancyClick(t);
                                }}
                                className="w-full px-3.5 py-2 text-xs text-rose-700 hover:bg-rose-50 flex items-center gap-2"
                              >
                                <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                                Inspect Discrepancy Report
                              </button>
                            )}

                            {t.Status === "pending" && t.transferKind === "internal" && onConfirmReceiptClick && (
                              <button
                                onClick={() => {
                                  setActiveMenuId(null);
                                  onConfirmReceiptClick(t);
                                }}
                                className="w-full px-3.5 py-2 text-xs text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 font-medium"
                              >
                                <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
                                Confirm Internal Receipt
                              </button>
                            )}

                            {t.Status === "pending" && (
                              <button
                                onClick={() => {
                                  setActiveMenuId(null);
                                  onViewLinesClick(t);
                                }}
                                className="w-full px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                              >
                                <Truck className="w-3.5 h-3.5 text-slate-400" />
                                Track Route & Consignment
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
