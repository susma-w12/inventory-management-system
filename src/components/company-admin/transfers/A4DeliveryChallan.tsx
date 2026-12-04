"use client";

import React from "react";
export interface A4ChallanLineItem {
  variantId: string;
  skuCode: string;
  description: string;
  batchCode: string;
  cases: number;
  uom: string;
}

export interface A4DeliveryChallanProps {
  challanNumber: string;
  dispatchDate: string;
  companyName?: string;
  companyPanVat?: string;
  companyAddress?: string;
  sourceWarehouseName: string;
  sourceWarehouseCode: string;
  sourceWarehouseAddress: string;
  consigneeName: string;
  consigneeWarehouseName: string;
  consigneeAddress: string;
  consigneeContact?: string;
  vehicleNumber: string;
  driverNameAndPhone: string;
  items: A4ChallanLineItem[];
}

export function A4DeliveryChallan({
  challanNumber,
  dispatchDate,
  companyName = "Himalayan FMCG",
  companyPanVat = "—",
  companyAddress = "Kathmandu, Nepal",
  sourceWarehouseName,
  sourceWarehouseCode,
  sourceWarehouseAddress,
  consigneeName,
  consigneeWarehouseName,
  consigneeAddress,
  consigneeContact,
  vehicleNumber,
  driverNameAndPhone,
  items,
}: A4DeliveryChallanProps) {
  const totalCases = items.reduce(
    (sum, item) => sum + (Number(item.cases) || 0),
    0
  );

  return (
    <div
      id="printable-a4-delivery-challan"
      className="bg-white text-slate-900 border border-slate-300 shadow-md print:shadow-none print:border-none print:p-0 w-[750px] min-w-[750px] max-w-[750px] print:w-full print:min-w-0 print:max-w-none mx-auto p-10 sm:p-12 text-xs font-sans select-text leading-relaxed rounded-xs flex flex-col justify-between"
      style={{ minHeight: "980px" }}
    >
      <div>
        {/* 1. Header: Company Identity & DELIVERY CHALLAN Title */}
        <div className="flex items-start justify-between border-b-2 border-slate-800 pb-5 mb-8">
          <div className="space-y-1 max-w-[420px]">
            <div className="text-lg font-extrabold text-slate-900 tracking-tight uppercase">
              {companyName}
            </div>
            <p className="text-[11px] font-semibold text-slate-700">
              {companyName}
            </p>
            <div className="text-[11px] text-slate-600 leading-normal">
              <div>{companyAddress}</div>
              <div>
                Dispatch Node: {sourceWarehouseName || "—"} ({sourceWarehouseCode || "—"})
              </div>
              {sourceWarehouseAddress && (
                <div>Node Address: {sourceWarehouseAddress}</div>
              )}
            </div>
            <div className="pt-1 text-[11px]">
              <span className="font-semibold text-slate-800">Company PAN:</span>{" "}
              <span className="font-mono font-bold tracking-wider text-slate-900">
                {companyPanVat}
              </span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-2xl font-black tracking-wide text-slate-900 uppercase">
              DELIVERY CHALLAN
            </div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mt-0.5">
              Stock Transfer &bull; Physical Logistics Copy
            </div>
            <div className="mt-3 inline-block border border-slate-300 bg-slate-50 px-3 py-1.5 rounded-xs text-left">
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Challan No.
              </div>
              <div className="font-mono text-sm font-bold text-slate-900">
                {challanNumber}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Consignee & Transport Metadata */}
        <div className="grid grid-cols-12 gap-5 pb-6 mb-6 border-b border-slate-300 leading-relaxed">
          {/* Left: To (Consignee) */}
          <div className="col-span-7 border border-slate-200 rounded-xs p-4 bg-slate-50/50 space-y-2 leading-relaxed">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              To (Consignee)
            </div>
            <div className="text-sm font-bold text-slate-900">
              {consigneeName || "Select Destination Distributor"}
            </div>
            {consigneeWarehouseName && (
              <div className="text-[11px] font-medium text-slate-700 flex gap-2">
                <span className="text-slate-500 shrink-0">Facility:</span>
                <span>{consigneeWarehouseName}</span>
              </div>
            )}
            <div className="text-[11px] text-slate-600 flex gap-2">
              <span className="text-slate-500 shrink-0">Delivery Address:</span>
              <span>{consigneeAddress || "—"}</span>
            </div>
            {consigneeContact && (
              <div className="text-[11px] text-slate-600 flex gap-2">
                <span className="text-slate-500 shrink-0">Contact:</span>
                <span>{consigneeContact}</span>
              </div>
            )}
          </div>

          {/* Right: Challan & Transport Metadata */}
          <div className="col-span-5 border border-slate-200 rounded-xs p-4 space-y-2 leading-relaxed">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Dispatch &amp; Transport Details
            </div>
            <div className="flex justify-between gap-4 text-[11px]">
              <span className="text-slate-500 shrink-0">Challan No:</span>
              <span className="font-mono font-bold text-slate-900 text-right">
                {challanNumber}
              </span>
            </div>
            <div className="flex justify-between gap-4 text-[11px]">
              <span className="text-slate-500 shrink-0">Dispatch Date:</span>
              <span className="font-semibold text-slate-900 text-right">
                {dispatchDate || "—"}
              </span>
            </div>
            <div className="flex justify-between gap-4 text-[11px]">
              <span className="text-slate-500 shrink-0">Vehicle No:</span>
              <span className="font-mono font-semibold text-slate-900 uppercase text-right">
                {vehicleNumber.trim() || "—"}
              </span>
            </div>
            <div className="flex justify-between gap-4 text-[11px]">
              <span className="text-slate-500 shrink-0">Driver:</span>
              <span className="font-medium text-slate-900 text-right">
                {driverNameAndPhone.trim() || "—"}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Physical Line Items Table (NO Financial Columns) */}
        <div className="mt-6">
          <table className="w-full border-collapse border border-slate-300 text-[11px]">
            <thead>
              <tr className="bg-slate-50 text-slate-900 border-b border-slate-300">
                <th className="border-r border-slate-300 py-3 px-4 text-center font-bold w-14">
                  S.N.
                </th>
                <th className="border-r border-slate-300 py-3 px-4 text-left font-bold">
                  Description of Goods
                </th>
                <th className="border-r border-slate-300 py-3 px-4 text-left font-bold w-32">
                  Batch No.
                </th>
                <th className="border-r border-slate-300 py-3 px-4 text-right font-bold w-28">
                  Qty (Cases)
                </th>
                <th className="py-3 px-4 text-center font-bold w-24">UOM</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 px-4 text-center text-slate-400 italic"
                  >
                    No product lines added yet.
                  </td>
                </tr>
              ) : (
                items.map((item, idx) => (
                  <tr
                    key={`${item.variantId}-${idx}`}
                    className="border-b border-slate-200"
                  >
                    <td className="border-r border-slate-300 py-3 px-4 text-center font-mono text-slate-600">
                      {idx + 1}
                    </td>
                    <td className="border-r border-slate-300 py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {item.description || "Select Product"}
                      </div>
                    </td>
                    <td className="border-r border-slate-300 py-3 px-4 font-mono text-slate-800">
                      {item.batchCode || "—"}
                    </td>
                    <td className="border-r border-slate-300 py-3 px-4 text-right font-mono font-bold text-slate-900">
                      {Number(item.cases) || 0}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-700 font-medium">
                      {item.uom || "Cases"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold text-slate-900">
                <td
                  colSpan={3}
                  className="border-r border-slate-300 py-3 px-4 text-right uppercase tracking-wide text-[10px]"
                >
                  Total Physical Consignment Quantity
                </td>
                <td className="border-r border-slate-300 py-3 px-4 text-right font-mono text-xs">
                  {totalCases}
                </td>
                <td className="py-3 px-4 text-center text-[11px]">Cases</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Logistics Declaration */}
        <div className="mt-4 p-3 border border-slate-200 bg-slate-50/40 rounded-xs text-[10px] text-slate-600 leading-relaxed">
          <span className="font-bold text-slate-800 uppercase">
            Declaration:
          </span>{" "}
          This Delivery Challan is issued strictly for physical stock transfer
          and highway transit verification. Goods remain the property of
          Himalayan Consumer Goods Ltd. until acknowledged by the receiving
          consignee warehouse.
        </div>
      </div>

      {/* 4. Footer: Signature Blocks */}
      <div className="pt-10 mt-12 border-t border-slate-200">
        <div className="grid grid-cols-2 gap-12 pt-4">
          <div className="space-y-8">
            <div className="text-[10px] text-slate-500">
              For Himalayan FMCG (Consignor)
            </div>
            <div className="border-t border-slate-400 pt-1.5">
              <div className="text-[11px] font-bold text-slate-900">
                Dispatched By
              </div>
              <div className="text-[10px] text-slate-500">
                Warehouse Supervisor Signature &amp; Stamp
              </div>
            </div>
          </div>

          <div className="space-y-8 text-right">
            <div className="text-[10px] text-slate-500">
              Carrier / Transit Acknowledgement
            </div>
            <div className="border-t border-slate-400 pt-1.5">
              <div className="text-[11px] font-bold text-slate-900">
                Received By
              </div>
              <div className="text-[10px] text-slate-500">
                Driver Signature ({driverNameAndPhone.trim() || "Driver Name"})
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
