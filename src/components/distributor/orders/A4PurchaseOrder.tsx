"use client";

import React from "react";
import { numberToWords } from "@/lib/numberToWords";
import type { PrintIssuer } from "@/lib/print-issuer";

export interface A4PurchaseOrderLineItem {
  variantId?: string;
  variantName: string;
  skuCode?: string;
  cases: number;
  unitPriceNPR: number;
  lineTotalNPR?: number;
}

export interface A4PurchaseOrderProps {
  poNumber: string;
  issueDate: string;
  requiredDeliveryDate: string;
  supplierName?: string;
  supplierAddress?: string;
  supplierPan?: string;
  destinationWarehouse?: string;
  statusLabel?: string;
  remarks?: string;
  items: A4PurchaseOrderLineItem[];
  vatRate?: number;
  issuer?: PrintIssuer;
}

export function A4PurchaseOrder({
  poNumber,
  issueDate,
  requiredDeliveryDate,
  supplierName = "Himalayan FMCG Central Hub",
  supplierAddress = "Birgunj Central Warehouse, Dryport Corridor, Birgunj, Nepal",
  supplierPan = "601928374",
  destinationWarehouse = "Teku Main Godown (WH-DWH-01)",
  statusLabel = "Draft",
  remarks,
  items,
  vatRate = 0.13,
  issuer,
}: A4PurchaseOrderProps) {
  const issuerName = issuer?.name || "Distributor";
  const issuerAddress = issuer?.address || issuer?.city || "";
  const issuerContact = [
    issuer?.phone ? `Tel: ${issuer.phone}` : null,
    issuer?.email ? `Email: ${issuer.email}` : null,
  ]
    .filter(Boolean)
    .join(" • ");
  const calculatedSubtotal = items.reduce((sum, item) => {
    const rowTotal = item.lineTotalNPR ?? item.cases * item.unitPriceNPR;
    return sum + (isNaN(rowTotal) ? 0 : rowTotal);
  }, 0);

  const vatAmount = Math.round(calculatedSubtotal * vatRate);
  const grandTotal = calculatedSubtotal + vatAmount;
  const amountWords = numberToWords(grandTotal);

  return (
    <div
      id="printable-a4-purchase-order"
      className="bg-white text-slate-900 border border-slate-300 shadow-md print:shadow-none print:border-none print:p-0 w-[750px] min-w-[750px] max-w-[750px] print:w-full print:min-w-0 print:max-w-none mx-auto p-6 sm:p-8 text-xs font-sans select-text leading-tight rounded-xs"
      style={{ minHeight: "840px" }}
    >
      {/* 1. Header: Distributor Identity & PURCHASE ORDER Title */}
      <div className="flex items-start justify-between border-b border-slate-300 pb-4">
        {/* Left: Distributor Corporate Details */}
        <div className="space-y-1 max-w-[400px]">
          <div className="text-lg font-bold text-slate-900 tracking-tight uppercase">
            {issuerName}
          </div>
          <p className="text-[11px] font-medium text-slate-700">
            Authorized FMCG Distributor
            {issuer?.territory ? ` • ${issuer.territory}` : ""}
          </p>
          <div className="text-[11px] text-slate-600 leading-normal">
            {issuerAddress ? <div>{issuerAddress}</div> : null}
            {issuerContact ? <div>{issuerContact}</div> : null}
          </div>
          <div className="pt-0.5 text-[11px]">
            <span className="text-slate-500">Distributor PAN / VAT: </span>
            <span className="font-mono font-bold text-slate-900">
              {issuer?.panVat || "—"}
            </span>
          </div>
        </div>

        {/* Right: PURCHASE ORDER Header & Document Metadata */}
        <div className="text-right space-y-2">
          <div>
            <div className="text-2xl font-black tracking-tight text-slate-900 uppercase">
              PURCHASE ORDER
            </div>
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
              Primary Stock Replenishment
            </div>
          </div>

          <div className="text-right text-[11px] space-y-0.5">
            <div className="flex justify-end gap-3">
              <span className="text-slate-500">PO Number:</span>
              <span className="font-mono font-bold text-slate-900">
                {poNumber}
              </span>
            </div>
            <div className="flex justify-end gap-3">
              <span className="text-slate-500">Issue Date:</span>
              <span className="font-mono font-medium text-slate-800">
                {issueDate}
              </span>
            </div>
            <div className="flex justify-end gap-3">
              <span className="text-slate-500">Required Date:</span>
              <span className="font-mono font-semibold text-slate-900">
                {requiredDeliveryDate || "TBD"}
              </span>
            </div>
            <div className="flex justify-end gap-3">
              <span className="text-slate-500">Status:</span>
              <span className="font-semibold text-slate-800">{statusLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Party & Delivery Terms */}
      <div className="mt-5">
        <div className="grid grid-cols-2 gap-8">
          {/* Left: To (Supplier) */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              To (Supplier / Principal)
            </div>
            <div className="text-sm font-bold text-slate-900">
              {supplierName}
            </div>
            <div className="text-[11px] text-slate-700 leading-normal">
              <div>{supplierAddress}</div>
              <div className="mt-1">
                <span className="text-slate-500">Company PAN/VAT: </span>
                <span className="font-mono font-semibold text-slate-900">
                  {supplierPan}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Ship To & Commercial Terms */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Ship To &amp; Delivery Terms
            </div>
            <div className="grid grid-cols-[105px_1fr] gap-1 text-[11px]">
              <span className="text-slate-500">Ship-To Godown:</span>
              <span className="font-semibold text-slate-900">
                {destinationWarehouse}
              </span>

              <span className="text-slate-500">Payment Terms:</span>
              <span className="text-slate-800 font-medium">
                Net 15 Days (Credit)
              </span>

              <span className="text-slate-500">Freight Terms:</span>
              <span className="text-slate-800 font-medium">
                F.O.R. Destination
              </span>

              <span className="text-slate-500">Currency:</span>
              <span className="font-mono font-semibold text-slate-800">NPR</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Line Items Table (table-fixed, generous padding, no wrapping) */}
      <div className="mt-4">
        <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
              <th className="border border-slate-300 py-2.5 px-2 text-center w-[7%] whitespace-nowrap">
                S.N.
              </th>
              <th className="border border-slate-300 py-2.5 px-3 text-left w-[45%]">
                Description of Goods
              </th>
              <th className="border border-slate-300 py-2.5 px-2 text-center w-[14%] whitespace-nowrap">
                Qty (Cases)
              </th>
              <th className="border border-slate-300 py-2.5 px-3 text-right w-[17%] whitespace-nowrap">
                Rate (NPR)
              </th>
              <th className="border border-slate-300 py-2.5 px-3 text-right w-[17%] whitespace-nowrap">
                Amount (NPR)
              </th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="border border-slate-300 py-8 text-center text-slate-400 italic"
                >
                  No products added to this purchase order yet.
                </td>
              </tr>
            ) : (
              items.map((item, index) => {
                const rowTotal =
                  item.lineTotalNPR ?? item.cases * item.unitPriceNPR;
                return (
                  <tr
                    key={`${item.variantId || item.variantName}-${index}`}
                    className="border-b border-slate-300 hover:bg-slate-50/50"
                  >
                    <td className="border border-slate-300 py-2.5 px-2 text-center font-mono text-slate-600 whitespace-nowrap">
                      {index + 1}
                    </td>
                    <td className="border border-slate-300 py-2.5 px-3 text-left">
                      <span className="font-semibold text-slate-900 block leading-snug truncate">
                        {item.variantName}
                      </span>
                    </td>
                    <td className="border border-slate-300 py-2.5 px-2 text-center font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {item.cases}
                    </td>
                    <td className="border border-slate-300 py-2.5 px-3 text-right font-mono text-slate-800 whitespace-nowrap">
                      {item.unitPriceNPR.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="border border-slate-300 py-2.5 px-3 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {rowTotal.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 4. Totals & Legal Notes */}
      <div className="mt-5 flex flex-col sm:flex-row justify-between items-start gap-6">
        {/* Left: Amount in Words, Remarks, Terms */}
        <div className="w-full sm:max-w-[400px] space-y-3 text-left">
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Amount in Words:
            </span>
            <div className="font-semibold text-slate-900 text-xs mt-0.5 leading-snug">
              {amountWords}
            </div>
          </div>

          {remarks && remarks.trim() && (
            <div className="text-[11px]">
              <span className="text-slate-500 font-semibold block text-[10px] uppercase tracking-wider">
                Remarks / Instructions:
              </span>
              <span className="text-slate-800 italic mt-0.5 block">
                {remarks}
              </span>
            </div>
          )}

          <div className="text-[10px] text-slate-500 space-y-0.5 leading-normal">
            <p className="font-semibold text-slate-700">
              Purchase Order Terms &amp; Conditions:
            </p>
            <p>
              1. Please quote this PO Number on all tax invoices and dispatch
              challans.
            </p>
            <p>
              2. Supplied batches must carry at least 75% remaining shelf life
              upon delivery.
            </p>
            <p>
              3. Goods are subject to physical GRN inspection at receiving
              godown.
            </p>
          </div>
        </div>

        {/* Right: Calculations */}
        <div className="w-full sm:w-[260px]">
          <div className="text-xs space-y-1.5">
            <div className="flex justify-between py-0.5">
              <span className="text-slate-600">Subtotal:</span>
              <span className="font-mono font-medium text-slate-900">
                NPR{" "}
                {calculatedSubtotal.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-slate-600">VAT (13%):</span>
              <span className="font-mono font-medium text-slate-900">
                NPR{" "}
                {vatAmount.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
            <div className="flex justify-between pt-2 pb-1 font-bold text-sm border-t border-slate-300">
              <span className="text-slate-900">Grand Total:</span>
              <span className="font-mono text-slate-900">
                NPR{" "}
                {grandTotal.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Signature Blocks */}
      <div className="mt-14 pt-4 border-t border-slate-300 grid grid-cols-2 gap-8 text-[11px] text-slate-700">
        <div className="space-y-1">
          <div className="border-t border-slate-300 pt-2 w-48 text-center font-medium">
            Prepared By: Billing Clerk
          </div>
          <div className="text-[10px] text-slate-400 text-center w-48">
            {issuerName}
          </div>
        </div>

        <div className="space-y-1 flex flex-col items-end">
          <div className="border-t border-slate-300 pt-2 w-52 text-center font-medium">
            Authorized By: Distributor Manager
          </div>
          <div className="text-[10px] text-slate-400 text-center w-52">
            Official Stamp &amp; Signature
          </div>
        </div>
      </div>
    </div>
  );
}
