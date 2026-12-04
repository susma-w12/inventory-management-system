"use client";

import React from "react";
import { Plus } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import type {
  CatalogProductItem,
  CatalogVariantItem,
} from "@/lib/company-admin/catalog";

interface VariantSheetProps {
  isOpen: boolean;
  onClose: () => void;
  product: CatalogProductItem | null;
  togglingVariantId?: string | null;
  onAddVariant?: (product: CatalogProductItem) => void;
  onEditVariant?: (variant: CatalogVariantItem) => void;
  onToggleVariantStatus?: (variant: CatalogVariantItem) => void;
}

export function VariantSheet({
  isOpen,
  onClose,
  product,
  togglingVariantId = null,
  onAddVariant,
  onEditVariant,
  onToggleVariantStatus,
}: VariantSheetProps) {
  if (!product) return null;

  const variants = product.variants;

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      width="2xl"
      title={
        <div>
          <span className="font-semibold text-base text-slate-900 block">
            {product.name}
          </span>
          <span className="text-[11px] text-slate-500 block font-normal mt-0.5">
            Brand: {product.brand} • Category: {product.categoryName} •{" "}
            {variants.length} {variants.length === 1 ? "SKU" : "SKUs"}
          </span>
        </div>
      }
      action={
        <button
          type="button"
          onClick={() => onAddVariant?.(product)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-2xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Variant
        </button>
      }
    >
      <div className="space-y-5 text-xs">
        <div className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between text-xs bg-white">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Batch Tracking
              </span>
              <span className="font-medium text-slate-800">
                {product.tracksBatch ? "Enabled" : "Disabled"}
              </span>
            </div>
            <div className="h-6 w-px bg-slate-200" />
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Expiry Tracking
              </span>
              <span className="font-medium text-slate-800">
                {product.tracksExpiry ? "Enabled" : "Disabled"}
              </span>
            </div>
          </div>

          <span
            className={`text-xs font-medium ${
              product.status === "ACTIVE"
                ? "text-emerald-700"
                : "text-slate-400"
            }`}
          >
            {product.status === "ACTIVE"
              ? "Active"
              : product.status === "DRAFT"
              ? "Draft"
              : "Discontinued"}
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              SKU Variants ({variants.length})
            </h4>
          </div>

          <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white overflow-hidden">
            {variants.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                No variants registered for this product. Click &quot;+ Add
                Variant&quot; above.
              </div>
            ) : (
              variants.map((variant) => {
                const packaging = variant.units[0];
                const isVarActive = variant.status === "ACTIVE";
                const isToggling = togglingVariantId === variant.id;

                return (
                  <div
                    key={variant.id}
                    className="p-4 space-y-1.5 hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">
                          {variant.variantName}
                        </span>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                            isVarActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {isVarActive ? "Active" : "Discontinued"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => onEditVariant?.(variant)}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded hover:bg-slate-100 transition-colors"
                        >
                          Edit
                        </button>
                        {onToggleVariantStatus && (
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => onToggleVariantStatus(variant)}
                            className={`text-xs font-medium px-2 py-1 rounded transition-colors ${
                              isVarActive
                                ? "text-amber-700 hover:bg-amber-50"
                                : "text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            {isToggling
                              ? "..."
                              : isVarActive
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-500 font-mono">
                      <span>SKU: {variant.skuCode}</span>
                      {variant.barcode && (
                        <>
                          <span className="mx-2 text-slate-300">|</span>
                          <span>Barcode: {variant.barcode}</span>
                        </>
                      )}
                    </div>

                    <div className="text-xs font-medium text-slate-800 flex items-center gap-4">
                      <span>
                        <span className="text-slate-500 font-normal">MRP: </span>
                        {variant.mrp !== null ? `Rs. ${variant.mrp}` : "N/A"}
                      </span>
                      {variant.tradePrice !== null && (
                        <span>
                          <span className="text-slate-500 font-normal">
                            Trade Price:{" "}
                          </span>
                          Rs. {variant.tradePrice}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span>
                        Pack Size: 1 {packaging?.unitName || "Case"} ={" "}
                        {packaging?.factorToBase || 1} {variant.baseUnit}s
                      </span>
                      <span className="text-slate-300">|</span>
                      <span>
                        Shelf Life:{" "}
                        {variant.shelfLifeDays
                          ? `${variant.shelfLifeDays} Days`
                          : "N/A"}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span>
                        Base Unit:{" "}
                        <span className="capitalize">{variant.baseUnit}</span>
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
