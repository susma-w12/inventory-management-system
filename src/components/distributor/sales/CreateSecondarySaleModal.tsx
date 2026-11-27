"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Plus,
  Trash2,
  Receipt,
  AlertCircle,
  Search,
  ChevronsUpDown,
  Check,
  Store,
  MapPin,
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
import { cn } from "@/lib/utils";
import { MOCK_RETAILERS, MOCK_DISTRIBUTOR_GODOWN_STOCK } from "@/lib/mockData";
import { SecondaryInvoice, SecondaryInvoiceLine } from "@/types";

interface CreateSecondarySaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitSale: (newInvoice: SecondaryInvoice) => void;
  nextInvoiceSequence?: number;
}

interface SaleFormLine {
  variantId: string;
  cases: number;
}

const UNIT_PRICES_NPR: Record<string, number> = {
  "var-001": 720,
  "var-005": 1080,
  "var-003": 5400,
  "var-006": 2800,
  "var-009": 8400,
};

export function CreateSecondarySaleModal({
  isOpen,
  onClose,
  onSubmitSale,
  nextInvoiceSequence = 345,
}: CreateSecondarySaleModalProps) {
  const activeRetailers = useMemo(
    () => MOCK_RETAILERS.filter((r) => r.Status !== "inactive"),
    []
  );

  const availableStock = useMemo(
    () => MOCK_DISTRIBUTOR_GODOWN_STOCK.filter((s) => s.cases > 0),
    []
  );

  const [selectedRetailerId, setSelectedRetailerId] = useState<string>(
    activeRetailers[0]?.Retailer_ID || "ret-001"
  );
  const [invoiceDate, setInvoiceDate] = useState<string>("2026-11-25");
  const [lines, setLines] = useState<SaleFormLine[]>([
    { variantId: availableStock[0]?.variantId || "var-001", cases: 2 },
  ]);
  const [error, setError] = useState("");

  // Searchable Retailer Combobox state
  const [retailerComboOpen, setRetailerComboOpen] = useState(false);
  const [retailerQuery, setRetailerQuery] = useState("");
  const comboContainerRef = useRef<HTMLDivElement>(null);
  const comboSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setRetailerComboOpen(false);
      setRetailerQuery("");
      return;
    }
    setSelectedRetailerId(activeRetailers[0]?.Retailer_ID || "ret-001");
    setInvoiceDate("2026-11-25");
    setLines([
      { variantId: availableStock[0]?.variantId || "var-001", cases: 2 },
    ]);
    setError("");
  }, [isOpen, activeRetailers, availableStock]);

  useEffect(() => {
    if (retailerComboOpen) {
      const t = setTimeout(() => comboSearchRef.current?.focus(), 25);
      return () => clearTimeout(t);
    } else {
      setRetailerQuery("");
    }
  }, [retailerComboOpen]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        comboContainerRef.current &&
        !comboContainerRef.current.contains(e.target as Node)
      ) {
        setRetailerComboOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && retailerComboOpen) {
        e.preventDefault();
        setRetailerComboOpen(false);
      }
    }
    if (retailerComboOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [retailerComboOpen]);

  const filteredRetailers = useMemo(() => {
    if (!retailerQuery.trim()) return activeRetailers;
    const q = retailerQuery.toLowerCase();
    return activeRetailers.filter(
      (r) =>
        r.Name.toLowerCase().includes(q) ||
        r.Code.toLowerCase().includes(q) ||
        (r.Beat || "").toLowerCase().includes(q) ||
        (r.Proprietor || "").toLowerCase().includes(q)
    );
  }, [activeRetailers, retailerQuery]);

  const selectedRetailer =
    activeRetailers.find((r) => r.Retailer_ID === selectedRetailerId) ||
    activeRetailers[0];

  const handleAddLine = () => {
    setError("");
    const nextItem =
      availableStock.find(
        (s) => !lines.some((l) => l.variantId === s.variantId)
      ) || availableStock[0];
    if (!nextItem) {
      setError("No available SKUs remaining in Teku Godown.");
      return;
    }
    setLines((prev) => [...prev, { variantId: nextItem.variantId, cases: 1 }]);
  };

  const handleRemoveLine = (index: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSkuChange = (index: number, variantId: string) => {
    setError("");
    setLines((prev) =>
      prev.map((l, i) => (i === index ? { ...l, variantId, cases: 1 } : l))
    );
  };

  const handleCasesChange = (index: number, casesStr: string) => {
    setError("");
    const cases = parseInt(casesStr, 10) || 0;
    setLines((prev) =>
      prev.map((l, i) => (i === index ? { ...l, cases } : l))
    );
  };

  const processedLines: SecondaryInvoiceLine[] = lines.map((l) => {
    const stock =
      availableStock.find((s) => s.variantId === l.variantId) ||
      availableStock[0];
    const unitPrice = UNIT_PRICES_NPR[stock?.variantId] || 1000;
    return {
      Variant_ID: stock?.variantId || "var-001",
      Variant_Name: stock?.variantName || "Item",
      SKU_Code: stock?.skuCode || "SKU",
      Batch_Code: stock?.batchCode || "BAT-01",
      Cases: l.cases,
      Base_Qty: l.cases * (stock?.caseFactor || 24),
      Unit_Price_NPR: unitPrice,
      Line_Total_NPR: unitPrice * l.cases,
    };
  });

  const totalCases = processedLines.reduce((sum, l) => sum + l.Cases, 0);
  const totalAmountNPR = processedLines.reduce(
    (sum, l) => sum + l.Line_Total_NPR,
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRetailer) {
      setError("Please select a retailer outlet.");
      return;
    }

    for (const line of lines) {
      const stock = availableStock.find((s) => s.variantId === line.variantId);
      if (!stock || line.cases <= 0) {
        setError("Please enter a valid case quantity (at least 1 Case).");
        return;
      }
      if (line.cases > stock.cases) {
        setError(
          `Insufficient stock for ${stock.variantName}. Requested ${line.cases} Cases, but only ${stock.cases} Cases available in Teku Godown.`
        );
        return;
      }
    }

    const invoiceNo = `INV-2026-${String(nextInvoiceSequence).padStart(5, "0")}`;

    const newInvoice: SecondaryInvoice = {
      Invoice_ID: `sinv-${Date.now()}`,
      Invoice_No: invoiceNo,
      Invoice_Date: invoiceDate || "2026-11-25",
      Retailer_ID: selectedRetailer.Retailer_ID,
      Retailer_Name: selectedRetailer.Name,
      Retailer_Code: selectedRetailer.Code,
      Beat: selectedRetailer.Beat || selectedRetailer.Area,
      Total_Cases: totalCases,
      SKU_Count: processedLines.length,
      Total_Amount_NPR: totalAmountNPR,
      Status: "invoiced",
      Lines: processedLines,
    };

    onSubmitSale(newInvoice);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-white border-slate-200 max-w-2xl overflow-visible">
        <DialogHeader className="mb-3">
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
            <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <span>Create Retailer Invoice</span>
          </DialogTitle>
          <DialogDescription>
            Generate an outlet delivery invoice and deduct stock from Teku Godown (WH-DWH-01).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* 2-Column Top Grid: Left = Searchable Retailer Combobox, Right = Route & Invoice Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Column: Searchable Retailer Combobox */}
            <div ref={comboContainerRef} className="space-y-1 relative">
              <label className="block text-xs font-semibold text-slate-700">
                Retailer Outlet <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                role="combobox"
                aria-expanded={retailerComboOpen}
                aria-label="Retailer Outlet"
                onClick={() => setRetailerComboOpen((prev) => !prev)}
                className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg bg-white text-slate-900 flex items-center justify-between hover:border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium truncate">
                    {selectedRetailer
                      ? `${selectedRetailer.Name} (${selectedRetailer.Code})`
                      : "Select retailer..."}
                  </span>
                </span>
                <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-2" />
              </button>

              {retailerComboOpen && (
                <div className="absolute left-0 top-full mt-1.5 z-50 w-full rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden animate-in fade-in duration-100">
                  <div className="p-2 border-b border-slate-100 bg-slate-50/75">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        ref={comboSearchRef}
                        type="text"
                        value={retailerQuery}
                        onChange={(e) => setRetailerQuery(e.target.value)}
                        placeholder="Search store, code, or route..."
                        className="w-full h-8 pl-8 pr-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
                      />
                    </div>
                  </div>

                  <div className="max-h-52 overflow-y-auto py-1 divide-y divide-slate-50">
                    {filteredRetailers.length === 0 ? (
                      <div className="py-4 text-center text-xs text-slate-400">
                        No matching active retailers found.
                      </div>
                    ) : (
                      filteredRetailers.map((r) => {
                        const isSelected = r.Retailer_ID === selectedRetailerId;
                        return (
                          <button
                            key={r.Retailer_ID}
                            type="button"
                            onClick={() => {
                              setSelectedRetailerId(r.Retailer_ID);
                              setRetailerComboOpen(false);
                            }}
                            className={cn(
                              "w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors",
                              isSelected && "bg-slate-50"
                            )}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Check
                                className={cn(
                                  "w-3.5 h-3.5 shrink-0",
                                  isSelected
                                    ? "text-slate-900 opacity-100"
                                    : "opacity-0"
                                )}
                              />
                              <div className="min-w-0">
                                <div className="font-medium text-slate-900 truncate">
                                  {r.Name}
                                </div>
                                <div className="text-[10.5px] text-slate-400 font-mono truncate">
                                  {r.Code} &bull; {r.Beat || r.Area}
                                </div>
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Assigned Route (Read-only) & Invoice Date */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Delivery Route
                </label>
                <div className="h-9 px-2.5 border border-slate-200 rounded-lg bg-slate-50 flex items-center gap-1.5 text-slate-600 truncate">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate text-[11.5px] font-medium">
                    {selectedRetailer?.Beat || selectedRetailer?.Area || "Kathmandu"}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Invoice Date
                </label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Invoice SKUs ({lines.length})
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddLine}
                className="text-xs h-7.5 border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add SKU
              </Button>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
              {lines.map((line, idx) => {
                const currentStock = availableStock.find(
                  (s) => s.variantId === line.variantId
                );
                const unitPrice = UNIT_PRICES_NPR[line.variantId] || 1000;
                return (
                  <div
                    key={idx}
                    className="p-2.5 border border-slate-200 rounded-lg bg-slate-50/50 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                  >
                    <div className="flex-1 min-w-0">
                      <select
                        value={line.variantId}
                        onChange={(e) => handleSkuChange(idx, e.target.value)}
                        className="w-full h-8 text-xs bg-white border border-slate-200 rounded-md px-2 text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
                      >
                        {availableStock.map((s) => (
                          <option key={s.variantId} value={s.variantId}>
                            {s.variantName} ({s.cases} Cs available)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min="1"
                        max={currentStock?.cases || 1}
                        value={line.cases || ""}
                        onChange={(e) => handleCasesChange(idx, e.target.value)}
                        className="w-16 h-8 text-center text-xs font-semibold bg-white border border-slate-200 rounded-md tabular-nums focus:outline-none focus:ring-1 focus:ring-slate-900"
                      />
                      <span className="text-xs text-slate-500">Cases</span>
                    </div>

                    <div className="w-28 text-right font-semibold text-xs text-slate-900 font-mono shrink-0">
                      NPR {(unitPrice * line.cases).toLocaleString()}
                    </div>

                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(idx)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors shrink-0"
                        aria-label="Remove SKU line"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary Strip */}
          <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-600 font-medium">
              Invoice Summary ({totalCases} Cases)
            </span>
            <span className="font-semibold text-slate-900 text-sm tabular-nums">
              NPR {totalAmountNPR.toLocaleString()}
            </span>
          </div>

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <DialogFooter className="pt-3 mt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="border-slate-200 text-xs h-9 px-3.5"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-9 px-4"
            >
              Generate Invoice
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
