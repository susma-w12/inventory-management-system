"use client";

import React, { useState, useEffect } from "react";
import { Boxes } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Product, ProductVariant, VariantUnit } from "@/types";

interface AddVariantModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  initialVariant?: ProductVariant | null;
  initialUnit?: VariantUnit | null;
  onSubmit: (variantData: ProductVariant, unitData: VariantUnit) => void;
}

export function AddVariantModal({
  isOpen,
  onClose,
  product,
  initialVariant,
  initialUnit,
  onSubmit,
}: AddVariantModalProps) {
  const [variantName, setVariantName] = useState("");
  const [skuCode, setSkuCode] = useState("");
  const [barcode, setBarcode] = useState("");
  const [baseUnit, setBaseUnit] = useState("piece");
  const [caseUnitName, setCaseUnitName] = useState("Case");
  const [factorToBase, setFactorToBase] = useState(24);
  const [sizeValue, setSizeValue] = useState<number | "">(70);
  const [sizeUnit, setSizeUnit] = useState("g");
  const [shelfLifeDays, setShelfLifeDays] = useState<number | "">(270);
  const [mrp, setMrp] = useState<number | "">(30);
  const [tradePrice, setTradePrice] = useState<number | "">(25);
  const [status, setStatus] = useState<"active" | "discontinued">("active");

  useEffect(() => {
    if (initialVariant && isOpen) {
      setVariantName(initialVariant.Variant_Name);
      setSkuCode(initialVariant.SKU_Code);
      setBarcode(initialVariant.Barcode || "");
      setBaseUnit(initialVariant.Base_Unit);
      setCaseUnitName(initialUnit?.Unit_Name || "Case");
      setFactorToBase(initialUnit?.Factor_To_Base || 24);
      setSizeValue(initialVariant.Size_Value ?? "");
      setSizeUnit(initialVariant.Size_Unit || "g");
      setShelfLifeDays(initialVariant.Shelf_Life_Days ?? 365);
      setMrp(initialVariant.MRP ?? "");
      setTradePrice(initialVariant.Trade_Price ?? "");
      setStatus((initialVariant.Status as "active" | "discontinued") || "active");
    } else if (!initialVariant && isOpen && product) {
      setVariantName("");
      setSkuCode("");
      setBarcode("");
      setBaseUnit("piece");
      setCaseUnitName("Case");
      setFactorToBase(24);
      setSizeValue(70);
      setSizeUnit("g");
      setShelfLifeDays(270);
      setMrp("");
      setTradePrice("");
      setStatus("active");
    }
  }, [initialVariant, initialUnit, isOpen, product]);

  if (!product) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!variantName.trim() || !skuCode.trim()) return;

    const variantId =
      initialVariant?.Variant_ID || `var-${Date.now().toString().slice(-4)}`;

    const variantPayload: ProductVariant = {
      Variant_ID: variantId,
      Business_ID: "bus-001",
      Product_ID: product.Product_ID,
      SKU_Code: skuCode.trim().toUpperCase(),
      Variant_Name: variantName.trim(),
      Barcode: barcode.trim() || null,
      Base_Unit: baseUnit.trim().toLowerCase(),
      Size_Value: sizeValue !== "" ? Number(sizeValue) : null,
      Size_Unit: sizeUnit.trim(),
      Shelf_Life_Days: shelfLifeDays !== "" ? Number(shelfLifeDays) : null,
      MRP: mrp !== "" ? Number(mrp) : null,
      Trade_Price: tradePrice !== "" ? Number(tradePrice) : null,
      Status: status,
      Created_At: initialVariant?.Created_At || new Date().toISOString(),
    };

    const unitPayload: VariantUnit = {
      Unit_ID: initialUnit?.Unit_ID || `vu-${variantId}-case`,
      Variant_ID: variantId,
      Unit_Name: caseUnitName.trim() || "Case",
      Factor_To_Base: Number(factorToBase) || 1,
    };

    onSubmit(variantPayload, unitPayload);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Boxes className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            {initialVariant ? `Edit Variant: ${initialVariant.Variant_Name}` : "Add SKU Variant"}
          </span>
        </div>
      }
      description={`Product: ${product.Name} (${product.Brand})`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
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
              Base Unit (Inventory Count) <span className="text-red-500">*</span>
            </label>
            <select
              value={baseUnit}
              onChange={(e) => setBaseUnit(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium capitalize"
            >
              <option value="piece">Piece</option>
              <option value="packet">Packet</option>
              <option value="pouch">Pouch</option>
              <option value="bottle">Bottle</option>
              <option value="jar">Jar</option>
              <option value="tin">Tin</option>
              <option value="pack">Pack</option>
            </select>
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
              placeholder="e.g. 30"
              value={mrp}
              onChange={(e) => setMrp(e.target.value === "" ? "" : Number(e.target.value))}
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
              placeholder="e.g. 25"
              value={tradePrice}
              onChange={(e) => setTradePrice(e.target.value === "" ? "" : Number(e.target.value))}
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
              onChange={(e) => setShelfLifeDays(e.target.value === "" ? "" : Number(e.target.value))}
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
            onChange={(e) => setStatus(e.target.value as "active" | "discontinued")}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="active">Active</option>
            <option value="discontinued">Discontinued</option>
          </select>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 bg-[#162B4C] text-white rounded-lg hover:bg-[#0F1D33] font-medium shadow-2xs transition-colors"
          >
            {initialVariant ? "Save Changes" : "Create Variant"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
