"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Transfer } from "@/types";
import { MOCK_LOCATIONS } from "@/lib/mockData";
import { formatNepalDate } from "@/lib/utils";

interface ReceiptConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  transfer: Transfer | null;
  onConfirm: (data: {
    isException: boolean;
    reason?: string;
    exceptionQtyCases?: number;
  }) => void;
}

export function ReceiptConfirmModal({
  isOpen,
  onClose,
  transfer,
  onConfirm,
}: ReceiptConfirmModalProps) {
  const [receiptType, setReceiptType] = useState<"full" | "exception">("full");
  const [exceptionReason, setExceptionReason] = useState<string>("short_received");
  const [exceptionQtyCases, setExceptionQtyCases] = useState<number>(1);

  if (!transfer) return null;

  const getLocation = (id: string) =>
    MOCK_LOCATIONS.find((l) => l.Location_ID === id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      isException: receiptType === "exception",
      reason: exceptionReason,
      exceptionQtyCases,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Distributor Receipt Confirmation"
      description={`Confirm physical arrival for Challan ${transfer.Reference_No}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 bg-gray-50 rounded-xl text-xs space-y-1">
          <div className="font-bold text-gray-900">
            Destination: {getLocation(transfer.To_Location_ID)?.Name}
          </div>
          <div className="text-gray-500">
            Dispatched Date: {formatNepalDate(transfer.Dispatched_At)}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-gray-700">
            Receipt Verification Status:
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setReceiptType("full")}
              className={`p-3 rounded-lg border text-left text-xs transition-all ${
                receiptType === "full"
                  ? "border-emerald-600 bg-emerald-50/60 font-semibold text-emerald-950 ring-1 ring-emerald-600"
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Full Receipt
              </div>
              <div className="text-[11px] text-gray-500">
                All dispatched cases received in sound condition.
              </div>
            </button>

            <button
              type="button"
              onClick={() => setReceiptType("exception")}
              className={`p-3 rounded-lg border text-left text-xs transition-all ${
                receiptType === "exception"
                  ? "border-rose-600 bg-rose-50/60 font-semibold text-rose-950 ring-1 ring-rose-600"
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1 font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                With Exception
              </div>
              <div className="text-[11px] text-gray-500">
                Damages, shortage, or wrong items recorded.
              </div>
            </button>
          </div>
        </div>

        {receiptType === "exception" && (
          <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-200 space-y-3 animate-in fade-in">
            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">
                Exception Reason Code *
              </label>
              <select
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-rose-200 rounded-lg text-gray-900 focus:outline-none focus:border-rose-600"
              >
                <option value="short_received">Short Received in Transit</option>
                <option value="damaged_in_transit">Damaged in Transit (Transit Loss)</option>
                <option value="wrong_item">Wrong Item Delivered</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-900 mb-1">
                Discrepancy Quantity (Cases) *
              </label>
              <input
                type="number"
                min={1}
                value={exceptionQtyCases}
                onChange={(e) =>
                  setExceptionQtyCases(parseInt(e.target.value) || 1)
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-rose-200 rounded-lg text-gray-900 font-bold"
              />
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
          >
            Submit Receipt Confirmation
          </button>
        </div>
      </form>
    </Modal>
  );
}
