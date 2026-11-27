"use client";

import React from "react";
import { PackageCheck } from "lucide-react";
import { Transfer, TransferLine } from "@/types";
import { Sheet } from "@/components/ui/Sheet";
import { Badge } from "@/components/ui/badge";
import {
  MOCK_LOCATIONS,
  MOCK_VARIANTS,
  MOCK_VARIANT_UNITS,
  MOCK_BATCHES,
} from "@/lib/mockData";
import { formatFMCGQuantity, formatNepalDate } from "@/lib/utils";

interface TransferLinesSheetProps {
  isOpen: boolean;
  onClose: () => void;
  transfer: Transfer | null;
  transferLines: TransferLine[];
}

export function TransferLinesSheet({
  isOpen,
  onClose,
  transfer,
  transferLines,
}: TransferLinesSheetProps) {
  if (!transfer) return null;

  const getLocation = (id: string) =>
    MOCK_LOCATIONS.find((l) => l.Location_ID === id);

  const lines = transferLines.filter((tl) => tl.Transfer_ID === transfer.Transfer_ID);

  const getVariantPackaging = (variantId: string) => {
    const v = MOCK_VARIANTS.find((item) => item.Variant_ID === variantId);
    const u = MOCK_VARIANT_UNITS.find((unit) => unit.Variant_ID === variantId);
    return {
      variant: v,
      factor: u?.Factor_To_Base || 24,
      caseUnit: u?.Unit_Name || "Case",
      baseUnit: v?.Base_Unit || "Piece",
    };
  };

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
              {getLocation(transfer.From_Location_ID)?.Name}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-medium">To (Distributor WH):</span>
            <span className="font-bold text-gray-900">
              {getLocation(transfer.To_Location_ID)?.Name}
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
            const { variant, factor, caseUnit, baseUnit } = getVariantPackaging(
              line.Variant_ID
            );
            const batch = MOCK_BATCHES.find((b) => b.Batch_ID === line.Batch_ID);

            return (
              <div
                key={line.Transfer_Line_ID}
                className="p-4 rounded-xl border border-gray-200 bg-white shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-sm text-gray-900">
                      {variant?.Variant_Name}
                    </div>
                    <div className="text-[11px] text-gray-500 font-mono mt-0.5">
                      SKU: {variant?.SKU_Code} &bull; Batch: {batch?.Batch_Code || "N/A"}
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
