"use client";

import React, { useState, useMemo, useRef } from "react";
import {
  FileSpreadsheet,
  Upload,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Download,
  Check,
  HelpCircle,
  Sparkles,
  Database,
  X,
  FileText,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import type { OpeningStockInput } from "@/types";
import type {
  OpeningStockSkuOption,
  WritableWarehouseOption,
} from "@/lib/company-admin/inventory";

export type ImportType = "catalog" | "inventory";

interface ImportWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: ImportType;
  onSuccess: (count: number, filename: string) => void;
  onImportInventory?: (rows: OpeningStockInput[], filename: string) => void;
  skus?: OpeningStockSkuOption[];
  warehouses?: WritableWarehouseOption[];
}

interface ParsedCsvData {
  headers: string[];
  rows: string[][];
}

interface ValidatedInventoryRow {
  rowNumber: number;
  skuCode: string;
  variantId?: string;
  variantName?: string;
  caseFactor: number;
  locationCode: string;
  locationId?: string;
  locationName?: string;
  rawQty: number;
  cases: number;
  quantityBase: number;
  batchCode: string;
  expiryDate: string;
  status: "valid" | "error";
  errorMessage?: string;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvText(text: string): ParsedCsvData {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = parseCsvLine(lines[0]);
  const rows = lines.slice(1).map(parseCsvLine);
  return { headers, rows };
}

const SAMPLE_INVENTORY_CSV = [
  "SKU_Code,Warehouse_Code,Cases,Batch_No,Expiry_Date",
  "MAG-MAS-70G,WH-CEN-01,80,BAT-2026-IMP1,2027-09-30",
  "MAG-MAS-140G,WH-DEP-01,45,BAT-2026-IMP2,2027-08-15",
  "BRU-INST-50G,WH-CEN-01,60,BAT-2026-IMP3,2027-11-20",
  "BRU-INST-100G,WH-DWH-01,25,BAT-2026-IMP4,2027-10-10",
].join("\n");

const HEADER_ALIASES: Record<string, string[]> = {
  skuCode: ["sku_code", "sku", "sku_id", "item_code", "code"],
  locationCode: ["warehouse_code", "warehouse_node", "warehouse", "location_code", "location", "node"],
  quantity: ["cases", "qty", "quantity", "counted_base_qty", "stock", "opening_stock"],
  batchCode: ["batch_no", "mfg_batch_no", "batch_code", "batch", "lot"],
  expiryDate: ["expiry_date", "expiry", "exp_date", "exp"],
};

function autoMatchHeader(headers: string[], fieldKey: string): string {
  const aliases = HEADER_ALIASES[fieldKey] || [];
  const normalized = headers.map((h) => ({
    raw: h,
    norm: h.toLowerCase().replace(/[\s-]+/g, "_"),
  }));

  for (const alias of aliases) {
    const exact = normalized.find((h) => h.norm === alias);
    if (exact) return exact.raw;
  }
  for (const alias of aliases) {
    const partial = normalized.find((h) => h.norm.includes(alias));
    if (partial) return partial.raw;
  }
  return "";
}

export function ImportWizardModal({
  isOpen,
  onClose,
  type,
  onSuccess,
  onImportInventory,
  skus = [],
  warehouses = [],
}: ImportWizardModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    sizeBytes: number;
  } | null>(null);
  const [parsedCsv, setParsedCsv] = useState<ParsedCsvData | null>(null);
  const [quantityMode, setQuantityMode] = useState<"cases" | "base">("cases");
  const [isProcessing, setIsProcessing] = useState(false);

  // Field mapping state for Step 2
  const [mappings, setMappings] = useState<Record<string, string>>(() => {
    if (type === "catalog") {
      const initialCatalog: Record<string, string> = {
        productName: "Prod_Name",
        brand: "Brand_Group",
        category: "Cat_Group",
        skuCode: "SKU_ID",
        variantName: "Variant_Desc",
        packFactor: "Units_Per_Case",
        mrp: "MRP_NPR",
        tradePrice: "Trade_Price_NPR",
      };
      return initialCatalog;
    }
    const initialInventory: Record<string, string> = {
      skuCode: "",
      locationCode: "",
      quantity: "",
      batchCode: "",
      expiryDate: "",
    };
    return initialInventory;
  });

