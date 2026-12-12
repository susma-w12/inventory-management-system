"use client";

import React, { useState, useEffect } from "react";
import { Package } from "lucide-react";
import type { ProductStatus } from "@/generated/prisma/enums";
import { Modal } from "@/components/ui/Modal";
import type {
  CatalogActionResult,
  CatalogCategoryItem,
  CatalogProductItem,
  ProductMutationPayload,
} from "@/lib/company-admin/catalog";

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    payload: ProductMutationPayload,
    editingProductId?: string
  ) => Promise<CatalogActionResult<CatalogProductItem>>;
  categories: CatalogCategoryItem[];
  initialProduct?: CatalogProductItem | null;
}

export function AddProductModal({
  isOpen,
  onClose,
  onSubmit,
  categories,
  initialProduct,
}: AddProductModalProps) {
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [tracksBatch, setTracksBatch] = useState(true);
  const [tracksExpiry, setTracksExpiry] = useState(true);
  const [status, setStatus] = useState<ProductStatus>("ACTIVE");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialProduct && isOpen) {
      setName(initialProduct.name);
      setBrand(initialProduct.brand);
      setCategoryId(initialProduct.categoryId || "");
      setTracksBatch(initialProduct.tracksBatch);
      setTracksExpiry(initialProduct.tracksExpiry);
      setStatus(initialProduct.status);
      setFormError("");
      setIsSubmitting(false);
    } else if (!initialProduct && isOpen) {
      setName("");
      setBrand("");
      setCategoryId(categories[0]?.id || "");
      setTracksBatch(true);
      setTracksExpiry(true);
      setStatus("ACTIVE");
      setFormError("");
      setIsSubmitting(false);
    }
  }, [initialProduct, isOpen, categories]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim() || !brand.trim()) {
      setFormError("Product Name and Brand are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onSubmit(
        {
          name: name.trim(),
          brand: brand.trim(),
          categoryId: categoryId || null,
          tracksBatch,
          tracksExpiry,
          status,
        },
        initialProduct?.id
      );

      if (!res.ok) {
        setFormError(res.error || "Unable to save product.");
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
          <Package className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            {initialProduct
              ? `Edit Product: ${initialProduct.name}`
              : "Add Parent Product"}
          </span>
        </div>
      }
      description={
        initialProduct
          ? "Update product brand, category taxonomy, and master tracking rules"
          : "Register a parent product umbrella for FMCG packaging variants"
      }
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {formError && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Product Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Maggi 2-Minute Noodles, Wai Wai Quick"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Brand / Manufacturer <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Nestlé, CG Foods"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Product Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            >
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Master Tracking Policies */}
        <div className="border border-slate-200 rounded-xl p-3.5 space-y-2.5 bg-white">
          <span className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider block">
            Warehouse Tracking Attributes
          </span>

          <label className="flex items-center gap-2.5 cursor-pointer text-slate-800 hover:text-slate-900">
            <input
              type="checkbox"
              checked={tracksBatch}
              onChange={(e) => {
                const checked = e.target.checked;
                setTracksBatch(checked);
                if (!checked) setTracksExpiry(false);
              }}
              className="rounded border-slate-300 text-[#162B4C] focus:ring-[#162B4C] h-4 w-4"
            />
            <div>
              <span className="font-medium block text-xs">
                Enable Batch Tracking
              </span>
              <span className="text-[11px] text-slate-400 block font-normal">
                Enforces batch code assignment when receiving or adjusting stock
              </span>
            </div>
          </label>

          <label
            className={`flex items-center gap-2.5 text-slate-800 ${
              tracksBatch ? "cursor-pointer hover:text-slate-900" : "opacity-50 cursor-not-allowed"
            }`}
          >
            <input
              type="checkbox"
              checked={tracksBatch && tracksExpiry}
              disabled={!tracksBatch}
              onChange={(e) => setTracksExpiry(e.target.checked)}
              className="rounded border-slate-300 text-[#162B4C] focus:ring-[#162B4C] h-4 w-4 disabled:cursor-not-allowed"
            />
            <div>
              <span className="font-medium block text-xs">
                Enable Expiry Tracking (FEFO)
              </span>
              <span className="text-[11px] text-slate-400 block font-normal">
                {tracksBatch
                  ? "Enforces first-expiry-first-out stock rotation and expiry alerts"
                  : "Requires batch tracking to be enabled first"}
              </span>
            </div>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Product Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ProductStatus)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="ACTIVE">Active (Visible &amp; Orderable)</option>
            <option value="DRAFT">Draft (Hidden from Distributors)</option>
            <option value="DISCONTINUED">Discontinued (Not Orderable)</option>
          </select>
        </div>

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
              : initialProduct
              ? "Save Changes"
              : "Create Product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
