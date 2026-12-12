"use client";

import React, { useState, useEffect } from "react";
import { Boxes } from "lucide-react";
import type { VariantStatus } from "@/generated/prisma/enums";
import { Modal } from "@/components/ui/Modal";
import type {
  CatalogActionResult,
  CatalogProductItem,
  CatalogVariantItem,
  VariantMutationPayload,
} from "@/lib/company-admin/catalog";
import type { CatalogUnitItem } from "@/lib/company-admin/unit-types";

interface AddVariantModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: CatalogProductItem | null;
  initialVariant?: CatalogVariantItem | null;
  units?: CatalogUnitItem[];
  onSubmit: (
    payload: VariantMutationPayload,
    editingVariantId?: string
  ) => Promise<CatalogActionResult<CatalogVariantItem>>;
}

export function AddVariantModal({
  isOpen,
  onClose,
  product,
  initialVariant,
  units = [],
  onSubmit,
}: AddVariantModalProps) {
  const activeUnits = units.filter((u) => u.isActive);
  const defaultBaseUnit = activeUnits[0]?.symbol || "piece";

  const [variantName, setVariantName] = useState("");
  const [skuCode, setSkuCode] = useState("");
  const [barcode, setBarcode] = useState("");
  const [baseUnit, setBaseUnit] = useState(defaultBaseUnit);
  const [caseUnitName, setCaseUnitName] = useState("Case");
  const [factorToBase, setFactorToBase] = useState(24);
  const [sizeValue, setSizeValue] = useState<number | "">("");
  const [sizeUnit, setSizeUnit] = useState("g");
  const [shelfLifeDays, setShelfLifeDays] = useState<number | "">(270);
  const [mrp, setMrp] = useState<number | "">("");
  const [tradePrice, setTradePrice] = useState<number | "">("");
  const [status, setStatus] = useState<VariantStatus>("ACTIVE");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialVariant && isOpen) {
      const primaryUnit = initialVariant.units[0];
      setVariantName(initialVariant.variantName);
      setSkuCode(initialVariant.skuCode);
      setBarcode(initialVariant.barcode || "");
      setBaseUnit(initialVariant.baseUnit);
      setCaseUnitName(primaryUnit?.unitName || "Case");
      setFactorToBase(primaryUnit?.factorToBase || 24);
      setSizeValue(initialVariant.sizeValue ?? "");
      setSizeUnit(initialVariant.sizeUnit || "g");
      setShelfLifeDays(initialVariant.shelfLifeDays ?? "");
      setMrp(initialVariant.mrp ?? "");
      setTradePrice(initialVariant.tradePrice ?? "");
      setStatus(initialVariant.status);
      setFormError("");
      setIsSubmitting(false);
    } else if (!initialVariant && isOpen && product) {
      setVariantName("");
      setSkuCode("");
      setBarcode("");
      setBaseUnit(defaultBaseUnit);
      setCaseUnitName("Case");
      setFactorToBase(24);
      setSizeValue("");
      setSizeUnit("g");
      setShelfLifeDays(270);
      setMrp("");
      setTradePrice("");
      setStatus("ACTIVE");
      setFormError("");
      setIsSubmitting(false);
    }
  }, [initialVariant, isOpen, product, defaultBaseUnit]);

  if (!product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!variantName.trim() || !skuCode.trim()) {
      setFormError("Variant Name and SKU Code are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onSubmit(
        {
          productId: product.id,
          variantName: variantName.trim(),
          skuCode: skuCode.trim().toUpperCase(),
          barcode: barcode.trim() || null,
          baseUnit: baseUnit.trim().toLowerCase(),
          caseUnitName: caseUnitName.trim() || "Case",
          factorToBase: Number(factorToBase) || 1,
          sizeValue: sizeValue !== "" ? Number(sizeValue) : null,
          sizeUnit: sizeValue !== "" ? sizeUnit.trim() || null : null,
          shelfLifeDays: shelfLifeDays !== "" ? Number(shelfLifeDays) : null,
          mrp: mrp !== "" ? Number(mrp) : null,
          tradePrice: tradePrice !== "" ? Number(tradePrice) : null,
          status,
        },
        initialVariant?.id
      );

      if (!res.ok) {
        setFormError(res.error || "Unable to save variant.");
        return;
      }

      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title={
        <div className="flex items-center gap-2">
          <Boxes className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            {initialVariant
              ? `Edit Variant: ${initialVariant.variantName}`
              : "Add SKU Variant"}
          </span>
        </div>
      }
      description={`Product: ${product.name} (${product.brand})`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {formError && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
            {formError}
          </div>
        )}

        {/* Name and SKU */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Variant Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Masala 70g, Quick Chicken 75g"
              value={variantName}
              onChange={(e) => setVariantName(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              SKU Code <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. MAG-MAS-70G"
              value={skuCode}
              onChange={(e) => setSkuCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium uppercase"
            />
          </div>
        </div>

        {/* Barcode & Base Unit */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Barcode / EAN (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. 8901058852319"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Base Unit (Inventory Count){" "}
              <span className="text-red-500">*</span>
            </label>
            <select
              value={baseUnit}
              onChange={(e) => setBaseUnit(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium capitalize"
            >
              {activeUnits.map((unit) => (
                <option key={unit.id} value={unit.symbol}>
                  {unit.name} ({unit.symbol})
                </option>
              ))}
              {baseUnit &&
                !activeUnits.some((u) => u.symbol === baseUnit) && (
                  <option value={baseUnit}>{baseUnit} (not active)</option>
                )}
            </select>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Manage this list in the Units of Measurement tab
            </span>
          </div>
        </div>

        {/* Packaging Factor (FMCG Logistics) */}
        <div className="border border-slate-200 rounded-xl p-3.5 space-y-2.5 bg-white">
          <span className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider block">
            FMCG Packaging Hierarchy (Wholesale Cases)
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Outer Pack Unit Name
              </label>
              <input
                type="text"
                value={caseUnitName}
                onChange={(e) => setCaseUnitName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
                placeholder="Case"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Units Per {caseUnitName || "Case"} (Factor) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={factorToBase}
                onChange={(e) => setFactorToBase(Number(e.target.value) || 1)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            Formula: 1 {caseUnitName || "Case"} = {factorToBase} {baseUnit}s
          </p>
        </div>

        {/* Pricing & Shelf Life */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Printed MRP (Rs.)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="e.g. 30"
              value={mrp}
              onChange={(e) =>
                setMrp(e.target.value === "" ? "" : Number(e.target.value))
              }
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Trade Price (Rs.)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="e.g. 25"
              value={tradePrice}
              onChange={(e) =>
                setTradePrice(
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Shelf Life (Days)
            </label>
            <input
              type="number"
              min={1}
              placeholder="e.g. 270"
              value={shelfLifeDays}
              onChange={(e) =>
                setShelfLifeDays(
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Variant Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as VariantStatus)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="ACTIVE">Active (Orderable)</option>
            <option value="DISCONTINUED">Discontinued (Not Orderable)</option>
          </select>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-1.5 bg-[#162B4C] text-white rounded-lg hover:bg-[#0F1D33] font-medium shadow-2xs transition-colors disabled:opacity-60"
          >
            {isSubmitting
              ? "Saving..."
              : initialVariant
              ? "Save Changes"
              : "Create Variant"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
