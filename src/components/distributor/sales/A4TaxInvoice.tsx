"use client";

import React from "react";
import { numberToWords } from "@/lib/numberToWords";
import type { PrintIssuer } from "@/lib/print-issuer";

export interface A4InvoiceLineItem {
  variantId?: string;
  variantName: string;
  skuCode?: string;
  batchCode?: string;
  caseFactor?: number;
  baseUnit?: string;
  cases: number;
  unitPriceNPR: number;
  lineTotalNPR?: number;
}

export interface A4InvoiceProps {
  invoiceNumber: string;
  invoiceDate: string;
  retailerName: string;
  retailerCode?: string;
  proprietorName?: string;
  panVat?: string;
  address?: string;
  landmark?: string;
  phone?: string;
  route?: string;
  salesmanName?: string;
  orderReference?: string;
  remarks?: string;
  items: A4InvoiceLineItem[];
  subtotalNPR?: number;
  vatRate?: number; // defaults to 0.13 (13%)
  showVatBreakdown?: boolean;
  issuer?: PrintIssuer;
}

export function A4TaxInvoice({
  invoiceNumber,
  invoiceDate,
  retailerName,
  retailerCode,
  proprietorName,
  panVat,
  address,
  landmark,
  phone,
  route,
  orderReference,
  remarks,
  items,
  vatRate = 0.13,
  issuer,
}: A4InvoiceProps) {
  const issuerName = issuer?.name || "Distributor";
  const issuerAddress = issuer?.address || issuer?.city || "";
  const issuerContact = [
    issuer?.phone ? `Tel: ${issuer.phone}` : null,
    issuer?.email ? `Email: ${issuer.email}` : null,
  ]
    .filter(Boolean)
    .join(" • ");
  const godownName = issuer?.godownName || "Main Godown";
  // Calculations
  const calculatedSubtotal = items.reduce((sum, item) => {
    const itemTotal = item.lineTotalNPR ?? item.cases * item.unitPriceNPR;
    return sum + (isNaN(itemTotal) ? 0 : itemTotal);
  }, 0);

  const vatAmount = Math.round(calculatedSubtotal * vatRate);
  const grandTotal = calculatedSubtotal + vatAmount;
  const amountWords = numberToWords(grandTotal);

  return (
    <div
      id="printable-a4-tax-invoice"
      className="bg-white text-slate-900 border border-slate-300 shadow-md print:shadow-none print:border-none print:p-0 w-[750px] min-w-[750px] max-w-[750px] print:w-full print:min-w-0 print:max-w-none mx-auto p-6 sm:p-8 text-xs font-sans select-text leading-tight rounded-xs"
      style={{ minHeight: "840px" }}
    >
      {/* 1. Header: Distributor Identity & Tax Invoice Title */}
      <div className="flex items-start justify-between border-b border-slate-300 pb-4">
        {/* Left: Distributor Corporate & Godown Details */}
        <div className="space-y-1 max-w-[420px]">
          <div className="text-lg font-bold text-slate-900 tracking-tight uppercase">
            {issuerName}
          </div>
          <p className="text-[11px] font-medium text-slate-700">
            Authorized FMCG Distribution &bull; {godownName} Facility
          </p>
          <div className="text-[11px] text-slate-600 leading-normal">
            {issuerAddress ? <div>{issuerAddress}</div> : null}
            {issuerContact ? <div>{issuerContact}</div> : null}
          </div>
          <div className="pt-1 text-[11px]">
            <span className="font-semibold text-slate-800">Distributor PAN / VAT:</span>{" "}
            <span className="font-mono font-bold tracking-wider text-slate-900">
              {issuer?.panVat || "—"}
            </span>
          </div>
        </div>

        {/* Right: Legal Tax Invoice Meta */}
        <div className="text-right">
          <div className="text-xl sm:text-2xl font-extrabold tracking-wide text-slate-900">
            TAX INVOICE
          </div>
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-medium mt-0.5">
            Rule 19, VAT Rules 2052
          </div>

          <div className="mt-3 inline-block border border-slate-300 bg-slate-50/60 p-2 text-left min-w-[200px]">
            <div className="grid grid-cols-[80px_1fr] gap-1 text-[11px]">
              <span className="text-slate-500 font-medium">Invoice No:</span>
              <span className="font-mono font-bold text-slate-900">
                {invoiceNumber || "INV-2026-DRAFT"}
              </span>

              <span className="text-slate-500 font-medium">Date:</span>
              <span className="font-mono text-slate-800">
                {invoiceDate || new Date().toISOString().split("T")[0]}
              </span>

              {orderReference && (
                <>
                  <span className="text-slate-500 font-medium">Order Ref:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {orderReference}
                  </span>
                </>
              )}

              <span className="text-slate-500 font-medium">Dispatch:</span>
              <span className="text-slate-700 font-mono">{godownName}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Billed To / Consignee Section */}
      <div className="border border-slate-300 mt-4 p-3 bg-slate-50/30">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Outlet Details */}
          <div className="space-y-1">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Billed To (Buyer / Retailer)
            </div>
            <div className="text-sm font-bold text-slate-900">
              {retailerName || "Select Retailer Outlet"}
            </div>
            {proprietorName && (
              <div className="text-[11px] text-slate-700">
                Proprietor: <span className="font-medium">{proprietorName}</span>
              </div>
            )}
            {address ? (
              <div className="text-[11px] text-slate-600">Address: {address}</div>
            ) : null}
            {phone && (
              <div className="text-[11px] text-slate-600 font-mono">
                Phone: {phone}
              </div>
            )}
          </div>

          {/* Tax & Dispatch Routing */}
          <div className="space-y-1 sm:border-l sm:border-slate-200 sm:pl-4">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Outlet Tax &amp; Route Details
            </div>
            <div className="grid grid-cols-[100px_1fr] gap-1 text-[11px]">
              <span className="text-slate-500">Retailer Code:</span>
              <span className="font-mono font-bold text-slate-900">
                {retailerCode || "N/A"}
              </span>

              <span className="text-slate-500">Buyer PAN/VAT:</span>
              <span className="font-mono font-semibold text-slate-800">
                {panVat && panVat.trim() ? panVat : "Unregistered"}
              </span>

              <span className="text-slate-500">Delivery Route:</span>
              <span className="text-slate-700 font-medium">
                {route || "Standard Beat"}
              </span>

              {landmark && (
                <>
                  <span className="text-slate-500">Landmark:</span>
                  <span className="text-slate-600">{landmark}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Line Items Table (Clean, standard ERP accounting document format) */}
      <div className="mt-4">
        <table className="w-full table-fixed border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
              <th className="border border-slate-300 py-2.5 px-2 text-center w-[6%] whitespace-nowrap">
                S.N.
              </th>
              <th className="border border-slate-300 py-2.5 px-3 text-left w-[41%]">
                Description of Goods
              </th>
              <th className="border border-slate-300 py-2.5 px-2 text-center w-[16%] whitespace-nowrap">
                Batch No.
              </th>
              <th className="border border-slate-300 py-2.5 px-2 text-center w-[9%] whitespace-nowrap">
                Qty
              </th>
              <th className="border border-slate-300 py-2.5 px-3 text-right w-[14%] whitespace-nowrap">
                Rate
              </th>
              <th className="border border-slate-300 py-2.5 px-3 text-right w-[14%] whitespace-nowrap">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="border border-slate-300 py-8 text-center text-slate-400 italic"
                >
                  No items added to invoice.
                </td>
              </tr>
            ) : (
              items.map((item, index) => {
                const rowTotal =
                  item.lineTotalNPR ?? item.cases * item.unitPriceNPR;
                return (
                  <tr
                    key={index}
                    className="border-b border-slate-300 hover:bg-slate-50/50"
                  >
                    <td className="border border-slate-300 py-2.5 px-2 text-center font-mono text-slate-600 whitespace-nowrap">
                      {index + 1}
                    </td>
                    <td className="border border-slate-300 py-2.5 px-3 text-left">
                      <span className="font-semibold text-slate-900 block leading-snug">
                        {item.variantName}
                      </span>
                    </td>
                    <td className="border border-slate-300 py-2.5 px-2 text-center font-mono text-slate-700 text-[11px] whitespace-nowrap">
                      {item.batchCode || "BAT-2026-M01"}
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

      {/* 4. Invoice Summary & Tax Calculation (Bottom Right) */}
      <div className="mt-4 flex flex-col sm:flex-row justify-between items-start gap-4">
        {/* Left: Amount in Words & Legal Notes */}
        <div className="w-full sm:max-w-[400px] space-y-3">
          <div className="border border-slate-300 p-2.5 bg-slate-50/60">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Amount in Words:
            </span>
            <div className="font-semibold text-slate-900 text-xs mt-0.5 leading-snug">
              {amountWords}
            </div>
          </div>

          {remarks && (
            <div className="border border-slate-300 p-2 bg-slate-50/50 text-[11px]">
              <span className="text-slate-500 font-semibold block text-[10px] uppercase tracking-wider">
                Remarks / Delivery Notes:
              </span>
              <span className="text-slate-800 italic mt-0.5 block">{remarks}</span>
            </div>
          )}

          <div className="text-[10px] text-slate-500 space-y-0.5 leading-normal">
            <p className="font-semibold text-slate-700">Declarations &amp; Terms:</p>
            <p>1. Goods received in sound condition and sealed packaging.</p>
            <p>
              2. {godownName} stock physically dispatched against this receipt.
            </p>
            <p>
              3. Subject to {issuer?.territory || "Nepal"} jurisdiction. E. &amp;
              O.E.
            </p>
          </div>
        </div>

        {/* Right: Calculations */}
        <div className="w-full sm:w-[280px]">
          <div className="border border-slate-300 divide-y divide-slate-200 text-xs">
            <div className="flex justify-between py-1.5 px-3">
              <span className="text-slate-600">Subtotal:</span>
              <span className="font-mono font-medium text-slate-900">
                NPR {calculatedSubtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1.5 px-3">
              <span className="text-slate-600">VAT (13%):</span>
              <span className="font-mono font-medium text-slate-900">
                NPR {vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-2 px-3 bg-slate-100 font-bold text-sm border-t border-slate-300">
              <span className="text-slate-900">Grand Total:</span>
              <span className="font-mono text-slate-900">
                NPR {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Signatures Footer */}
      <div className="mt-14 pt-4 border-t border-slate-300 grid grid-cols-2 gap-8 text-[11px] text-slate-700">
        <div className="space-y-1">
          <div className="border-t border-slate-300 pt-2 w-48 text-center font-medium">
            Customer / Store Stamp &amp; Sign
          </div>
          <div className="text-[10px] text-slate-400 text-center w-48">
            Received in Good Condition
          </div>
        </div>

        <div className="space-y-1 flex flex-col items-end">
          <div className="border-t border-slate-300 pt-2 w-52 text-center font-medium">
            For {issuerName}
          </div>
          <div className="text-[10px] text-slate-400 text-center w-52">
            Authorized Signatory &bull; {godownName}
          </div>
        </div>
      </div>
    </div>
  );
}
