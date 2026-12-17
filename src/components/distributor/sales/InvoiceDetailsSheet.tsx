"use client";

import React, { useMemo } from "react";
import { Receipt, Printer, X } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/button";
import type { Retailer, SecondaryInvoice } from "@/types";
import type { InvoiceGodownSkuOption } from "@/lib/distributor/sales";
import type { PrintIssuer } from "@/lib/print-issuer";
import { A4TaxInvoice, A4InvoiceLineItem } from "./A4TaxInvoice";
import { ScaledA4Preview } from "./ScaledA4Preview";

interface InvoiceDetailsSheetProps {
  invoice: SecondaryInvoice | null;
  isOpen: boolean;
  onClose: () => void;
  retailers?: Retailer[];
  stockOptions?: InvoiceGodownSkuOption[];
  issuer?: PrintIssuer;
}

export function InvoiceDetailsSheet({
  invoice,
  isOpen,
  onClose,
  retailers = [],
  stockOptions = [],
  issuer,
}: InvoiceDetailsSheetProps) {
  if (!invoice) return null;

  const retailer = retailers.find(
    (r) =>
      r.Retailer_ID === invoice.Retailer_ID ||
      r.Code === invoice.Retailer_Code ||
      r.Name.toLowerCase() === invoice.Retailer_Name.toLowerCase()
  );

  const a4Items: A4InvoiceLineItem[] = invoice.Lines.map((l) => {
    const stockItem = stockOptions.find(
      (s) => s.variantId === l.Variant_ID
    );
    return {
      variantId: l.Variant_ID,
      variantName: l.Variant_Name,
      skuCode: l.SKU_Code,
      batchCode: l.Batch_Code,
      caseFactor: stockItem?.caseFactor || 24,
      baseUnit: stockItem?.baseUnit || "pcs",
      cases: l.Cases,
      unitPriceNPR: l.Unit_Price_NPR,
      lineTotalNPR: l.Line_Total_NPR || l.Cases * l.Unit_Price_NPR,
    };
  });

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      width="2xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Receipt className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-slate-900">
                {invoice.Invoice_No}
              </span>
              <span className="text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                Invoiced
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-normal mt-0.5">
              Legal Tax Invoice &bull; Dispatched from Teku Godown Facility
            </p>
          </div>
        </div>
      }
      description={`Billed to ${invoice.Retailer_Name} on ${invoice.Invoice_Date}`}
      action={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="text-xs border-slate-200 text-slate-700 hover:bg-slate-50 h-8 px-3"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
            Print
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Scale-to-Fit Container with White A4 Tax Invoice Card */}
        <ScaledA4Preview baseWidth={750}>
          <A4TaxInvoice
            issuer={issuer}
            invoiceNumber={invoice.Invoice_No}
            invoiceDate={invoice.Invoice_Date}
            retailerName={retailer?.Name || invoice.Retailer_Name}
            retailerCode={retailer?.Code || invoice.Retailer_Code}
            proprietorName={retailer?.Proprietor}
            panVat={retailer?.PAN_VAT}
            address={retailer?.Address}
            landmark={retailer?.Landmark}
            phone={retailer?.Phone}
            route={invoice.Beat || retailer?.Beat}
            items={a4Items}
          />
        </ScaledA4Preview>

        {/* Footer with close button */}
        <div className="flex justify-end pt-1 no-print">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs border-slate-200"
          >
            Close
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
