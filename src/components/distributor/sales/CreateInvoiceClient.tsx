"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Plus,
  Trash2,
  AlertCircle,
  Search,
  Check,
  ChevronsUpDown,
  ClipboardList,
  PanelRightClose,
  PanelRightOpen,
  Maximize2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateField } from "@/components/ui/date-field";
import { Badge } from "@/components/ui/badge";
import {
  A4TaxInvoice,
  A4InvoiceLineItem,
} from "@/components/distributor/sales/A4TaxInvoice";
import { ScaledA4Preview } from "@/components/distributor/sales/ScaledA4Preview";
import type {
  CreateInvoiceFormData,
  InvoiceBatchOption,
} from "@/lib/distributor/sales";
import { createDistributorInvoiceAction } from "@/app/distributor/sales/actions";
import type { Retailer } from "@/types";

interface FormLineRow {
  id: string;
  variantId: string;
  variantName: string;
  skuCode: string;
  batchId: string | null;
  batchCode: string;
  caseFactor: number;
  baseUnit: string;
  cases: number;
  rateNPR: number;
  retailerOrderLineId?: string | null;
}

interface CreateInvoiceClientProps {
  initialData: CreateInvoiceFormData;
}

function formatRetailerAddress(r: Retailer): string {
  return [r.Address, r.Landmark ? `Near ${r.Landmark}` : ""]
    .filter(Boolean)
    .join(", ");
}