  const catalogSystemFields = [
    { key: "productName", label: "Product Name", required: true },
    { key: "category", label: "Category", required: true },
    { key: "brand", label: "Brand", required: false },
    { key: "skuCode", label: "SKU Code (Unique)", required: true },
    { key: "variantName", label: "Variant / Pack Name", required: true },
    { key: "packFactor", label: "Units Per Case (Factor)", required: true },
    { key: "mrp", label: "MRP (NPR)", required: false },
    { key: "tradePrice", label: "Trade Price (NPR)", required: true },
  ];

  const inventorySystemFields = [
    { key: "skuCode", label: "SKU Code", required: true },
    { key: "locationCode", label: "Warehouse / Node Code", required: true },
    {
      key: "quantity",
      label: quantityMode === "cases" ? "Opening Stock (Cases)" : "Opening Stock (Base Units)",
      required: true,
    },
    { key: "batchCode", label: "Batch / Lot No.", required: false },
    { key: "expiryDate", label: "Expiry Date (YYYY-MM-DD)", required: false },
  ];

  const systemFields =
    type === "catalog" ? catalogSystemFields : inventorySystemFields;

  const detectedFileHeaders = useMemo(() => {
    if (type === "inventory" && parsedCsv) {
      return [...parsedCsv.headers, "-- Do Not Map --"];
    }
    return [
      "Prod_Name",
      "Brand_Group",
      "Cat_Group",
      "SKU_ID",
      "Variant_Desc",
      "Units_Per_Case",
      "MRP_NPR",
      "Trade_Price_NPR",
      "Barcode_EAN",
      "HSN_Code",
      "-- Do Not Map --",
    ];
  }, [type, parsedCsv]);

  const loadCsvContent = (content: string, fileName: string, sizeBytes: number) => {
    setFileError(null);
    const parsed = parseCsvText(content);

    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      setFileError("The CSV file appears empty or has no data rows.");
      return;
    }

    setParsedCsv(parsed);
    setSelectedFile({ name: fileName, sizeBytes });

