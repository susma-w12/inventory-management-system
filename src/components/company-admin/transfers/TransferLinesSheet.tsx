"use client";

import React from "react";
import { PackageCheck } from "lucide-react";
import type {
  CompanyTransferLineItem,
  CompanyTransferListItem,
} from "@/lib/company-admin/transfers";
import { Sheet } from "@/components/ui/Sheet";
import { Badge } from "@/components/ui/badge";
import { formatFMCGQuantity, formatNepalDate } from "@/lib/utils";

interface TransferLinesSheetProps {
  isOpen: boolean;
  onClose: () => void;
  transfer: CompanyTransferListItem | null;
  transferLines: CompanyTransferLineItem[];
}

export function TransferLinesSheet({
  isOpen,
  onClose,
  transfer,
  transferLines,
}: TransferLinesSheetProps) {
  if (!transfer) return null;

  const lines = transferLines.filter((tl) => tl.Transfer_ID === transfer.Transfer_ID);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      width="xl"
      title={
        <div className="flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-emerald-600" />
          <span>Shipment Lines: {transfer.Reference_No}</span>
        </div>
      }
      description={`Status: ${transfer.Status.toUpperCase()} | Transfer ID: ${transfer.Transfer_ID}`}
    >
      <div className="space-y-6">
        <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-medium">From (Source Depot):</span>
            <span className="font-bold text-gray-900">
              {transfer.fromWarehouseName}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-medium">To (Destination):</span>
            <span className="font-bold text-gray-900">
              {transfer.toWarehouseName}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-medium">Dispatched Date:</span>
            <span className="font-semibold text-gray-800">
              {formatNepalDate(transfer.Dispatched_At)}
            </span>
          </div>
          {transfer.Completed_At && (
            <div className="flex items-center justify-between text-emerald-800">
              <span className="font-medium">Receipt Confirmed At:</span>
              <span className="font-semibold">
                {formatNepalDate(transfer.Completed_At)}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
            Dispatched Line Items
          </h4>

          {lines.map((line) => {
            const factor = line.factorToBase || 24;
            const caseUnit = line.caseUnit || "Case";
            const baseUnit = line.baseUnit || "Piece";

            return (
              <div
                key={line.Transfer_Line_ID}
                className="p-4 rounded-xl border border-gray-200 bg-white shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-sm text-gray-900">
                      {line.variantName}
                    </div>
                    <div className="text-[11px] text-gray-500 font-mono mt-0.5">
                      SKU: {line.skuCode} &bull; Batch: {line.batchCode || "N/A"}
                    </div>
                  </div>
                  <Badge variant="info">
                    1 {caseUnit} = {factor} {baseUnit}s
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-gray-50 p-2.5 rounded-lg text-xs">
                  <div>
                    <span className="text-[10px] text-gray-400 block">Dispatched</span>
                    <span className="font-bold text-gray-900">
                      {formatFMCGQuantity(line.Dispatched_Qty, factor, caseUnit, baseUnit)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-400 block">Received</span>
                    <span className="font-bold text-emerald-700">
                      {line.Received_Qty != null
                        ? formatFMCGQuantity(line.Received_Qty, factor, caseUnit, baseUnit)
                        : "Pending"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-400 block">Discrepancy</span>
                    <span
                      className={`font-bold ${
                        line.Exception_Qty != null && line.Exception_Qty > 0
                          ? "text-rose-600"
                          : "text-gray-400"
                      }`}
                    >
                      {line.Exception_Qty != null && line.Exception_Qty > 0
                        ? formatFMCGQuantity(line.Exception_Qty, factor, caseUnit, baseUnit)
                        : "None"}
                    </span>
                  </div>
                </div>

                {line.Exception_Reason && (
                  <div className="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-md">
                    <strong>Discrepancy Reason:</strong>{" "}
                    {line.Exception_Reason.replace(/_/g, " ")}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