export function CreateInvoiceClient({ initialData }: CreateInvoiceClientProps) {
  const router = useRouter();
  const {
    activeRetailers,
    stockOptions: godownCatalog,
    nextInvoiceNo,
    warehouseName,
    prefilledOrder,
  } = initialData;

  const matchedPrefillRetailer = prefilledOrder
    ? activeRetailers.find(
        (r) =>
          r.Retailer_ID === prefilledOrder.retailerId ||
          r.Code === prefilledOrder.retailerCode,
      )
    : activeRetailers[0];

  const todayIso = new Date().toISOString().slice(0, 10);

  // 1. Invoice Header State
  const [invoiceDate, setInvoiceDate] = useState<string>(
    prefilledOrder?.orderDate || todayIso,
  );
  const [orderReference, setOrderReference] = useState<string>(
    prefilledOrder?.orderNumber || "",
  );
  const prefilledBanner = prefilledOrder
    ? `Pre-filled from Salesman Field Order ${prefilledOrder.orderNumber} (Booked by ${prefilledOrder.salesmanName}).`
    : null;

  // 2. Retailer Details State (Editable Master Data)
  const [selectedRetailerId, setSelectedRetailerId] = useState<string>(
    matchedPrefillRetailer?.Retailer_ID || prefilledOrder?.retailerId || "",
  );
  const [storeName, setStoreName] = useState<string>(
    matchedPrefillRetailer?.Name || prefilledOrder?.retailerName || "",
  );
  const [retailerCode, setRetailerCode] = useState<string>(
    matchedPrefillRetailer?.Code || prefilledOrder?.retailerCode || "",
  );
  const [panVat, setPanVat] = useState<string>(
    matchedPrefillRetailer?.PAN_VAT || "",
  );
  const [addressAndLandmark, setAddressAndLandmark] = useState<string>(
    matchedPrefillRetailer ? formatRetailerAddress(matchedPrefillRetailer) : "",
  );
  const [phoneNumber, setPhoneNumber] = useState<string>(
    matchedPrefillRetailer?.Phone || "",
  );
  const [routeBeat, setRouteBeat] = useState<string>(
    matchedPrefillRetailer?.Beat || prefilledOrder?.route || "General",
  );

  // Retailer Combobox Search state
  const [retailerComboOpen, setRetailerComboOpen] = useState(false);
  const [retailerSearch, setRetailerSearch] = useState("");
  const retailerComboRef = useRef<HTMLDivElement>(null);

  // 3. Product Line Items State
  const [lines, setLines] = useState<FormLineRow[]>(() => {
    if (prefilledOrder && prefilledOrder.items.length > 0) {
      return prefilledOrder.items.map((oi, idx) => {
        const stockEntry = godownCatalog.find(
          (s) => s.variantId === oi.variantId,
        );
        const firstBatch = stockEntry?.batches[0] ?? null;
        return {
          id: `row-init-${idx}`,
          variantId: oi.variantId,
          variantName: oi.variantName,
          skuCode: oi.skuCode || stockEntry?.skuCode || "",
          batchId: firstBatch?.batchId ?? null,
          batchCode: firstBatch?.batchCode ?? "FEFO",
          caseFactor: stockEntry?.caseFactor || 1,
          baseUnit: stockEntry?.baseUnit || "pcs",
          cases: oi.cases,
          rateNPR: oi.unitPriceNpr || stockEntry?.defaultRateNpr || 0,
          retailerOrderLineId: oi.retailerOrderLineId,
        };
      });
    }

    const firstProduct = godownCatalog.find((s) => s.totalCases > 0);
    if (!firstProduct) return [];
    const firstBatch = firstProduct.batches[0] ?? null;
    return [
      {
        id: "row-init-0",
        variantId: firstProduct.variantId,
        variantName: firstProduct.variantName,
        skuCode: firstProduct.skuCode,
        batchId: firstBatch?.batchId ?? null,
        batchCode: firstBatch?.batchCode ?? "FEFO",
        caseFactor: firstProduct.caseFactor,
        baseUnit: firstProduct.baseUnit,
        cases: 1,
        rateNPR: firstProduct.defaultRateNpr,
      },
    ];
  });

  // 4. Totals & Notes State
  const [remarks, setRemarks] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [isEnlargedPreviewOpen, setIsEnlargedPreviewOpen] =
    useState<boolean>(false);

  // Handle Esc key and body scroll lock for enlarged invoice preview modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isEnlargedPreviewOpen) {
        setIsEnlargedPreviewOpen(false);
      }
    };

    if (isEnlargedPreviewOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isEnlargedPreviewOpen]);

  const applyRetailerData = (r: Retailer) => {
    setSelectedRetailerId(r.Retailer_ID);
    setStoreName(r.Name);
    setRetailerCode(r.Code);
    setPanVat(r.PAN_VAT || "");
    setAddressAndLandmark(formatRetailerAddress(r));
    setPhoneNumber(r.Phone || "");
    setRouteBeat(r.Beat || r.Area || "General");
  };

  // Click outside for combobox
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        retailerComboRef.current &&
        !retailerComboRef.current.contains(event.target as Node)
      ) {
        setRetailerComboOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filtered Retailers in combobox
  const filteredRetailers = useMemo(() => {
    if (!retailerSearch.trim()) return activeRetailers;
    const q = retailerSearch.toLowerCase();
    return activeRetailers.filter(
      (r) =>
        r.Name.toLowerCase().includes(q) ||
        r.Code.toLowerCase().includes(q) ||
        (r.Proprietor && r.Proprietor.toLowerCase().includes(q)) ||
        (r.Beat && r.Beat.toLowerCase().includes(q)),
    );
  }, [activeRetailers, retailerSearch]);

  // Handle adding a new row
  const handleAddRow = () => {
    const defaultProduct =
      godownCatalog.find((s) => s.totalCases > 0) || godownCatalog[0];
    if (!defaultProduct) {
      setErrorMsg("No stocked SKUs available in your godown.");
      return;
    }

    const firstBatch = defaultProduct.batches[0] ?? null;

    const newRow: FormLineRow = {
      id: `row-${Date.now()}-${lines.length}`,
      variantId: defaultProduct.variantId,
      variantName: defaultProduct.variantName,
      skuCode: defaultProduct.skuCode,
      batchId: firstBatch?.batchId ?? null,
      batchCode: firstBatch?.batchCode ?? "FEFO",
      caseFactor: defaultProduct.caseFactor,
      baseUnit: defaultProduct.baseUnit,
      cases: 1,
      rateNPR: defaultProduct.defaultRateNpr,
    };

    setLines((prev) => [...prev, newRow]);
    setErrorMsg(null);
  };

  // Handle updating row field
  const handleUpdateRow = (
    rowId: string,
    field: keyof FormLineRow,
    value: string | number,
  ) => {
    setLines((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;

        if (field === "variantId") {
          const selectedProduct = godownCatalog.find(
            (s) => s.variantId === value,
          );
          if (!selectedProduct) return row;

          const firstBatch = selectedProduct.batches[0] ?? null;
          return {
            ...row,
            variantId: selectedProduct.variantId,
            variantName: selectedProduct.variantName,
            skuCode: selectedProduct.skuCode,
            batchId: firstBatch?.batchId ?? null,
            batchCode: firstBatch?.batchCode ?? "FEFO",
            caseFactor: selectedProduct.caseFactor,
            baseUnit: selectedProduct.baseUnit,
            rateNPR: selectedProduct.defaultRateNpr || row.rateNPR,
          };
        }

        if (field === "batchCode") {
          const stock = godownCatalog.find(
            (s) => s.variantId === row.variantId,
          );
          const matchedBatch = stock?.batches.find(
            (b) => b.batchCode === value,
          );
          return {
            ...row,
            batchCode: String(value),
            batchId: matchedBatch?.batchId ?? null,
          };
        }

        return {
          ...row,
          [field]: value,
        };
      }),
    );
    setErrorMsg(null);
  };

  const handleRemoveRow = (rowId: string) => {
    setLines((prev) => prev.filter((r) => r.id !== rowId));
  };

  // Totals calculations
  const subtotal = useMemo(() => {
    return lines.reduce((sum, r) => {
      const lineTotal = (Number(r.cases) || 0) * (Number(r.rateNPR) || 0);
      return sum + lineTotal;
    }, 0);
  }, [lines]);

  const vatAmount = Math.round(subtotal * 0.13);
  const grandTotal = subtotal + vatAmount;

  // Generate Invoice Handler
  const handleGenerateInvoice = async () => {
    setErrorMsg(null);

    if (!selectedRetailerId) {
      setErrorMsg("Please select an active Retailer Outlet.");
      return;
    }

    if (!storeName.trim()) {
      setErrorMsg("Please enter or select a Store Name.");
      return;
    }

    if (lines.length === 0) {
      setErrorMsg("Please add at least one product row.");
      return;
    }

    for (const row of lines) {
      if (!row.variantId) {
        setErrorMsg("Please select a valid product SKU for all rows.");
        return;
      }
      if (!row.cases || row.cases <= 0) {
        setErrorMsg(
          `Quantity for "${row.variantName}" must be at least 1 case.`,
        );
        return;
      }
    }

    setIsSubmitting(true);

    const result = await createDistributorInvoiceAction({
      retailerId: selectedRetailerId,
      invoiceDate,
      retailerOrderId: orderReference.trim() || null,
      remarks: remarks.trim() || null,
      idempotencyKey: crypto.randomUUID(),
      lines: lines.map((l) => ({
        variantId: l.variantId,
        batchId: l.batchId,
        batchCode: l.batchCode,
        cases: Number(l.cases),
        unitPriceNpr: Number(l.rateNPR) || 0,
        retailerOrderLineId: l.retailerOrderLineId ?? null,
      })),
    });

    if (!result.ok) {
      setIsSubmitting(false);
      setErrorMsg(result.error);
      return;
    }

    router.push(
      `/distributor/sales?created=${encodeURIComponent(
        result.data.Invoice_No,
      )}&retailer=${encodeURIComponent(
        result.data.Retailer_Name,
      )}&cases=${result.data.Total_Cases}`,
    );
  };

  // Prepare A4 line items (Strict requirement: no SKU codes on paper)
  const a4Items: A4InvoiceLineItem[] = useMemo(() => {
    return lines.map((l) => ({
      variantId: l.variantId,
      variantName: l.variantName,
      batchCode: l.batchCode,
      caseFactor: l.caseFactor,
      baseUnit: l.baseUnit,
      cases: Number(l.cases) || 0,
      unitPriceNPR: Number(l.rateNPR) || 0,
      lineTotalNPR: (Number(l.cases) || 0) * (Number(l.rateNPR) || 0),
    }));
  }, [lines]);

  return (
    <div className="space-y-4">
      {/* Top Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 no-print">
        <div className="flex items-center gap-3">
          <Link href="/distributor/sales">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs text-slate-700 border-slate-200 hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              Back to Sales
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Tax Invoice Data Entry
            </h1>
            <p className="text-[11px] text-slate-500">
              {warehouseName} FMCG Outbound Dispatch &bull; Secondary Invoicing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!showPreview && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowPreview(true)}
              className="text-xs h-9 px-3 border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs font-medium"
              title="Show invoice preview"
            >
              <PanelRightOpen className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
              Invoice Preview
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="text-xs h-9 px-3.5 border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs font-medium"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
            Export
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={isSubmitting}
            onClick={handleGenerateInvoice}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-9 px-4 shadow-xs font-semibold"
          >
            {isSubmitting ? "Generating..." : "Generate Invoice"}
          </Button>
        </div>
      </div>

      {/* Prefill Notification Banner */}
      {prefilledBanner && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{prefilledBanner}</span>
          </div>
          <Badge variant="Draft">Pending Invoice</Badge>
        </div>
      )}

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2 no-print">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Split Screen Grid */}
      <div
        className={`grid gap-6 items-start ${
          showPreview ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {/* LEFT COLUMN: Comprehensive B2B Data Entry Form */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-2xs p-5 space-y-6 no-print text-xs">
          {/* SECTION 1: INVOICE HEADER */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                1. Invoice Header
              </h2>
              <span className="text-[11px] text-slate-500">
                {warehouseName}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Invoice No */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Invoice No.
                </label>
                <Input
                  type="text"
                  readOnly
                  disabled
                  value={nextInvoiceNo}
                  className="h-8 text-xs font-mono font-bold bg-slate-50 text-slate-700 border-slate-200 cursor-not-allowed"
                />
              </div>

              {/* Invoice Date */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Invoice Date <span className="text-red-500">*</span>
                </label>
                <DateField
                  value={invoiceDate}
                  onChange={setInvoiceDate}
                  className="h-8 text-xs bg-white border-slate-200"
                />
              </div>

              {/* Order Reference (Optional) */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Order Reference
                </label>
                <Input
                  type="text"
                  placeholder="e.g. ORD-2026-001"
                  value={orderReference}
                  onChange={(e) => setOrderReference(e.target.value)}
                  className="h-8 text-xs font-mono bg-white border-slate-200 placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: RETAILER DETAILS SECTION */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                2. Retailer Details
              </h2>
              <span className="text-[11px] text-slate-400">
                Auto-fills from registry &bull; Clerk can edit values
              </span>
            </div>

            {/* Select Retailer (Searchable Combobox) */}
            <div className="space-y-1" ref={retailerComboRef}>
              <label className="text-[11px] font-semibold text-slate-700">
                Select Retailer (Directory Lookup)
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setRetailerComboOpen((prev) => !prev)}
                  className="w-full h-8 px-3 text-left text-xs bg-white border border-slate-200 rounded-lg text-slate-900 flex items-center justify-between hover:bg-slate-50/70 focus:outline-none focus:ring-1 focus:ring-slate-900 shadow-2xs"
                >
                  <div className="truncate">
                    <span className="font-semibold text-slate-900">
                      {storeName || "Search or choose an outlet..."}
                    </span>
                    {retailerCode && (
                      <span className="text-[10.5px] text-slate-400 ml-1.5 font-mono">
                        ({retailerCode})
                      </span>
                    )}
                  </div>
                  <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                </button>

                {retailerComboOpen && (
                  <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden animate-in fade-in zoom-in-95">
                    <div className="p-2 border-b border-slate-100 bg-slate-50/60">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          autoFocus
                          placeholder="Search store name, beat, or PAN..."
                          value={retailerSearch}
                          onChange={(e) => setRetailerSearch(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900"
                        />
                      </div>
                    </div>

                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {filteredRetailers.length === 0 ? (
                        <div className="p-3 text-center text-slate-400 text-xs">
                          No outlets found
                        </div>
                      ) : (
                        filteredRetailers.map((r) => {
                          const isSelected = r.Retailer_ID === selectedRetailerId;
                          return (
                            <button
                              key={r.Retailer_ID}
                              type="button"
                              onClick={() => {
                                applyRetailerData(r);
                                setRetailerComboOpen(false);
                                setRetailerSearch("");
                              }}
                              className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors ${
                                isSelected ? "bg-slate-50 font-semibold" : ""
                              }`}
                            >
                              <div>
                                <div className="text-slate-900 font-medium">
                                  {r.Name}
                                </div>
                                <div className="text-[10.5px] text-slate-400 font-mono mt-0.5">
                                  {r.Code} &bull; {r.Beat} &bull; PAN:{" "}
                                  {r.PAN_VAT || "Unregistered"}
                                </div>
                              </div>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-slate-900 shrink-0" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Editable Retailer Fields: 2x2 Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Store Name <span className="text-red-500">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Bhatbhateni Supermarket"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="h-8 text-xs bg-white border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  PAN / VAT Number
                </label>
                <Input
                  type="text"
                  placeholder="e.g. 601234567"
                  value={panVat}
                  onChange={(e) => setPanVat(e.target.value)}
                  className="h-8 text-xs font-mono bg-white border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Address &amp; Landmark
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Naxal-Baluwatar Marg, Near Police Gate"
                  value={addressAndLandmark}
                  onChange={(e) => setAddressAndLandmark(e.target.value)}
                  className="h-8 text-xs bg-white border-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Phone Number
                </label>
                <Input
                  type="text"
                  placeholder="e.g. +977-9851088712"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="h-8 text-xs font-mono bg-white border-slate-200"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: PRODUCT LINE ITEMS SECTION */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  3. Product Line Items
                </h2>
                <span className="text-[11px] text-slate-500">
                  Select product SKU, batch, quantity, and wholesale rate.
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 font-semibold">
                {lines.length} Row{lines.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-x-auto bg-white shadow-2xs">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700 text-left">
                    <th className="py-2 px-2.5 min-w-[190px]">Product SKU</th>
                    <th className="py-2 px-2.5 min-w-[140px]">Batch</th>
                    <th className="py-2 px-2 text-right w-20">Qty (Cases)</th>
                    <th className="py-2 px-2.5 text-right w-24">Rate (NPR)</th>
                    <th className="py-2 px-2.5 text-right w-24">Amount</th>
                    <th className="py-2 px-1 text-center w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lines.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-6 text-center text-slate-400 italic"
                      >
                        No product rows added. Click &quot;+ Add Product Row&quot; below.
                      </td>
                    </tr>
                  ) : (
                    lines.map((row) => {
                      const stockEntry = godownCatalog.find(
                        (s) => s.variantId === row.variantId,
                      );
                      const availableBatches: InvoiceBatchOption[] =
                        stockEntry?.batches ?? [];
                      const lineAmount =
                        (Number(row.cases) || 0) * (Number(row.rateNPR) || 0);

                      return (
                        <tr
                          key={row.id}
                          className="hover:bg-slate-50/60 transition-colors"
                        >
                          <td className="py-1.5 px-2">
                            <select
                              value={row.variantId}
                              onChange={(e) =>
                                handleUpdateRow(
                                  row.id,
                                  "variantId",
                                  e.target.value,
                                )
                              }
                              className="w-full h-8 px-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                            >
                              {godownCatalog.map((p) => (
                                <option
                                  key={p.variantId}
                                  value={p.variantId}
                                  disabled={p.totalCases <= 0}
                                >
                                  {p.variantName} ({p.skuCode})
                                  {p.totalCases <= 0 ? " — Out of Stock" : ""}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="py-1.5 px-2">
                            <select
                              value={row.batchCode}
                              onChange={(e) =>
                                handleUpdateRow(
                                  row.id,
                                  "batchCode",
                                  e.target.value,
                                )
                              }
                              className="w-full h-8 px-2 text-xs font-mono bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                            >
                              {availableBatches.length === 0 ? (
                                <option value="FEFO">FEFO Auto</option>
                              ) : (
                                availableBatches.map((b) => (
                                  <option key={b.batchCode} value={b.batchCode}>
                                    {b.batchCode} ({b.cases} cs)
                                  </option>
                                ))
                              )}
                            </select>
                          </td>

                          <td className="py-1.5 px-1.5 text-right">
                            <input
                              type="number"
                              min={1}
                              value={row.cases}
                              onChange={(e) =>
                                handleUpdateRow(
                                  row.id,
                                  "cases",
                                  parseInt(e.target.value, 10) || 0,
                                )
                              }
                              className="w-full h-8 px-2 text-right text-xs font-semibold tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900"
                            />
                          </td>

                          <td className="py-1.5 px-1.5 text-right">
                            <input
                              type="number"
                              min={0}
                              value={row.rateNPR}
                              onChange={(e) =>
                                handleUpdateRow(
                                  row.id,
                                  "rateNPR",
                                  parseFloat(e.target.value) || 0,
                                )
                              }
                              className="w-full h-8 px-2 text-right text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900"
                            />
                          </td>

                          <td className="py-1.5 px-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {lineAmount.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>

                          <td className="py-1.5 px-1 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(row.id)}
                              className="text-slate-400 hover:text-red-600 p-1 rounded transition-colors"
                              title="Delete row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddRow}
                className="h-8 px-3 text-xs bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-medium shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add Product Row
              </Button>
            </div>
          </div>

          {/* SECTION 4: TOTALS & NOTES SECTION */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              4. Totals &amp; Notes
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Remarks / Delivery Notes
                </label>
                <textarea
                  rows={4}
                  placeholder="Special unloading instructions, driver notes, or gate pass details..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 resize-none shadow-2xs placeholder:text-slate-400"
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2 shadow-2xs">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600">Subtotal:</span>
                  <span className="font-mono font-medium text-slate-900">
                    NPR{" "}
                    {subtotal.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600">VAT (13%):</span>
                  <span className="font-mono font-medium text-slate-900">
                    NPR{" "}
                    {vatAmount.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-200">
                  <span className="font-bold text-slate-900 text-sm">
                    Grand Total:
                  </span>
                  <span className="font-mono font-bold text-slate-900 text-base tabular-nums">
                    NPR{" "}
                    {grandTotal.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Authentic A4 Tax Invoice Preview */}
        {showPreview && (
          <div className="space-y-3 sticky top-4">
            <div className="flex items-center justify-between no-print">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700 tracking-tight">
                  Invoice Preview
                </span>
                <button
                  type="button"
                  onClick={() => setIsEnlargedPreviewOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded border border-slate-200 transition-colors shadow-2xs cursor-pointer"
                  title="Enlarge preview to full size"
                >
                  <Maximize2 className="w-3 h-3 text-slate-500" />
                  <span>Enlarge</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
                title="Collapse preview"
                aria-label="Collapse preview"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            </div>

            <div className={isEnlargedPreviewOpen ? "print:hidden" : ""}>
              <ScaledA4Preview
                baseWidth={750}
                onClick={() => setIsEnlargedPreviewOpen(true)}
              >
                <A4TaxInvoice
                  issuer={initialData.distributor}
                  invoiceNumber={nextInvoiceNo}
                  invoiceDate={invoiceDate}
                  retailerName={storeName || "Select Retailer Outlet"}
                  retailerCode={retailerCode}
                  panVat={panVat}
                  address={addressAndLandmark}
                  phone={phoneNumber}
                  route={routeBeat}
                  orderReference={orderReference}
                  remarks={remarks}
                  items={a4Items}
                />
              </ScaledA4Preview>
            </div>
          </div>
        )}
      </div>

      {/* Enlarged Modal / Lightbox Overlay */}
      {isEnlargedPreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center animate-in fade-in duration-200"
          onClick={() => setIsEnlargedPreviewOpen(false)}
        >
          <div
            className="w-full max-w-[790px] shrink-0 pt-3 pb-2 px-4 flex items-center justify-between no-print"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between w-full bg-slate-900/95 text-white px-4 py-2.5 rounded-xl shadow-xl backdrop-blur-md border border-slate-700/60">
              <div className="flex items-center gap-2.5">
                <span className="font-semibold text-xs tracking-tight text-white">
                  Invoice Preview
                </span>
                <span className="text-[11px] font-mono text-slate-300 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                  {nextInvoiceNo}
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  &bull; 100% Full Scale (Click outside or Esc to close)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => window.print()}
                  className="text-xs h-7 px-3 bg-slate-800 hover:bg-slate-700 text-white border-slate-600 shadow-none font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5 text-slate-300" />
                  Export
                </Button>
                <button
                  type="button"
                  onClick={() => setIsEnlargedPreviewOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Close full view (Esc)"
                  aria-label="Close full view"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div
            className="w-full flex-1 overflow-y-auto px-4 py-2 flex justify-center items-start"
            onClick={() => setIsEnlargedPreviewOpen(false)}
          >
            <div
              className="shadow-2xl rounded-xs ring-1 ring-black/10 my-2 pb-10"
              onClick={(e) => e.stopPropagation()}
            >
              <A4TaxInvoice
                  issuer={initialData.distributor}
                invoiceNumber={nextInvoiceNo}
                invoiceDate={invoiceDate}
                retailerName={storeName || "Select Retailer Outlet"}
                retailerCode={retailerCode}
                panVat={panVat}
                address={addressAndLandmark}
                phone={phoneNumber}
                route={routeBeat}
                orderReference={orderReference}
                remarks={remarks}
                items={a4Items}
              />
            </div>
          </div>
        </div>
      )}

      {!showPreview && !isEnlargedPreviewOpen && (
        <div className="hidden print:block">
          <A4TaxInvoice
                  issuer={initialData.distributor}
            invoiceNumber={nextInvoiceNo}
            invoiceDate={invoiceDate}
            retailerName={storeName || "Select Retailer Outlet"}
            retailerCode={retailerCode}
            panVat={panVat}
            address={addressAndLandmark}
            phone={phoneNumber}
            route={routeBeat}
            orderReference={orderReference}
            remarks={remarks}
            items={a4Items}
          />
        </div>
      )}
    </div>
  );
}