    if (type === "inventory") {
      const autoMapped: Record<string, string> = {
        skuCode: autoMatchHeader(parsed.headers, "skuCode") || "-- Do Not Map --",
        locationCode: autoMatchHeader(parsed.headers, "locationCode") || "-- Do Not Map --",
        quantity: autoMatchHeader(parsed.headers, "quantity") || "-- Do Not Map --",
        batchCode: autoMatchHeader(parsed.headers, "batchCode") || "-- Do Not Map --",
        expiryDate: autoMatchHeader(parsed.headers, "expiryDate") || "-- Do Not Map --",
      };
      setMappings(autoMapped);

      // Infer unit mode from matched quantity header
      const qtyHeaderLower = autoMapped.quantity.toLowerCase();
      if (qtyHeaderLower.includes("base") || qtyHeaderLower.includes("unit") || qtyHeaderLower.includes("piece")) {
        setQuantityMode("base");
      } else {
        setQuantityMode("cases");
      }
    }
  };

  const handleFileSelected = async (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "csv" && ext !== "txt") {
      setFileError("Please upload a .csv file (download the blank CSV template below for the exact format).");
      return;
    }
    const text = await file.text();
    loadCsvContent(text, file.name, file.size);
  };

  const handleLoadSample = () => {
    loadCsvContent(
      SAMPLE_INVENTORY_CSV,
      "Sample_Opening_Stock_Import.csv",
      new Blob([SAMPLE_INVENTORY_CSV]).size
    );
  };

  const handleDownloadTemplate = () => {
    const csvContent =
      type === "catalog"
        ? "Prod_Name,Brand_Group,Cat_Group,SKU_ID,Variant_Desc,Units_Per_Case,MRP_NPR,Trade_Price_NPR\nMaggi 2-Minute Noodles,Nestle,Instant Food,MAG-MAS-70G,Maggi Masala 70g,24,30,25"
        : SAMPLE_INVENTORY_CSV;

    const filename =
      type === "catalog"
        ? "FMCG_Products_Variants_Template.csv"
        : "FMCG_Opening_Stock_Template.csv";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Validate parsed inventory rows against live catalog SKUs & writable warehouses
  const validatedInventoryRows: ValidatedInventoryRow[] = useMemo(() => {
    if (type !== "inventory" || !parsedCsv) return [];

    const headerIdx = (colName: string) =>
      colName && colName !== "-- Do Not Map --"
        ? parsedCsv.headers.indexOf(colName)
        : -1;

    const skuIdx = headerIdx(mappings.skuCode);
    const locIdx = headerIdx(mappings.locationCode);
    const qtyIdx = headerIdx(mappings.quantity);
    const batchIdx = headerIdx(mappings.batchCode);
    const expiryIdx = headerIdx(mappings.expiryDate);

    return parsedCsv.rows.map((cells, i) => {
      const rowNumber = i + 2;
      const skuCode = skuIdx >= 0 ? (cells[skuIdx] || "").trim() : "";
      const locationCode = locIdx >= 0 ? (cells[locIdx] || "").trim() : "";
      const rawQtyStr = qtyIdx >= 0 ? (cells[qtyIdx] || "").replace(/,/g, "").trim() : "";
      const rawQty = Number(rawQtyStr);
      const rawBatchCode =
        batchIdx >= 0 && cells[batchIdx]?.trim()
          ? cells[batchIdx].trim().toUpperCase()
          : "";
      const rawExpiryDate =
        expiryIdx >= 0 && cells[expiryIdx]?.trim()
          ? cells[expiryIdx].trim()
          : "";

      const matchedSku = skus.find(
        (s) => s.skuCode.toLowerCase() === skuCode.toLowerCase(),
      );
      const tracksBatch = matchedSku?.tracksBatch ?? false;
      const tracksExpiry = matchedSku?.tracksExpiry ?? false;
      const matchedWarehouse = warehouses.find(
        (w) =>
          w.code.toLowerCase() === locationCode.toLowerCase() ||
          w.id.toLowerCase() === locationCode.toLowerCase() ||
          w.name.toLowerCase() === locationCode.toLowerCase(),
      );
      const caseFactor = matchedSku?.caseFactor || 24;

      const errors: string[] = [];
      if (!skuCode) errors.push("Missing SKU");
      else if (skus.length > 0 && !matchedSku) {
        errors.push(`Unknown SKU "${skuCode}"`);
      }

      if (!locationCode) errors.push("Missing Warehouse");
      else if (warehouses.length > 0 && !matchedWarehouse) {
        errors.push(`Unknown Warehouse "${locationCode}"`);
      }

      if (!rawQtyStr || Number.isNaN(rawQty) || rawQty <= 0) {
        errors.push("Qty must be > 0");
      }

      if (tracksBatch && !rawBatchCode) {
        errors.push("Missing batch (product tracks batches)");
      }
      if (tracksBatch && tracksExpiry && !rawExpiryDate) {
        errors.push("Missing expiry (product tracks expiry)");
      }

      const batchCode = tracksBatch ? rawBatchCode : "";
      const expiryDate = tracksBatch && tracksExpiry ? rawExpiryDate : "";

      const valid = errors.length === 0;
      const cases =
        valid && quantityMode === "cases"
          ? Math.floor(rawQty)
          : valid
          ? Math.floor(rawQty / caseFactor)
          : 0;
      const quantityBase =
        valid && quantityMode === "cases"
          ? Math.floor(rawQty) * caseFactor
          : valid
          ? Math.floor(rawQty)
          : 0;

      return {
        rowNumber,
        skuCode: matchedSku?.skuCode || skuCode || "-",
        variantId: matchedSku?.variantId || skuCode,
        variantName: matchedSku
          ? `${matchedSku.productName} ${matchedSku.variantName}`.trim()
          : skuCode,
        caseFactor,
        locationCode: matchedWarehouse?.code || locationCode || "-",
        locationId: matchedWarehouse?.id || locationCode,
        locationName: matchedWarehouse?.name || locationCode,
        rawQty: Number.isNaN(rawQty) ? 0 : rawQty,
        cases,
        quantityBase,
        batchCode,
        expiryDate,
        status: valid ? "valid" : "error",
        errorMessage: errors.join("; "),
      };
    });
  }, [type, parsedCsv, mappings, quantityMode, skus, warehouses]);

  const validInventoryRows = useMemo(
    () => validatedInventoryRows.filter((r) => r.status === "valid"),
    [validatedInventoryRows]
  );

  const invalidInventoryRows = useMemo(
    () => validatedInventoryRows.filter((r) => r.status === "error"),
    [validatedInventoryRows]
  );

  const totalImportedCases = useMemo(
    () => validInventoryRows.reduce((sum, r) => sum + r.cases, 0),
    [validInventoryRows]
  );

  // Mock preview rows for Catalog mode
  const mockCatalogPreviewData = [
    {
      row: 2,
      sku: "MAG-MAS-70G",
      variant: "Maggi Masala 70g",
      category: "Instant Food",
      factor: 24,
      tp: "Rs. 25",
      status: "valid",
    },
    {
      row: 3,
      sku: "MAG-2X-140G",
      variant: "Maggi Double Pack 140g",
      category: "Instant Food",
      factor: 24,
      tp: "Rs. 46",
      status: "valid",
    },
    {
      row: 4,
      sku: "BRU-POU-50G",
      variant: "Bru Coffee Pouch 50g",
      category: "Beverages",
      factor: 40,
      tp: "Rs. 95",
      status: "valid",
    },
  ];

  const resetAndClose = () => {
    setCurrentStep(1);
    setFileError(null);
    setIsDragging(false);
    if (type === "inventory") {
      setSelectedFile(null);
      setParsedCsv(null);
    }
    onClose();
  };

  const canProceedFromStep1 =
    type === "catalog" ? true : Boolean(parsedCsv && parsedCsv.rows.length > 0);

  const canProceedFromStep2 =
    type === "catalog"
      ? true
      : Boolean(
          mappings.skuCode &&
            mappings.skuCode !== "-- Do Not Map --" &&
            mappings.locationCode &&
            mappings.locationCode !== "-- Do Not Map --" &&
            mappings.quantity &&
            mappings.quantity !== "-- Do Not Map --"
        );

  const handleFinishImport = () => {
    if (type === "inventory") {
      if (validInventoryRows.length === 0) return;
      setIsProcessing(true);
      const inputs: OpeningStockInput[] = validInventoryRows.map((r) => ({
        variantId: r.variantId!,
        skuCode: r.skuCode,
        variantName: r.variantName!,
        locationId: r.locationId!,
        locationName: r.locationName!,
        batchCode: r.batchCode,
        mfgDate: new Date().toISOString().slice(0, 10),
        expiryDate: r.expiryDate,
        cases: r.cases,
        quantityBase: r.quantityBase,
        referenceNo: `CSV-IMP-${Date.now().toString().slice(-4)}`,
        remarks: `Imported from ${selectedFile?.name || "CSV"}`,
      }));

      setTimeout(() => {
        setIsProcessing(false);
        const filename = selectedFile?.name || "opening_stock.csv";
        if (onImportInventory) {
          onImportInventory(inputs, filename);
        } else {
          onSuccess(inputs.length, filename);
        }
        resetAndClose();
      }, 350);
      return;
    }

    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      onSuccess(48, selectedFile?.name || "Himalayan_FMCG_Master_Catalog.csv");
      resetAndClose();
    }, 450);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetAndClose}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-[#162B4C] flex items-center justify-center">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <span className="font-semibold text-slate-900 text-base block leading-tight">
              {type === "catalog"
                ? "Import Products & SKUs"
                : "Import Opening Stock (CSV)"}
            </span>
            <span className="text-xs text-slate-500 font-normal block">
              {type === "catalog"
                ? "Bulk upload master catalog items and pack factors"
                : "Bulk credit warehouse balances from a CSV spreadsheet"}
            </span>
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-xs">
        {/* Step Indicator */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          {[
            { step: 1, label: "Upload CSV" },
            { step: 2, label: "Map Columns" },
            { step: 3, label: "Validate & Import" },
          ].map((item, idx) => {
            const isActive = currentStep === item.step;
            const isCompleted = currentStep > item.step;

            return (
              <div key={item.step} className="flex items-center gap-2 flex-1">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold text-[11px] transition-colors ${
                    isCompleted
                      ? "bg-emerald-600 text-white"
                      : isActive
                      ? "bg-[#162B4C] text-white"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.step}
                </div>
                <span
                  className={`text-xs ${
                    isActive
                      ? "text-slate-900 font-semibold"
                      : isCompleted
                      ? "text-slate-700 font-medium"
                      : "text-slate-400 font-medium"
                  }`}
                >
                  {item.label}
                </span>
                {idx < 2 && (
                  <div className="flex-1 h-px bg-slate-200 mx-2 hidden sm:block" />
                )}
              </div>
            );
          })}
        </div>

        {/* STEP 1: UPLOAD FILE */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelected(file);
                e.target.value = "";
              }}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileSelected(file);
              }}
              className={`border-2 border-dashed rounded-xl p-7 text-center transition-all cursor-pointer group ${
                isDragging
                  ? "border-[#162B4C] bg-slate-50"
                  : "border-slate-300 hover:border-[#162B4C] bg-slate-50/50 hover:bg-slate-50"
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 text-[#162B4C] flex items-center justify-center mx-auto mb-3 shadow-xs">
                <Upload className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-slate-900 text-sm">
                Upload a CSV spreadsheet
              </h4>
              <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
                Drag and drop your <span className="font-mono text-slate-700">.csv</span> file here, or click to browse from your computer.
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 shadow-xs group-hover:border-slate-300">
                  Browse CSV File
                </span>
                {type === "inventory" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLoadSample();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Load Sample Data
                  </button>
                )}
              </div>
            </div>

            {fileError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{fileError}</span>
              </div>
            )}

            {/* Selected File Card */}
            {selectedFile && (
              <div className="p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#162B4C] flex items-center justify-center">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900 block text-xs">
                      {selectedFile.name}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {(selectedFile.sizeBytes / 1024).toFixed(1)} KB &bull;{" "}
                      {parsedCsv ? `${parsedCsv.rows.length} data rows` : "Ready"} &bull;{" "}
                      {parsedCsv ? `${parsedCsv.headers.length} columns detected` : "Master Sheet"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Parsed
                  </span>
                  {type === "inventory" && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setParsedCsv(null);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded"
                      title="Remove file"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Template Download Utility */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-slate-400 shrink-0" />
                Need a template with valid SKU &amp; warehouse codes?
              </span>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="text-[#162B4C] font-semibold hover:underline flex items-center gap-1 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV Template
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: COLUMN MAPPING */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#162B4C] shrink-0" />
                <span>
                  <strong className="text-slate-900">Column Mapping:</strong> Match your CSV columns to the inventory ledger fields.
                </span>
              </span>

              {type === "inventory" && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] text-slate-500 font-medium">Qty Unit:</span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setQuantityMode("cases")}
                      className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors ${
                        quantityMode === "cases"
                          ? "bg-[#162B4C] text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Cases
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuantityMode("base")}
                      className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors ${
                        quantityMode === "base"
                          ? "bg-[#162B4C] text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Base Units
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100 max-h-72 overflow-y-auto">
              <div className="px-3 py-2.5 bg-slate-50 grid grid-cols-2 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <span>Ledger Field</span>
                <span>CSV Column Header</span>
              </div>

              {systemFields.map((field) => (
                <div
                  key={field.key}
                  className="px-3 py-2.5 bg-white grid grid-cols-2 items-center gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div>
                    <span className="font-medium text-slate-900">
                      {field.label}
                    </span>
                    {field.required && (
                      <span className="text-rose-500 ml-1 font-bold">*</span>
                    )}
                  </div>

                  <div>
                    <select
                      value={mappings[field.key] || "-- Do Not Map --"}
                      onChange={(e) =>
                        setMappings({
                          ...mappings,
                          [field.key]: e.target.value,
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
                    >
                      {detectedFileHeaders.map((header) => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 3: VALIDATION & CONFIRM */}
        {currentStep === 3 && (
          <div className="space-y-4">
            {/* Validation Summary */}
            {type === "inventory" ? (
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg">
                  <span className="text-[11px] font-semibold text-emerald-700 uppercase block">
                    Valid Rows
                  </span>
                  <span className="text-lg font-bold text-emerald-900">
                    {validInventoryRows.length}
                  </span>
                </div>

                <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-lg">
                  <span className="text-[11px] font-semibold text-rose-700 uppercase block">
                    Invalid / Skipped
                  </span>
                  <span className="text-lg font-bold text-rose-900">
                    {invalidInventoryRows.length}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                    Total Cases
                  </span>
                  <span className="text-lg font-bold text-slate-900">
                    {totalImportedCases.toLocaleString()}
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg">
                  <span className="text-[11px] font-semibold text-emerald-700 uppercase block">
                    Valid Rows
                  </span>
                  <span className="text-lg font-bold text-emerald-900">48</span>
                </div>
                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg">
                  <span className="text-[11px] font-semibold text-amber-700 uppercase block">
                    Warnings
                  </span>
                  <span className="text-lg font-bold text-amber-900">0</span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                    Batch Size
                  </span>
                  <span className="text-lg font-bold text-slate-900">500</span>
                </div>
              </div>
            )}

            {/* Validation Table Preview */}
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-[11px] flex justify-between items-center">
                <span>
                  {type === "inventory"
                    ? `Parsed Rows (${validatedInventoryRows.length})`
                    : "Data Sample Preview"}
                </span>
                {type === "inventory" && validInventoryRows.length > 0 && (
                  <span className="text-emerald-700 font-semibold">
                    Ready to credit {validInventoryRows.length} stock{" "}
                    {validInventoryRows.length === 1 ? "line" : "lines"}
                  </span>
                )}
              </div>

              <div className="overflow-x-auto max-h-56">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-white text-slate-400 text-[10px] uppercase font-semibold">
                      <th className="py-2 px-3">Row</th>
                      <th className="py-2 px-3">SKU Code</th>
                      {type === "catalog" ? (
                        <>
                          <th className="py-2 px-3">Product &amp; Variant</th>
                          <th className="py-2 px-3">Category</th>
                          <th className="py-2 px-3">Case Factor</th>
                          <th className="py-2 px-3">Trade Price</th>
                        </>
                      ) : (
                        <>
                          <th className="py-2 px-3">Warehouse</th>
                          <th className="py-2 px-3">Stock</th>
                          <th className="py-2 px-3">Batch / Expiry</th>
                        </>
                      )}
                      <th className="py-2 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {type === "inventory"
                      ? validatedInventoryRows.map((row) => (
                          <tr
                            key={row.rowNumber}
                            className="hover:bg-slate-50 text-[11px]"
                          >
                            <td className="py-2 px-3 font-mono text-slate-400">
                              #{row.rowNumber}
                            </td>
                            <td className="py-2 px-3">
                              <span className="font-mono font-semibold text-slate-900 block">
                                {row.skuCode}
                              </span>
                              {row.variantName && (
                                <span className="text-[10px] text-slate-500">
                                  {row.variantName}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-700">
                              {row.locationName || row.locationCode}
                            </td>
                            <td className="py-2 px-3 font-semibold text-slate-900">
                              {row.status === "valid"
                                ? `${row.cases} Cases (${row.quantityBase.toLocaleString()} units)`
                                : `${row.rawQty}`}
                            </td>
                            <td className="py-2 px-3 text-slate-500 font-mono">
                              {row.batchCode} ({row.expiryDate})
                            </td>
                            <td className="py-2 px-3 text-right">
                              {row.status === "valid" ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Valid
                                </span>
                              ) : (
                                <span
                                  title={row.errorMessage}
                                  className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200"
                                >
                                  {row.errorMessage}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      : mockCatalogPreviewData.map((row) => (
                          <tr
                            key={row.row}
                            className="hover:bg-slate-50 text-[11px]"
                          >
                            <td className="py-2 px-3 font-mono text-slate-400">
                              #{row.row}
                            </td>
                            <td className="py-2 px-3 font-mono font-semibold text-slate-900">
                              {row.sku}
                            </td>
                            <td className="py-2 px-3 text-slate-800">
                              {row.variant}
                            </td>
                            <td className="py-2 px-3 text-slate-600">
                              {row.category}
                            </td>
                            <td className="py-2 px-3 text-slate-800 font-medium">
                              1 Cs = {row.factor} pcs
                            </td>
                            <td className="py-2 px-3 font-medium text-slate-900">
                              {row.tp}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Valid
                              </span>
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-1 px-3 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors"
            >
              Cancel
            </button>

            {currentStep < 3 ? (
              <button
                type="button"
                disabled={
                  (currentStep === 1 && !canProceedFromStep1) ||
                  (currentStep === 2 && !canProceedFromStep2)
                }
                onClick={() => setCurrentStep((prev) => (prev + 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#162B4C] text-white rounded-lg hover:bg-[#0F1D33] font-medium shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Continue <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={
                  isProcessing ||
                  (type === "inventory" && validInventoryRows.length === 0)
                }
                onClick={handleFinishImport}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#162B4C] text-white rounded-lg hover:bg-[#0F1D33] font-medium shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {isProcessing ? (
                  <span>Importing...</span>
                ) : type === "inventory" ? (
                  <>
                    <Database className="w-3.5 h-3.5" /> Import{" "}
                    {validInventoryRows.length}{" "}
                    {validInventoryRows.length === 1 ? "Row" : "Rows"}
                  </>
                ) : (
                  <>
                    <Database className="w-3.5 h-3.5" /> Commit 48 Rows
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
