"use client";

import React from "react";
import { DistributorReceipt } from "@/types";

export interface A4GoodsReceiptNoteProps {
  receipt: DistributorReceipt;
  grnNumber?: string;
  poRef?: string;
  deliveredTo?: string;
  receivedBy?: string;
}

const EXCEPTION_REASON_LABELS: Record<string, string> = {
  damaged_in_transit: "Damaged in Transit",
  short_delivery: "Short Delivery",
  short_delivered: "Short Delivered",
  wrong_item: "Wrong Item",
  packaging_leakage: "Packaging Leakage",
};

function formatGrnNumber(receipt: DistributorReceipt): string {
  const numericMatch = receipt.Receipt_ID.match(/\d+/);
  const seq = numericMatch ? numericMatch[0].padStart(3, "0") : "001";
  return `GRN-2026-${seq}`;
}

export function A4GoodsReceiptNote({
  receipt,
  grnNumber,
  poRef,
  deliveredTo = "Teku Main Godown",
  receivedBy = "Ramesh Maharjan - Godown Keeper",
}: A4GoodsReceiptNoteProps) {
  const resolvedGrnNumber = grnNumber || formatGrnNumber(receipt);
  const grnDate = receipt.Received_Date || receipt.Dispatched_Date;

  const totalExpectedCases = receipt.Items.reduce(
    (sum, item) => sum + item.Dispatched_Cases,
    0
  );
  const totalReceivedCases = receipt.Items.reduce(
    (sum, item) => sum + (item.Received_Cases ?? item.Dispatched_Cases),
    0
  );
  const totalDamagedShortCases = receipt.Items.reduce(
    (sum, item) =>
      sum +
      (item.Exception_Cases ??
        Math.max(0, item.Dispatched_Cases - (item.Received_Cases ?? item.Dispatched_Cases))),
    0
  );

  return (
    <div
      id="printable-a4-grn"
      className="bg-white text-slate-900 border border-slate-300 shadow-md print:shadow-none print:border-none print:p-0 w-[800px] min-w-[800px] max-w-[800px] print:w-full print:min-w-0 print:max-w-none mx-auto p-8 text-xs font-sans select-text leading-tight rounded-xs"
      style={{ minHeight: "840px" }}
    >
      {/* 1. Header: Distributor Identity & GOODS RECEIPT NOTE Title */}
      <div className="flex items-start justify-between border-b border-slate-300 pb-4">
        {/* Left: Distributor Corporate Details */}
        <div className="space-y-1 max-w-[390px]">
          <div className="text-lg font-bold text-slate-900 tracking-tight uppercase">
            Kathmandu Suppliers Pvt. Ltd.
          </div>
          <p className="text-[11px] font-medium text-slate-700">
            Authorized FMCG Distributor &bull; Kathmandu Valley Territory
          </p>
          <div className="text-[11px] text-slate-600 leading-normal">
            <div>Teku Marg, Ward No. 12, Kathmandu, Nepal</div>
            <div>Tel: +977-1-4261890 &bull; Email: warehouse@ktmsuppliers.com.np</div>
          </div>
          <div className="pt-0.5 text-[11px]">
            <span className="text-slate-500">PAN / VAT No.: </span>
            <span className="font-mono font-bold text-slate-900">302194821</span>
          </div>
        </div>

        {/* Right: GOODS RECEIPT NOTE Title & Document Metadata */}
        <div className="text-right space-y-2.5">
          <div>
            <div className="text-2xl font-black tracking-tight text-slate-900 uppercase">
              GOODS RECEIPT NOTE
            </div>
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
              Physical Inbound Verification
            </div>
          </div>

          <div className="text-right text-[11px] space-y-0.5">
            <div className="flex justify-end gap-3">
              <span className="text-slate-500">GRN Number:</span>
              <span className="font-mono font-bold text-slate-900">
                {resolvedGrnNumber}
              </span>
            </div>
            <div className="flex justify-end gap-3">
              <span className="text-slate-500">Date:</span>
              <span className="font-mono font-medium text-slate-800">
                {grnDate}
              </span>
            </div>
            <div className="flex justify-end gap-3">
              <span className="text-slate-500">Transfer Ref:</span>
              <span className="font-mono font-semibold text-slate-900">
                {receipt.Reference_No}
              </span>
            </div>
            {poRef && (
              <div className="flex justify-end gap-3">
                <span className="text-slate-500">PO Ref:</span>
                <span className="font-mono font-medium text-slate-800">
                  {poRef}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Delivery & Supplier Information (Side-by-side, no heavy borders) */}
      <div className="mt-5 grid grid-cols-2 gap-8">
        {/* Left Side: Supplier */}
        <div className="space-y-1">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Supplier Details
          </div>
          <div className="text-sm font-bold text-slate-900">
            Himalayan FMCG Central Hub
          </div>
          <div className="text-[11px] text-slate-700 leading-normal space-y-0.5">
            <div>
              <span className="text-slate-500">Origin Warehouse: </span>
              <span className="font-medium text-slate-900">
                {receipt.From_Location_Name}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Address: </span>
              <span>{receipt.From_City}, Nepal</span>
            </div>
            <div>
              <span className="text-slate-500">Dispatched Date: </span>
              <span className="font-mono">{receipt.Dispatched_Date}</span>
            </div>
          </div>
        </div>

        {/* Right Side: Delivery */}
        <div className="space-y-1">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Delivery Details
          </div>
          <div className="grid grid-cols-[100px_1fr] gap-y-1 gap-x-2 text-[11px] leading-normal">
            <span className="text-slate-500">Delivered To:</span>
            <span className="font-semibold text-slate-900">{deliveredTo}</span>

            <span className="text-slate-500">Vehicle &amp; Driver:</span>
            <span className="font-medium text-slate-800">
              {receipt.Vehicle_No} - {receipt.Driver_Name}
            </span>

            <span className="text-slate-500">Received By:</span>
            <span className="font-medium text-slate-800">{receivedBy}</span>
          </div>
        </div>
      </div>

      {/* 3. Items Table (Strict Borders, table-fixed, single-line Description & Batch) */}
      <div className="mt-6">
        <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300 text-[11px]">
              <th className="border border-slate-300 py-2.5 px-1.5 text-center w-[5%]">
                S.N.
              </th>
              <th className="border border-slate-300 py-2.5 px-2.5 text-left w-[33%]">
                Description of Goods
              </th>
              <th className="border border-slate-300 py-2.5 px-2 text-left w-[14%]">
                Batch No.
              </th>
              <th className="border border-slate-300 py-2.5 px-1.5 text-center w-[11%] leading-tight">
                Expected Qty
              </th>
              <th className="border border-slate-300 py-2.5 px-1.5 text-center w-[11%] leading-tight">
                Received Qty
              </th>
              <th className="border border-slate-300 py-2.5 px-1.5 text-center w-[12%] leading-tight">
                Damaged / Short Qty
              </th>
              <th className="border border-slate-300 py-2.5 px-2 text-left w-[14%]">
                Reason
              </th>
            </tr>
          </thead>
          <tbody>
            {receipt.Items.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="border border-slate-300 py-8 text-center text-slate-400 italic"
                >
                  No line items recorded for this consignment.
                </td>
              </tr>
            ) : (
              receipt.Items.map((item, index) => {
                const receivedQty = item.Received_Cases ?? item.Dispatched_Cases;
                const damagedQty =
                  item.Exception_Cases ??
                  Math.max(0, item.Dispatched_Cases - receivedQty);
                const reasonText =
                  damagedQty > 0 && item.Exception_Reason
                    ? EXCEPTION_REASON_LABELS[item.Exception_Reason] ||
                      item.Exception_Reason
                    : damagedQty > 0
                    ? "Variance Noted"
                    : "Good condition";

                return (
                  <tr
                    key={`${item.Variant_ID}-${item.Batch_Code}-${index}`}
                    className="border-b border-slate-300 text-[11px]"
                  >
                    <td className="border border-slate-300 py-2.5 px-1.5 text-center font-mono text-slate-600 whitespace-nowrap">
                      {index + 1}
                    </td>
                    <td className="border border-slate-300 py-2.5 px-2.5 text-left">
                      <span
                        className="font-semibold text-slate-900 block whitespace-nowrap"
                        title={item.Variant_Name}
                      >
                        {item.Variant_Name}
                      </span>
                    </td>
                    <td className="border border-slate-300 py-2.5 px-2 text-left font-mono text-slate-800 whitespace-nowrap">
                      {item.Batch_Code}
                    </td>
                    <td className="border border-slate-300 py-2.5 px-1.5 text-center font-medium text-slate-800 tabular-nums whitespace-nowrap">
                      {item.Dispatched_Cases} Cases
                    </td>
                    <td className="border border-slate-300 py-2.5 px-1.5 text-center font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {receivedQty} Cases
                    </td>
                    <td
                      className={`border border-slate-300 py-2.5 px-1.5 text-center font-semibold tabular-nums whitespace-nowrap ${
                        damagedQty > 0 ? "text-rose-700" : "text-slate-600"
                      }`}
                    >
                      {damagedQty} Cases
                    </td>
                    <td className="border border-slate-300 py-2.5 px-2 text-left text-slate-700 truncate">
                      {reasonText}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 4. Totals Section (Bottom Right, clean underlined rows) */}
      <div className="mt-5 flex justify-end">
        <div className="w-[300px] text-xs">
          <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200">
            <span className="font-semibold text-slate-700">
              Total Expected Cases:
            </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {totalExpectedCases}
            </span>
          </div>
          <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200">
            <span className="font-semibold text-slate-700">
              Total Received Cases:
            </span>
            <span className="font-mono font-bold text-slate-900 tabular-nums">
              {totalReceivedCases}
            </span>
          </div>
          <div className="flex justify-between gap-4 py-1.5 border-b border-slate-300">
            <span className="font-semibold text-slate-700">
              Total Damaged/Short Cases:
            </span>
            <span
              className={`font-mono font-bold tabular-nums ${
                totalDamagedShortCases > 0 ? "text-rose-700" : "text-slate-900"
              }`}
            >
              {totalDamagedShortCases}
            </span>
          </div>
        </div>
      </div>

      {/* 5. Footer / Signatures */}
      <div className="mt-16 pt-6 border-t border-slate-300">
        <div className="grid grid-cols-2 gap-8 text-[11px] text-slate-700">
          <div className="space-y-1">
            <div className="border-t border-slate-400 pt-2 w-56 text-center font-medium">
              Received By (Godown Keeper Signature)
            </div>
            <div className="text-[10px] text-slate-400 text-center w-56">
              {receivedBy}
            </div>
          </div>

          <div className="space-y-1 flex flex-col items-end">
            <div className="border-t border-slate-400 pt-2 w-64 text-center font-medium">
              Checked &amp; Verified By (Distributor Manager Signature)
            </div>
            <div className="text-[10px] text-slate-400 text-center w-64">
              Kathmandu Suppliers Pvt. Ltd.
            </div>
          </div>
        </div>

        <div className="mt-6 text-[10px] text-slate-500">
          <span className="font-semibold text-slate-700">Note: </span>
          Goods received in good condition unless otherwise noted.
        </div>
      </div>
    </div>
  );
}
