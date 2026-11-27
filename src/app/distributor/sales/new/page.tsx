"use client";

import React, { useState, useEffect, useMemo, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  ZoomIn,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  MOCK_RETAILERS,
  MOCK_DISTRIBUTOR_GODOWN_STOCK,
  MOCK_SECONDARY_INVOICES,
  MOCK_FIELD_RETAILER_ORDERS,
} from "@/lib/mockData";
import { SecondaryInvoice, SecondaryInvoiceLine } from "@/types";
import {
  A4TaxInvoice,
  A4InvoiceLineItem,
} from "@/components/distributor/sales/A4TaxInvoice";
import { ScaledA4Preview } from "@/components/distributor/sales/ScaledA4Preview";

interface BatchStockOption {
  batchCode: string;
  cases: number;
  expiryDate: string;
}

// Available batches per SKU in Teku Godown Facility
const TEKU_GODOWN_BATCHES: Record<string, BatchStockOption[]> = {
  "var-001": [
    { batchCode: "BAT-2026-M01", cases: 35, expiryDate: "2027-09-01" },
    { batchCode: "BAT-2026-M02", cases: 12, expiryDate: "2027-11-15" },
  ],
  "var-005": [
    { batchCode: "BAT-2026-W01", cases: 25, expiryDate: "2027-08-15" },
    { batchCode: "BAT-2026-W02", cases: 15, expiryDate: "2027-10-30" },
  ],
  "var-003": [
    { batchCode: "BAT-2026-B01", cases: 10, expiryDate: "2028-07-01" },
    { batchCode: "BAT-2026-B02", cases: 6, expiryDate: "2028-10-01" },
  ],
  "var-006": [
    { batchCode: "BAT-2026-P01", cases: 15, expiryDate: "2027-03-10" },
    { batchCode: "BAT-2026-P02", cases: 8, expiryDate: "2027-06-20" },
  ],
  "var-009": [
    { batchCode: "BAT-2026-D01", cases: 0, expiryDate: "2027-04-01" },
  ],
};

const DEFAULT_RATES_NPR: Record<string, number> = {
  "var-001": 720,
  "var-005": 1080,
  "var-003": 5400,
  "var-006": 960,
  "var-009": 8400,
};

interface FormLineRow {
  id: string;
  variantId: string;
  variantName: string;
  skuCode: string;
  batchCode: string;
  caseFactor: number;
  baseUnit: string;
  cases: number;
  rateNPR: number;
}

function CreateInvoiceInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderIdParam = searchParams.get("orderId");

  const activeRetailers = useMemo(
    () => MOCK_RETAILERS.filter((r) => r.Status !== "inactive"),
    []
  );

  const godownCatalog = useMemo(() => MOCK_DISTRIBUTOR_GODOWN_STOCK, []);

  // 1. Invoice Header State
  const nextInvoiceNo = useMemo(() => {
    let maxNum = 344;
    MOCK_SECONDARY_INVOICES.forEach((inv) => {
      const m = inv.Invoice_No.match(/INV-\d{4}-(\d+)/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    });
    return `INV-2026-${String(maxNum + 1).padStart(5, "0")}`;
  }, []);

  const [invoiceDate, setInvoiceDate] = useState<string>("2026-11-26");
  const [orderReference, setOrderReference] = useState<string>("");
  const [prefilledBanner, setPrefilledBanner] = useState<string | null>(null);

  // 2. Retailer Details State (Editable Master Data)
  const [selectedRetailerId, setSelectedRetailerId] = useState<string>("");
  const [storeName, setStoreName] = useState<string>("");
  const [retailerCode, setRetailerCode] = useState<string>("");
  const [panVat, setPanVat] = useState<string>("");
  const [addressAndLandmark, setAddressAndLandmark] = useState<string>("");
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const [routeBeat, setRouteBeat] = useState<string>("");

  // Retailer Combobox Search state
  const [retailerComboOpen, setRetailerComboOpen] = useState(false);
  const [retailerSearch, setRetailerSearch] = useState("");
  const retailerComboRef = useRef<HTMLDivElement>(null);

  // 3. Product Line Items State
  const [lines, setLines] = useState<FormLineRow[]>([]);

  // 4. Totals & Notes State
  const [remarks, setRemarks] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [isEnlargedPreviewOpen, setIsEnlargedPreviewOpen] = useState<boolean>(false);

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

  // Function to apply a retailer's master data to the form inputs
  const applyRetailerData = (r: (typeof activeRetailers)[0]) => {
    setSelectedRetailerId(r.Retailer_ID);
    setStoreName(r.Name);
    setRetailerCode(r.Code);
    setPanVat(r.PAN_VAT || "");
    const fullAddr = [r.Address, r.Landmark ? `Near ${r.Landmark}` : ""]
      .filter(Boolean)
      .join(", ");
    setAddressAndLandmark(fullAddr);
    setPhoneNumber(r.Phone || "");
    setRouteBeat(r.Beat || "Central Route");
  };

  // Pre-fill or default initialization
  useEffect(() => {
    if (orderIdParam) {
      const foundOrder = MOCK_FIELD_RETAILER_ORDERS.find(
        (o) =>
          o.orderNumber.toLowerCase() === orderIdParam.toLowerCase() ||
          o.id.toLowerCase() === orderIdParam.toLowerCase()
      );

      if (foundOrder) {
        setOrderReference(foundOrder.orderNumber);
        if (foundOrder.orderDate) setInvoiceDate(foundOrder.orderDate);
        setPrefilledBanner(
          `Pre-filled from Salesman Field Order ${foundOrder.orderNumber} (Booked by ${foundOrder.salesmanName}).`
        );

        // Find retailer
        const matchedRetailer = activeRetailers.find(
          (r) =>
            r.Retailer_ID === foundOrder.retailerId ||
            r.Code === foundOrder.retailerCode ||
            r.Name.toLowerCase() === foundOrder.retailerName.toLowerCase()
        );

        if (matchedRetailer) {
          applyRetailerData(matchedRetailer);
        } else {
          setStoreName(foundOrder.retailerName);
          setRetailerCode(foundOrder.retailerCode);
          setRouteBeat(foundOrder.route);
        }

        // Populate line rows
        const initialRows: FormLineRow[] = foundOrder.items.map((oi, idx) => {
          const stockEntry = godownCatalog.find((s) => s.variantId === oi.variantId);
          const batches = TEKU_GODOWN_BATCHES[oi.variantId] || [];
          const selectedBatch =
            batches.find((b) => b.cases > 0)?.batchCode ||
            stockEntry?.batchCode ||
            "BAT-2026-M01";

          return {
            id: `row-${Date.now()}-${idx}`,
            variantId: oi.variantId,
            variantName: oi.variantName,
            skuCode: oi.skuCode || stockEntry?.skuCode || "",
            batchCode: selectedBatch,
            caseFactor: stockEntry?.caseFactor || 24,
            baseUnit: stockEntry?.baseUnit || "Packet",
            cases: oi.cases,
            rateNPR:
              oi.unitPriceNPR ||
              DEFAULT_RATES_NPR[oi.variantId] ||
              1000,
          };
        });

        setLines(initialRows);
        return;
      }
    }

    // Default blank form: pre-select first active retailer and first product row
    if (activeRetailers.length > 0) {
      applyRetailerData(activeRetailers[0]);
    }

    const firstProduct = godownCatalog.find((s) => s.cases > 0);
    if (firstProduct) {
      const batches = TEKU_GODOWN_BATCHES[firstProduct.variantId] || [];
      const firstBatch = batches[0]?.batchCode || firstProduct.batchCode;

      setLines([
        {
          id: `row-${Date.now()}-0`,
          variantId: firstProduct.variantId,
          variantName: firstProduct.variantName,
          skuCode: firstProduct.skuCode,
          batchCode: firstBatch,
          caseFactor: firstProduct.caseFactor,
          baseUnit: firstProduct.baseUnit,
          cases: 2,
          rateNPR: DEFAULT_RATES_NPR[firstProduct.variantId] || 720,
        },
      ]);
    }
  }, [orderIdParam, activeRetailers, godownCatalog]);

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
        (r.Beat && r.Beat.toLowerCase().includes(q))
    );
  }, [activeRetailers, retailerSearch]);

  // Handle adding a new row
  const handleAddRow = () => {
    const defaultProduct =
      godownCatalog.find((s) => s.cases > 0) || godownCatalog[0];
    if (!defaultProduct) return;

    const batches = TEKU_GODOWN_BATCHES[defaultProduct.variantId] || [];
    const firstBatch = batches[0]?.batchCode || defaultProduct.batchCode;

    const newRow: FormLineRow = {
      id: `row-${Date.now()}-${lines.length}`,
      variantId: defaultProduct.variantId,
      variantName: defaultProduct.variantName,
      skuCode: defaultProduct.skuCode,
      batchCode: firstBatch,
      caseFactor: defaultProduct.caseFactor,
      baseUnit: defaultProduct.baseUnit,
      cases: 1,
      rateNPR: DEFAULT_RATES_NPR[defaultProduct.variantId] || 720,
    };

    setLines((prev) => [...prev, newRow]);
    setErrorMsg(null);
  };

  // Handle updating row field
  const handleUpdateRow = (
    rowId: string,
    field: keyof FormLineRow,
    value: any
  ) => {
    setLines((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;

        if (field === "variantId") {
          // When product SKU changes, update product name, SKU, default batches, and default rate
          const selectedProduct = godownCatalog.find(
            (s) => s.variantId === value
          );
          if (!selectedProduct) return row;

          const batches = TEKU_GODOWN_BATCHES[selectedProduct.variantId] || [];
          const firstBatch =
            batches.find((b) => b.cases > 0)?.batchCode ||
            batches[0]?.batchCode ||
            selectedProduct.batchCode;

          return {
            ...row,
            variantId: selectedProduct.variantId,
            variantName: selectedProduct.variantName,
            skuCode: selectedProduct.skuCode,
            batchCode: firstBatch,
            caseFactor: selectedProduct.caseFactor,
            baseUnit: selectedProduct.baseUnit,
            rateNPR:
              DEFAULT_RATES_NPR[selectedProduct.variantId] || row.rateNPR,
          };
        }

        return {
          ...row,
          [field]: value,
        };
      })
    );
    setErrorMsg(null);
  };

  // Handle removing a row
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
  const handleGenerateInvoice = () => {
    setErrorMsg(null);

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
        setErrorMsg(`Quantity for "${row.variantName}" must be at least 1 case.`);
        return;
      }
    }

    setIsSubmitting(true);

    // 1. Deduct stock from MOCK_DISTRIBUTOR_GODOWN_STOCK
    lines.forEach((line) => {
      const stockItem = MOCK_DISTRIBUTOR_GODOWN_STOCK.find(
        (s) => s.variantId === line.variantId
      );
      if (stockItem) {
        stockItem.cases = Math.max(0, stockItem.cases - line.cases);
        stockItem.quantityBase = stockItem.cases * stockItem.caseFactor;
        if (stockItem.cases === 0) {
          stockItem.status = "out_of_stock";
        } else if (stockItem.cases <= stockItem.reorderLevelCases) {
          stockItem.status = "low_stock";
        }
      }
    });

    // 2. Create SecondaryInvoice
    const invoiceLines: SecondaryInvoiceLine[] = lines.map((l) => ({
      Variant_ID: l.variantId,
      Variant_Name: l.variantName,
      SKU_Code: l.skuCode,
      Batch_Code: l.batchCode,
      Cases: l.cases,
      Base_Qty: l.cases * l.caseFactor,
      Unit_Price_NPR: l.rateNPR,
      Line_Total_NPR: l.cases * l.rateNPR,
    }));

    const newInvoice: SecondaryInvoice = {
      Invoice_ID: `sinv-${Date.now().toString().slice(-4)}`,
      Invoice_No: nextInvoiceNo,
      Invoice_Date: invoiceDate,
      Retailer_ID: selectedRetailerId || "ret-custom",
      Retailer_Name: storeName,
      Retailer_Code: retailerCode || "RET-WALK",
      Beat: routeBeat || "Central Beat",
      Total_Cases: lines.reduce((s, l) => s + (Number(l.cases) || 0), 0),
      SKU_Count: lines.length,
      Total_Amount_NPR: grandTotal,
      Status: "invoiced",
      Lines: invoiceLines,
    };

    MOCK_SECONDARY_INVOICES.unshift(newInvoice);

    // 3. Mark prefilled field order as billed if applicable
    if (orderReference) {
      const order = MOCK_FIELD_RETAILER_ORDERS.find(
        (o) =>
          o.orderNumber.toLowerCase() === orderReference.toLowerCase() ||
          o.id.toLowerCase() === orderReference.toLowerCase()
      );
      if (order) {
        order.status = "billed";
      }
    }

    // 4. Redirect to Sales page
    router.push(
      `/distributor/sales?created=${encodeURIComponent(
        newInvoice.Invoice_No
      )}&retailer=${encodeURIComponent(
        newInvoice.Retailer_Name
      )}&cases=${newInvoice.Total_Cases}`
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
              Teku Godown FMCG Outbound Dispatch &bull; Secondary Invoicing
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
          <Badge variant="Draft">Pending Billing</Badge>
        </div>
      )}

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2 no-print">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Split Screen Grid (Desktop 50/50 when preview open, 100% full width when collapsed) */}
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
                WH-DWH-01 (Teku Godown)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Invoice No (Read-only, auto-generated) */}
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
                <Input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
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
                  placeholder="e.g. RO-2026-101"
                  value={orderReference}
                  onChange={(e) => setOrderReference(e.target.value)}
                  className="h-8 text-xs font-mono bg-white border-slate-200 placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: RETAILER DETAILS SECTION (CRUCIAL) */}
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
              {/* Store Name */}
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

              {/* PAN/VAT Number */}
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

              {/* Address & Landmark */}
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

              {/* Phone Number */}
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

          {/* SECTION 3: PRODUCT LINE ITEMS SECTION (TABLE FORMAT) */}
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

            {/* Line Items Table */}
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
                        No product rows added. Click "+ Add Product Row" below.
                      </td>
                    </tr>
                  ) : (
                    lines.map((row) => {
                      const availableBatches =
                        TEKU_GODOWN_BATCHES[row.variantId] || [];
                      const lineAmount =
                        (Number(row.cases) || 0) * (Number(row.rateNPR) || 0);

                      return (
                        <tr
                          key={row.id}
                          className="hover:bg-slate-50/60 transition-colors"
                        >
                          {/* Product SKU Dropdown */}
                          <td className="py-1.5 px-2">
                            <select
                              value={row.variantId}
                              onChange={(e) =>
                                handleUpdateRow(
                                  row.id,
                                  "variantId",
                                  e.target.value
                                )
                              }
                              className="w-full h-8 px-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                            >
                              {godownCatalog.map((p) => (
                                <option
                                  key={p.variantId}
                                  value={p.variantId}
                                  disabled={p.cases <= 0}
                                >
                                  {p.variantName} ({p.skuCode})
                                  {p.cases <= 0 ? " — Out of Stock" : ""}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Batch Dropdown */}
                          <td className="py-1.5 px-2">
                            <select
                              value={row.batchCode}
                              onChange={(e) =>
                                handleUpdateRow(
                                  row.id,
                                  "batchCode",
                                  e.target.value
                                )
                              }
                              className="w-full h-8 px-2 text-xs font-mono bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                            >
                              {availableBatches.map((b) => (
                                <option key={b.batchCode} value={b.batchCode}>
                                  {b.batchCode} ({b.cases} cs)
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Qty (Cases) */}
                          <td className="py-1.5 px-1.5 text-right">
                            <input
                              type="number"
                              min={1}
                              value={row.cases}
                              onChange={(e) =>
                                handleUpdateRow(
                                  row.id,
                                  "cases",
                                  parseInt(e.target.value, 10) || 0
                                )
                              }
                              className="w-full h-8 px-2 text-right text-xs font-semibold tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900"
                            />
                          </td>

                          {/* Rate (NPR) */}
                          <td className="py-1.5 px-1.5 text-right">
                            <input
                              type="number"
                              min={0}
                              value={row.rateNPR}
                              onChange={(e) =>
                                handleUpdateRow(
                                  row.id,
                                  "rateNPR",
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              className="w-full h-8 px-2 text-right text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900"
                            />
                          </td>

                          {/* Amount (Read-only) */}
                          <td className="py-1.5 px-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {lineAmount.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>

                          {/* Trash Icon */}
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

            {/* + Add Product Row Button */}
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
              {/* Remarks / Delivery Notes (Textarea) */}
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

              {/* Summary Box: Simple white background, gray borders */}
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

            {/* Scale-to-Fit A4 Paper Container with Click-to-Enlarge and No Overflow */}
            <div className={isEnlargedPreviewOpen ? "print:hidden" : ""}>
              <ScaledA4Preview
                baseWidth={750}
                onClick={() => setIsEnlargedPreviewOpen(true)}
              >
                <A4TaxInvoice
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

      {/* Enlarged Modal / Lightbox Overlay for Full-Size A4 Invoice */}
      {isEnlargedPreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center animate-in fade-in duration-200"
          onClick={() => setIsEnlargedPreviewOpen(false)}
        >
          {/* Top Control Bar (Never overlaps the document when scrolled) */}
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

          {/* Scrollable Document Area */}
          <div
            className="w-full flex-1 overflow-y-auto px-4 py-2 flex justify-center items-start"
            onClick={() => setIsEnlargedPreviewOpen(false)}
          >
            <div
              className="shadow-2xl rounded-xs ring-1 ring-black/10 my-2 pb-10"
              onClick={(e) => e.stopPropagation()}
            >
              <A4TaxInvoice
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

      {/* Hidden print container if preview was collapsed and user clicks Export */}
      {!showPreview && !isEnlargedPreviewOpen && (
        <div className="hidden print:block">
          <A4TaxInvoice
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

export default function CreateNewInvoicePage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-xs text-slate-500">
          Loading invoice data entry form...
        </div>
      }
    >
      <CreateInvoiceInner />
    </Suspense>
  );
}
