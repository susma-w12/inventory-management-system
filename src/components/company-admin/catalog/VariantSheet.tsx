"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Product, ProductVariant, VariantUnit } from "@/types";
import { Sheet } from "@/components/ui/Sheet";
import {
  MOCK_VARIANTS,
  MOCK_VARIANT_UNITS,
} from "@/lib/mockData";

interface VariantSheetProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  variants?: ProductVariant[];
  variantUnits?: VariantUnit[];
  onAddVariant?: (product: Product) => void;
  onEditVariant?: (variant: ProductVariant) => void;
}

export function VariantSheet({
  isOpen,
  onClose,
  product,
  variants,
  variantUnits,
  onAddVariant,
  onEditVariant,
}: VariantSheetProps) {
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null);

  if (!product) return null;

  const activeVariants = (variants || MOCK_VARIANTS).filter(
    (v) => v.Product_ID === product.Product_ID
  );

  const getVariantUnit = (variantId: string) => {
    return (variantUnits || MOCK_VARIANT_UNITS).find((u) => u.Variant_ID === variantId);
  };

  const handleAddClick = () => {
    if (onAddVariant) {
      onAddVariant(product);
    }
  };

  const handleEditClick = (variant: ProductVariant) => {
    if (onEditVariant) {
      onEditVariant(variant);
    } else {
      setEditingVariant(variant);
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      width="2xl"
      title={
        <div>
          <span className="font-semibold text-base text-slate-900 block">
            {product.Name}
          </span>
          <span className="text-[11px] text-slate-500 block font-normal mt-0.5">
            Brand: {product.Brand} • Category: {product.Category} • {activeVariants.length} SKUs
          </span>
        </div>
      }
      action={
        <button
          type="button"
          onClick={handleAddClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-2xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Variant
        </button>
      }
    >
      <div className="space-y-5 text-xs">
        {/* Parent Tracking Attributes (Clean white box with subtle border, no gray fill, no dots) */}
        <div className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between text-xs bg-white">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">Batch Tracking</span>
              <span className="font-medium text-slate-800">
                {product.Tracks_Batch ? "Enabled" : "Disabled"}
              </span>
            </div>
            <div className="h-6 w-px bg-slate-200" />
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">Expiry Tracking</span>
              <span className="font-medium text-slate-800">
                {product.Tracks_Expiry ? "Enabled" : "Disabled"}
              </span>
            </div>
          </div>

          <span
            className={`text-xs font-medium ${
              product.Status === "active" ? "text-emerald-700" : "text-slate-400"
            }`}
          >
            {product.Status === "active" ? "Active" : "Inactive"}
          </span>
        </div>

        {/* Sellable SKUs List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              SKU Variants ({activeVariants.length})
            </h4>
          </div>

          <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white overflow-hidden">
            {activeVariants.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                No variants registered for this product. Click &quot;+ Add Variant&quot; above.
              </div>
            ) : (
              activeVariants.map((variant) => {
                const packaging = getVariantUnit(variant.Variant_ID);
                const isVarActive = variant.Status === "active";

                return (
                  <div
                    key={variant.Variant_ID}
                    className="p-4 space-y-1.5 hover:bg-slate-50/50 transition-colors"
                  >
                    {/* 1. Title Row: Variant Name + Status Badge + Edit button on right */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">
                          {variant.Variant_Name}
                        </span>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                            isVarActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {isVarActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleEditClick(variant)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded hover:bg-slate-100 transition-colors"
                      >
                        Edit
                      </button>
                    </div>

                    {/* 2. IDs Row: SKU Code | Barcode (in small gray text) */}
                    <div className="text-[11px] text-slate-500 font-mono">
                      <span>SKU: {variant.SKU_Code}</span>
                      {variant.Barcode && (
                        <>
                          <span className="mx-2 text-slate-300">|</span>
                          <span>Barcode: {variant.Barcode}</span>
                        </>
                      )}
                    </div>

                    {/* 3. Pricing Row: MRP */}
                    <div className="text-xs font-medium text-slate-800">
                      <span className="text-slate-500 font-normal">MRP: </span>
                      {variant.MRP ? `Rs. ${variant.MRP}` : "N/A"}
                    </div>

                    {/* 4. Logistics Row: Pack Size (1 Case = X) | Shelf Life (Y Days) | Base Unit (Piece) */}
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span>
                        Pack Size: 1 {packaging?.Unit_Name || "Case"} ={" "}
                        {packaging?.Factor_To_Base || 1} {variant.Base_Unit}s
                      </span>
                      <span className="text-slate-300">|</span>
                      <span>Shelf Life: {variant.Shelf_Life_Days || 365} Days</span>
                      <span className="text-slate-300">|</span>
                      <span>
                        Base Unit: <span className="capitalize">{variant.Base_Unit}</span>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
