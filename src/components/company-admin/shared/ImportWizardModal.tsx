"use client";

import React, { useState } from "react";
import {
  FileSpreadsheet,
  Upload,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Download,
  Check,
  HelpCircle,
  Sparkles,
  Layers,
  Database,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";

export type ImportType = "catalog" | "inventory";

interface ImportWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: ImportType;
  onSuccess: (count: number, filename: string) => void;
}

export function ImportWizardModal({
  isOpen,
  onClose,
  type,
  onSuccess,
}: ImportWizardModalProps) {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [selectedFile, setSelectedFile] = useState<string | null>(
    type === "catalog"
      ? "Himalayan_FMCG_Master_Catalog.xlsx"
      : "Central_Depot_Opening_Stock_Nov2026.xlsx"
  );
  const [isProcessing, setIsProcessing] = useState(false);

  // Field mapping state for Step 2
  const [mappings, setMappings] = useState<Record<string, string>>(() => {
    const defaultCatalogMap: Record<string, string> = {
      productName: "Prod_Name",
      brand: "Brand_Group",
      category: "Cat_Group",
      skuCode: "SKU_ID",
      variantName: "Variant_Desc",
      packFactor: "Units_Per_Case",
      mrp: "MRP_NPR",
      tradePrice: "Trade_Price_NPR",
    };

    const defaultInventoryMap: Record<string, string> = {
      skuCode: "SKU_ID",
      locationCode: "Warehouse_Node",
      batchCode: "Mfg_Batch_No",
      quantity: "Counted_Base_Qty",
      expiryDate: "Expiry_Date",
    };

    return type === "catalog" ? defaultCatalogMap : defaultInventoryMap;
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
    { key: "locationCode", label: "Target Warehouse / Node", required: true },
    { key: "quantity", label: "Stock Quantity (Base Units)", required: true },
    { key: "batchCode", label: "Production Batch No.", required: false },
    { key: "expiryDate", label: "Batch Expiry Date", required: false },
  ];

  const systemFields =
    type === "catalog" ? catalogSystemFields : inventorySystemFields;

  const detectedFileHeaders =
    type === "catalog"
      ? [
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
        ]
      : [
          "SKU_ID",
          "Warehouse_Node",
          "Counted_Base_Qty",
          "Mfg_Batch_No",
          "Expiry_Date",
          "Auditor_Notes",
          "-- Do Not Map --",
        ];

  // Mock preview rows for Step 3
  const mockPreviewData =
    type === "catalog"
      ? [
          {
            row: 2,
            sku: "MAG-MAS-70G",
            product: "Maggi 2-Minute Noodles",
            variant: "Maggi Masala 70g",
            category: "Instant Food",
            factor: 24,
            tp: "Rs. 25",
            status: "valid",
          },
          {
            row: 3,
            sku: "MAG-2X-140G",
            product: "Maggi 2-Minute Noodles",
            variant: "Maggi Double Pack 140g",
            category: "Instant Food",
            factor: 24,
            tp: "Rs. 46",
            status: "valid",
          },
          {
            row: 4,
            sku: "BRU-POU-50G",
            product: "Bru Instant Coffee",
            variant: "Bru Coffee Pouch 50g",
            category: "Beverages",
            factor: 40,
            tp: "Rs. 95",
            status: "valid",
          },
          {
            row: 5,
            sku: "BRU-GLD-100G",
            product: "Bru Instant Coffee",
            variant: "Bru Gold Glass Jar 100g",
            category: "Beverages",
            factor: 24,
            tp: "Rs. 320",
            status: "warning",
            note: "New category will be auto-linked",
          },
          {
            row: 6,
            sku: "WAI-CHK-75G",
            product: "Wai Wai Quick Noodles",
            variant: "Wai Wai Chicken 75g",
            category: "Instant Food",
            factor: 30,
            tp: "Rs. 20",
            status: "valid",
          },
        ]
      : [
          {
            row: 2,
            sku: "MAG-MAS-70G",
            warehouse: "Birgunj Central Warehouse",
            batch: "BN-MAG-2601",
            qty: "2,400 Pieces (100 Cases)",
            expiry: "2026-10-10",
            status: "valid",
          },
          {
            row: 3,
            sku: "BRU-POU-50G",
            warehouse: "Kathmandu Regional Depot",
            batch: "BN-BRU-2511",
            qty: "1,200 Pouches (30 Cases)",
            expiry: "2026-12-15",
            status: "valid",
          },
          {
            row: 4,
            sku: "WAI-CHK-75G",
            warehouse: "Birgunj Central Warehouse",
            batch: "BN-WAI-2601",
            qty: "3,000 Pieces (100 Cases)",
            expiry: "2027-01-05",
            status: "valid",
          },
        ];

  const handleFinishImport = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      onSuccess(type === "catalog" ? 48 : 32, selectedFile || "imported_file.xlsx");
      setCurrentStep(1);
      onClose();
    }, 900);
  };

  const handleDownloadTemplate = () => {
    const filename =
      type === "catalog"
        ? "FMCG_Products_Variants_Template.csv"
        : "FMCG_Opening_Stock_Template.csv";
    alert(`Downloading sample template: ${filename}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-gray-900 text-base">
              {type === "catalog"
                ? "Import Products & SKUs (Excel / CSV)"
                : "Import Multi-Node Stock Balances (Excel / CSV)"}
            </span>
            <span className="text-xs text-gray-500 block">
              3-Step Automated Import Wizard (TRD Section 10)
            </span>
          </div>
        </div>
      }
    >
      <div className="space-y-6 text-xs">
        {/* Step Indicator */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          {[
            { step: 1, label: "Upload File" },
            { step: 2, label: "Map Columns" },
            { step: 3, label: "Validate & Confirm" },
          ].map((item, idx) => {
            const isActive = currentStep === item.step;
            const isCompleted = currentStep > item.step;

            return (
              <div key={item.step} className="flex items-center gap-2 flex-1">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
                    isCompleted
                      ? "bg-emerald-600 text-white"
                      : isActive
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300 ring-2 ring-emerald-500/20"
                      : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.step}
                </div>
                <span
                  className={`font-semibold text-xs ${
                    isActive
                      ? "text-emerald-950 font-bold"
                      : isCompleted
                      ? "text-gray-700"
                      : "text-gray-400"
                  }`}
                >
                  {item.label}
                </span>
                {idx < 2 && (
                  <div className="flex-1 h-0.5 bg-gray-200 mx-2 hidden sm:block" />
                )}
              </div>
            );
          })}
        </div>

        {/* STEP 1: UPLOAD FILE */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 hover:border-emerald-500 rounded-2xl p-8 text-center bg-gray-50/50 hover:bg-emerald-50/20 transition-all cursor-pointer group">
              <div className="w-12 h-12 rounded-2xl bg-white shadow-xs border border-gray-200 text-emerald-600 flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition-transform">
                <Upload className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-gray-900 text-sm">
                Choose an Excel or CSV spreadsheet
              </h4>
              <p className="text-gray-500 text-xs mt-1 max-w-sm mx-auto">
                Drag and drop your <span className="font-mono">.xlsx</span>,{" "}
                <span className="font-mono">.xls</span>, or{" "}
                <span className="font-mono">.csv</span> file here, or browse files.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white border border-gray-300 text-gray-700 shadow-xs">
                Browse System Files
              </div>
            </div>

            {/* Selected File Card */}
            {selectedFile && (
              <div className="p-3.5 bg-white border border-gray-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-gray-900 block text-xs">
                      {selectedFile}
                    </span>
                    <span className="text-[11px] text-gray-500">
                      245 KB • 48 Rows Detected • Sheet: &quot;Master_Data&quot;
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                  Ready to Parse
                </span>
              </div>
            )}

            {/* Template Download Utility */}
            <div className="p-3 bg-slate-50 border border-gray-200 rounded-xl flex items-center justify-between text-xs text-gray-600">
              <span className="flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-gray-400" />
                Need our standard format with sample packaging factors?
              </span>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="text-emerald-700 font-semibold hover:underline flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                Download Blank Template
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: COLUMN MAPPING */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 flex items-center justify-between text-xs text-emerald-900">
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <strong>Smart Header Recognition:</strong> Auto-matched 8 out of 8
                fields based on common Nepal FMCG distributor ERP conventions.
              </span>
            </div>

            <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100 max-h-72 overflow-y-auto">
              <div className="p-3 bg-gray-50/80 grid grid-cols-2 text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                <span>System Standard Attribute</span>
                <span>Detected Excel / CSV Column Header</span>
              </div>

              {systemFields.map((field) => (
                <div
                  key={field.key}
                  className="p-3 bg-white grid grid-cols-2 items-center gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div>
                    <span className="font-semibold text-gray-900">
                      {field.label}
                    </span>
                    {field.required && (
                      <span className="text-red-500 ml-1 font-bold">*</span>
                    )}
                  </div>

                  <div>
                    <select
                      value={mappings[field.key] || ""}
                      onChange={(e) =>
                        setMappings({
                          ...mappings,
                          [field.key]: e.target.value,
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-mono focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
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
            {/* Validation Banner */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <span className="text-[11px] font-semibold text-emerald-800 uppercase block">
                  Valid Rows
                </span>
                <span className="text-xl font-bold text-emerald-950">47</span>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <span className="text-[11px] font-semibold text-amber-800 uppercase block">
                  Warnings
                </span>
                <span className="text-xl font-bold text-amber-950">1</span>
              </div>

              <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl">
                <span className="text-[11px] font-semibold text-gray-600 uppercase block">
                  Batch Chunk Size
                </span>
                <span className="text-xl font-bold text-gray-900">500</span>
              </div>
            </div>

            {/* Validation Table Preview */}
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="p-2.5 bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold text-[11px] flex justify-between">
                <span>Data Sample Preview (First 5 Rows)</span>
                <span className="text-emerald-700 font-bold">100% Importable</span>
              </div>

              <div className="overflow-x-auto max-h-52">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-white text-gray-400 text-[10px] uppercase font-semibold">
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
                          <th className="py-2 px-3">Warehouse Node</th>
                          <th className="py-2 px-3">Counted Stock</th>
                          <th className="py-2 px-3">Batch / Expiry</th>
                        </>
                      )}
                      <th className="py-2 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {mockPreviewData.map((row: any) => (
                      <tr key={row.row} className="hover:bg-slate-50 text-[11px]">
                        <td className="py-2 px-3 font-mono text-gray-400">
                          #{row.row}
                        </td>
                        <td className="py-2 px-3 font-mono font-semibold text-gray-900">
                          {row.sku}
                        </td>
                        {type === "catalog" ? (
                          <>
                            <td className="py-2 px-3 text-gray-800">
                              {row.variant}
                            </td>
                            <td className="py-2 px-3 text-gray-600">
                              {row.category}
                            </td>
                            <td className="py-2 px-3 text-gray-800 font-medium">
                              1 Cs = {row.factor} pcs
                            </td>
                            <td className="py-2 px-3 font-medium text-gray-900">
                              {row.tp}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="py-2 px-3 text-gray-700">
                              {row.warehouse}
                            </td>
                            <td className="py-2 px-3 font-bold text-gray-900">
                              {row.qty}
                            </td>
                            <td className="py-2 px-3 text-gray-500">
                              {row.batch} ({row.expiry})
                            </td>
                          </>
                        )}
                        <td className="py-2 px-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                              row.status === "valid"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {row.status === "valid" ? "Valid" : "Notice"}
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
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => (prev - 1) as any)}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 font-semibold"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 font-semibold"
            >
              Cancel
            </button>

            {currentStep < 3 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => (prev + 1) as any)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-semibold shadow-xs"
              >
                Continue <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleFinishImport}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-semibold shadow-xs disabled:opacity-50"
              >
                {isProcessing ? (
                  <span>Processing Batches...</span>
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
