"use client";

import React, { useState } from "react";
import { XCircle, AlertTriangle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { OrderWithDetails } from "./OrderDetailsSheet";

interface RejectOrderModalProps {
  isOpen: boolean;
  order: OrderWithDetails | null;
  onClose: () => void;
  onConfirmReject: (orderId: string, reason: string) => void;
}

export function RejectOrderModal({
  isOpen,
  order,
  onClose,
  onConfirmReject,
}: RejectOrderModalProps) {
  const [reasonPreset, setReasonPreset] = useState("Credit Limit Exceeded");
  const [customNotes, setCustomNotes] = useState("");

  if (!order) return null;

  const presets = [
    "Credit Limit Exceeded (Outstanding overdue > 30 days)",
    "Distributor Stock Cover Exceeds 45 Days (Overstocking Policy)",
    "Temporary Stockout at Regional Fulfillment Depot",
    "Duplicate or Incorrect SKU Submission",
    "Other Commercial Discrepancy",
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = customNotes.trim()
      ? `${reasonPreset}: ${customNotes.trim()}`
      : reasonPreset;
    onConfirmReject(order.Distributor_Order_ID, finalReason);
    setCustomNotes("");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 text-rose-700">
          <XCircle className="w-5 h-5 text-rose-600" />
          <span className="font-semibold text-slate-900">
            Reject Order {order.Distributor_Order_ID.toUpperCase()}
          </span>
        </div>
      }
      description={`Customer: ${order.distributor?.Name || order.Distributor_ID}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl text-rose-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>
            Rejecting this order will release reserved inventory. The distributor will see the status updated to Rejected with this explanation.
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Rejection Reason Category <span className="text-red-500">*</span>
          </label>
          <select
            value={reasonPreset}
            onChange={(e) => setReasonPreset(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium text-xs text-slate-800"
          >
            {presets.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Additional Explanatory Notes (Optional)
          </label>
          <textarea
            rows={3}
            placeholder="Specify reason details or financial conditions for reconsideration..."
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-400 text-xs text-slate-800"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 bg-rose-600 text-white rounded-lg hover:bg-rose-700 font-medium shadow-2xs transition-colors"
          >
            Confirm Rejection
          </button>
        </div>
      </form>
    </Modal>
  );
}
