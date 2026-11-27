"use client";

import React, { useState } from "react";
import { X, CheckCircle2, AlertTriangle, Truck, Boxes, PackageCheck } from "lucide-react";
import { DistributorReceipt, DistributorReceiptLine } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ReceiveGoodsModalProps {
  isOpen: boolean;
  onClose: () => void;
  receipt: DistributorReceipt | null;
  onConfirmReceipt: (
    receiptId: string,
    updatedItems: DistributorReceiptLine[],
    remarks: string
  ) => void;
}

export function ReceiveGoodsModal({
  isOpen,
  onClose,
  receipt,
  onConfirmReceipt,
}: ReceiveGoodsModalProps) {
  if (!isOpen || !receipt) return null;

  // Form states initialized with receipt items
  const [items, setItems] = useState<DistributorReceiptLine[]>(() =>
    receipt.Items.map((item) => ({
      ...item,
      Received_Cases: item.Received_Cases ?? item.Dispatched_Cases,
      Exception_Cases: item.Exception_Cases ?? 0,
      Exception_Reason: item.Exception_Reason ?? null,
    }))
  );
  const [remarks, setRemarks] = useState<string>("Consignment verified and unloaded at Teku Godown.");
  const [error, setError] = useState<string>("");

  const handleReceivedChange = (variantId: string, value: string) => {
    const val = parseInt(value) || 0;
    setItems((prev) =>
      prev.map((item) => {
        if (item.Variant_ID === variantId) {
          const received = Math.max(0, val);
          const discrepancy = Math.max(0, item.Dispatched_Cases - received);
          return {
            ...item,
            Received_Cases: received,
            Exception_Cases: discrepancy,
            Exception_Reason: discrepancy > 0 ? (item.Exception_Reason || "damaged_in_transit") : null,
          };
        }
        return item;
      })
    );
  };

  const handleExceptionReasonChange = (
    variantId: string,
    reason: "damaged_in_transit" | "short_delivery" | "packaging_leakage" | null
  ) => {
    setItems((prev) =>
      prev.map((item) =>
        item.Variant_ID === variantId ? { ...item, Exception_Reason: reason } : item
      )
    );
  };

  const handleAcceptAll = () => {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        Received_Cases: item.Dispatched_Cases,
        Exception_Cases: 0,
        Exception_Reason: null,
      }))
    );
  };

  const totalDispatched = items.reduce((sum, i) => sum + i.Dispatched_Cases, 0);
  const totalReceived = items.reduce((sum, i) => sum + (i.Received_Cases ?? 0), 0);
  const totalExceptions = items.reduce((sum, i) => sum + (i.Exception_Cases ?? 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalReceived <= 0 && totalExceptions <= 0) {
      setError("Please acknowledge received quantities.");
      return;
    }
    onConfirmReceipt(receipt.Receipt_ID, items, remarks);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/75">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-slate-900 text-white rounded-lg">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Acknowledge Goods Receipt Note (GRN)
              </h2>
              <p className="text-xs text-slate-500">
                Consignment Reference: <span className="font-mono font-medium text-slate-700">{receipt.Reference_No}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Dispatch Summary Banner */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Truck className="w-4 h-4 text-slate-500" />
              <span>
                Vehicle: <strong className="font-semibold text-slate-900">{receipt.Vehicle_No}</strong>
              </span>
              <span className="text-slate-300">&bull;</span>
              <span>
                Driver: <strong className="font-semibold text-slate-900">{receipt.Driver_Name}</strong> ({receipt.Driver_Phone})
              </span>
            </div>
            <div className="text-slate-500">
              Source: <strong className="text-slate-700">{receipt.From_Location_Name}</strong>
            </div>
          </div>

          {/* Quick Action Bar */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Consignment Items ({items.length} SKUs)
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAcceptAll}
              className="text-xs h-7 border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              Accept All Dispatched Quantities
            </Button>
          </div>

          {/* Items Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-3.5">Product SKU</th>
                  <th className="py-2.5 px-3">Batch Code</th>
                  <th className="py-2.5 px-3 text-center">Dispatched</th>
                  <th className="py-2.5 px-3 text-center">Received (Cases)</th>
                  <th className="py-2.5 px-3 text-center">Damage / Shortage</th>
                  <th className="py-2.5 px-3">Exception Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.Variant_ID} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3.5">
                      <div className="font-medium text-slate-900">{item.Variant_Name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{item.SKU_Code}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-700 font-medium">
                      {item.Batch_Code}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-900">
                      {item.Dispatched_Cases}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="number"
                        min="0"
                        max={item.Dispatched_Cases}
                        value={item.Received_Cases ?? ""}
                        onChange={(e) => handleReceivedChange(item.Variant_ID, e.target.value)}
                        className="w-16 h-7 text-center font-bold bg-white border border-slate-300 rounded focus:ring-1 focus:ring-slate-900 text-xs text-slate-900"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-center font-semibold text-rose-600">
                      {item.Exception_Cases ?? 0}
                    </td>
                    <td className="py-2.5 px-3">
                      {(item.Exception_Cases ?? 0) > 0 ? (
                        <select
                          value={item.Exception_Reason || "damaged_in_transit"}
                          onChange={(e) =>
                            handleExceptionReasonChange(
                              item.Variant_ID,
                              e.target.value as any
                            )
                          }
                          className="h-7 text-[11px] bg-white border border-rose-300 text-rose-700 rounded px-1.5 focus:ring-1 focus:ring-rose-500"
                        >
                          <option value="damaged_in_transit">Damaged in Transit</option>
                          <option value="short_delivery">Short Delivery</option>
                          <option value="packaging_leakage">Packaging Leakage</option>
                        </select>
                      ) : (
                        <span className="text-[11px] text-slate-400">&mdash;</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Total Reconciliation Banner */}
          <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-600">Reconciliation Summary:</span>
            <div className="flex items-center gap-4">
              <span>
                Dispatched: <strong>{totalDispatched} Cases</strong>
              </span>
              <span>
                Received: <strong className="text-emerald-700">{totalReceived} Cases</strong>
              </span>
              {totalExceptions > 0 && (
                <span className="text-rose-700">
                  Exceptions: <strong>{totalExceptions} Cases</strong>
                </span>
              )}
            </div>
          </div>

          {/* Remarks */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Inspection Notes / Godown Remarks
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g., Unloaded safely at Teku Godown. Outer cartons verified."
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-slate-900 bg-white"
            />
          </div>

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="border-slate-200"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              className="bg-slate-900 hover:bg-slate-800 text-white"
            >
              Confirm &amp; Record GRN
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
