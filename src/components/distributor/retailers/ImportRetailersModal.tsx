"use client";

import React, { useState, useRef } from "react";
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  FileText,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Retailer } from "@/types";

interface ParsedRetailerRow {
  name: string;
  proprietor: string;
  phone: string;
  beat: string;
  address: string;
  landmark: string;
  panVat: string;
}

interface ImportRetailersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportRetailers: (newRetailers: Retailer[]) => void;
  nextCodeStartIndex: number;
}

const SAMPLE_BULK_ROWS: ParsedRetailerRow[] = [
  {
    name: "Maharajgunj Metro Mart",
    proprietor: "Suresh Silwal",
    phone: "+977-9851290001",
    beat: "Lazimpat-Maharajgunj",
    address: "Chakrapath South Lane, Maharajgunj",
    landmark: "Opposite Bhatbhateni Maharajgunj Parking Exit",
    panVat: "631098112",
  },
  {
    name: "Patan Durbar Provision",
    proprietor: "Madan Maharjan",
    phone: "+977-9841290002",
    beat: "Patan-Jawalakhel",
    address: "Mangal Bazaar Road, Lalitpur",
    landmark: "Beside Krishna Mandir Gate Corner",
    panVat: "631098113",
  },
  {
    name: "Baneshwor Cash & Carry",
    proprietor: "Pradip Dahal",
    phone: "+977-9851290003",
    beat: "Baneshwor-Koteshwor",
    address: "Mid-Baneshwor Chowk, Kathmandu",
    landmark: "Next to Valley Cold Store Red Shutter",
    panVat: "631098114",
  },
];

function parseCsvText(csvText: string): ParsedRetailerRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  // Detect header line
  const firstLineLower = lines[0].toLowerCase();
  const dataLines =
    firstLineLower.includes("name") || firstLineLower.includes("store")
      ? lines.slice(1)
      : lines;

  return dataLines
    .map((line) => {
      // Split respecting quoted CSV values
      const cols = line
        .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
        .map((col) => col.replace(/^"|"$/g, "").trim());

      return {
        name: cols[0] || "",
        proprietor: cols[1] || "Owner",
        phone: cols[2] || "+977-9800000000",
        beat: cols[3] || "Naxal-Baluwatar",
        address: cols[4] || "Kathmandu",
        landmark: cols[5] || "",
        panVat: cols[6] || "N/A",
      };
    })
    .filter((r) => r.name.length > 0);
}

export function ImportRetailersModal({
  isOpen,
  onClose,
  onImportRetailers,
  nextCodeStartIndex,
}: ImportRetailersModalProps) {
  const [fileName, setFileName] = useState<string>("");
  const [parsedRows, setParsedRows] = useState<ParsedRetailerRow[]>([]);
  const [error, setError] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleReset = () => {
    setFileName("");
    setParsedRows([]);
    setError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a valid .csv file.");
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || "");
      const rows = parseCsvText(content);
      if (rows.length === 0) {
        setError("No valid retailer records found in the uploaded CSV file.");
        setParsedRows([]);
        return;
      }
      setParsedRows(rows);
    };
    reader.onerror = () => {
      setError("Failed to read the CSV file. Please try again.");
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const headers =
      "Store Name,Proprietor,Phone,Route Beat,Address,Landmark / Delivery Notes,PAN VAT";
    const sample1 =
      '"Naxal Kirana Center","Raju Shrestha","+977-9851099111","Naxal-Baluwatar","Naxal Bhagawati Bahal","Opposite Bhagawati Temple Gate","609112233"';
    const sample2 =
      '"Koteshwor Mini Mart","Sarita Rai","+977-9841099222","Baneshwor-Koteshwor","Koteshwor Chowk","100m east toward Balkumari","609112234"';
    const csvContent = `${headers}\n${sample1}\n${sample2}\n`;

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "retailer_onboarding_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleLoadSampleBatch = () => {
    setError("");
    setFileName("kathmandu_route_onboarding_batch.csv");
    setParsedRows(SAMPLE_BULK_ROWS);
  };

  const handleConfirmImport = () => {
    if (parsedRows.length === 0) {
      setError("Upload a CSV file or load the sample batch before importing.");
      return;
    }

    const timestamp = Date.now();
    const created: Retailer[] = parsedRows.map((row, idx) => {
      const codeNum = nextCodeStartIndex + idx;
      const paddedCode = `RET-${String(codeNum).padStart(3, "0")}`;
      return {
        Retailer_ID: `ret-imp-${timestamp}-${idx}`,
        Business_ID: "bus-001",
        Distributor_ID: "dist-001",
        Code: paddedCode,
        Name: row.name,
        Proprietor: row.proprietor,
        Phone: row.phone,
        Beat: row.beat,
        Area: row.beat.split("-")[0] || "Kathmandu",
        Address: row.address,
        Landmark: row.landmark || undefined,
        PAN_VAT: row.panVat || "N/A",
        Total_Orders: 0,
        Created_At: new Date(timestamp - idx * 1000).toISOString(),
        Status: "active",
      };
    });

    onImportRetailers(created);
    handleClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="bg-white border-slate-200 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
            <FileSpreadsheet className="w-4 h-4 text-slate-700" />
            Import Retailers via CSV
          </DialogTitle>
          <DialogDescription>
            Bulk onboard retail shops, assigned routes, tax credentials, and delivery landmarks.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          {/* Upload Dropzone / Selector */}
          <div className="border border-dashed border-slate-300 rounded-xl p-5 bg-slate-50/70 text-center space-y-2.5">
            <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center justify-center mx-auto shadow-2xs">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">
                Upload a CSV file with retailer details
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Columns: Store Name, Proprietor, Phone, Route Beat, Address, Landmark, PAN VAT
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
                id="retailer-csv-upload"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs bg-white border-slate-200 h-8"
              >
                <FileText className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                Choose CSV File
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleLoadSampleBatch}
                className="text-xs text-slate-700 hover:bg-slate-200/60 h-8"
              >
                Load Sample Batch (3 Shops)
              </Button>
            </div>
          </div>

          {/* Template helper */}
          <div className="flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-lg">
            <span className="text-slate-600">
              Need the standard CSV column layout?
            </span>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1 font-semibold text-slate-800 hover:text-slate-950 underline-offset-2 hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              Download Template
            </button>
          </div>

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Parsed Rows Preview */}
          {parsedRows.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {fileName} &mdash; {parsedRows.length} shops ready to import
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-[11px] text-slate-500 hover:text-slate-800 font-medium"
                >
                  Clear
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto overflow-x-auto">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-white border-b border-slate-100 text-slate-500 font-semibold">
                    <tr>
                      <th className="py-2 px-3">Auto Code</th>
                      <th className="py-2 px-3">Store Name</th>
                      <th className="py-2 px-3">Route / Beat</th>
                      <th className="py-2 px-3">Phone</th>
                      <th className="py-2 px-3">Landmark</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 font-mono text-slate-500">
                          RET-{String(nextCodeStartIndex + i).padStart(3, "0")}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          {r.name}
                        </td>
                        <td className="py-2 px-3 text-slate-700">{r.beat}</td>
                        <td className="py-2 px-3 font-mono text-slate-600">
                          {r.phone}
                        </td>
                        <td className="py-2 px-3 text-slate-500 truncate max-w-[160px]">
                          {r.landmark || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            className="border-slate-200 text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={parsedRows.length === 0}
            onClick={handleConfirmImport}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs"
          >
            Import {parsedRows.length > 0 ? `${parsedRows.length} Retailers` : "CSV"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
