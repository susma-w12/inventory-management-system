"use client";

import React, { useState, useMemo } from "react";
import { X, Boxes, AlertCircle, Calendar, Hash, Building2 } from "lucide-react";
import {
  MOCK_VARIANTS,
  MOCK_PRODUCTS,
  MOCK_VARIANT_UNITS,
  MOCK_LOCATIONS,
} from "@/lib/mockData";
import { OpeningStockInput } from "@/types";

interface AddOpeningStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRecordOpeningStock: (data: OpeningStockInput) => void;
}

export function AddOpeningStockModal({
  isOpen,
  onClose,
  onRecordOpeningStock,
}: AddOpeningStockModalProps) {
  // Available SKUs from catalog
  const skus = useMemo(() => {
    return MOCK_VARIANTS.map((v) => {
      const prod = MOCK_PRODUCTS.find((p) => p.Product_ID === v.Product_ID);
      const unit = MOCK_VARIANT_UNITS.find((u) => u.Variant_ID === v.Variant_ID);
      const factor = unit?.Factor_To_Base || 24;
      return {
        variantId: v.Variant_ID,
        skuCode: v.SKU_Code,
        variantName: v.Variant_Name,
        brand: prod?.Brand || "General",
        category: prod?.Category || "FMCG",
        baseUnit: v.Base_Unit,
        caseFactor: factor,
        caseUnitName: unit?.Unit_Name || "Case",
      };
    });
  }, []);

  // Available Locations
  const activeLocations = useMemo(() => {
    return MOCK_LOCATIONS.filter((l) => !l.Is_System);
  }, []);

  // Form states
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    skus[0]?.variantId || "var-001"
  );
  const [selectedLocationId, setSelectedLocationId] = useState<string>(
    activeLocations[0]?.Location_ID || "loc-cen-01"
  );
  const [batchCode, setBatchCode] = useState<string>(
    `BAT-2026-OP${Math.floor(10 + Math.random() * 90)}`
  );
  const [mfgDate, setMfgDate] = useState<string>("2026-10-01");
  const [expiryDate, setExpiryDate] = useState<string>("2027-10-01");
  const [cases, setCases] = useState<string>("50");
  const [referenceNo, setReferenceNo] = useState<string>("OP-BAL-01");
  const [remarks, setRemarks] = useState<string>("Physical opening stock reconciliation");
  const [error, setError] = useState<string>("");

  if (!isOpen) return null;

  const currentSku = skus.find((s) => s.variantId === selectedVariantId) || skus[0];
  const currentLocation =
    activeLocations.find((l) => l.Location_ID === selectedLocationId) || activeLocations[0];

  const parsedCases = parseInt(cases) || 0;
  const calculatedBaseUnits = parsedCases * (currentSku?.caseFactor || 24);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSku) {
      setError("Please select a product SKU.");
      return;
    }
    if (!currentLocation) {
      setError("Please select a warehouse location.");
      return;
    }
    if (!batchCode.trim()) {
      setError("Please provide a batch or lot code.");
      return;
    }
    if (parsedCases <= 0) {
      setError("Please enter a valid opening quantity (at least 1 case).");
      return;
    }

    onRecordOpeningStock({
      variantId: currentSku.variantId,
      skuCode: currentSku.skuCode,
      variantName: currentSku.variantName,
      locationId: currentLocation.Location_ID,
      locationName: currentLocation.Name,
      batchCode: batchCode.trim().toUpperCase(),
      mfgDate,
      expiryDate,
      cases: parsedCases,
      quantityBase: calculatedBaseUnits,
      referenceNo: referenceNo.trim() || "OP-BAL-01",
      remarks: remarks.trim(),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
              <Boxes className="w-4 h-4 text-[#162B4C]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Add Opening Stock</h2>
              <p className="text-xs text-slate-500">
                Initialize warehouse opening balance and batch ledger
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1.5 hover:bg-slate-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Product SKU Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Product SKU *
            </label>
            <select
              value={selectedVariantId}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C] font-medium text-slate-900"
              required
            >
              {skus.map((s) => (
                <option key={s.variantId} value={s.variantId}>
                  {s.variantName} ({s.skuCode}) &bull; {s.brand}
                </option>
              ))}
            </select>
          </div>

          {/* SKU Info Callout */}
          {currentSku && (
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800">{currentSku.variantName}</span>
                <span className="text-slate-400 text-[11px] ml-2">({currentSku.category})</span>
              </div>
              <div className="font-mono text-slate-600 text-[11px]">
                1 {currentSku.caseUnitName} = {currentSku.caseFactor} {currentSku.baseUnit}s
              </div>
            </div>
          )}

          {/* Warehouse / Location Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Destination Warehouse *
            </label>
            <div className="relative">
              <Building2 className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <select
                value={selectedLocationId}
                onChange={(e) => setSelectedLocationId(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C] font-medium text-slate-900"
                required
              >
                {activeLocations.map((l) => (
                  <option key={l.Location_ID} value={l.Location_ID}>
                    {l.Name} ({l.Code} &bull; {l.City})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Batch Code, Mfg Date, Expiry Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Batch / Lot Code *
              </label>
              <div className="relative">
                <Hash className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="e.g. BAT-2026-OP01"
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C] font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mfg Date
              </label>
              <input
                type="date"
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expiry Date *
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
                required
              />
            </div>
          </div>

          {/* Quantity (Cases & Base Units) */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Opening Stock (Cases) *
              </label>
              <input
                type="number"
                min="1"
                placeholder="50"
                value={cases}
                onChange={(e) => setCases(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C] font-semibold text-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Total Base Units
              </label>
              <div className="w-full px-3 py-2 text-xs border border-slate-100 bg-slate-50 rounded-lg font-mono text-slate-700 flex items-center justify-between">
                <span>{calculatedBaseUnits.toLocaleString()}</span>
                <span className="text-[11px] text-slate-400 font-sans">
                  {currentSku?.baseUnit}s
                </span>
              </div>
            </div>
          </div>

          {/* Reference & Remarks */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reference / Ledger No
              </label>
              <input
                type="text"
                placeholder="e.g. OP-BAL-01"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reason / Remarks
              </label>
              <input
                type="text"
                placeholder="e.g. Initial inventory migration"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] rounded-lg transition-colors shadow-xs"
            >
              Record Opening Stock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
