"use client";

import React, { useState, useEffect } from "react";
import { Package } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Product, Category } from "@/types";

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (productData: Product) => void;
  categories: Category[];
  initialProduct?: Product | null;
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
  const [categoryName, setCategoryName] = useState(categories[0]?.Name || "Instant Food");
  const [tracksBatch, setTracksBatch] = useState(true);
  const [tracksExpiry, setTracksExpiry] = useState(true);
  const [status, setStatus] = useState<"active" | "inactive">("active");

  useEffect(() => {
    if (initialProduct && isOpen) {
      setName(initialProduct.Name);
      setBrand(initialProduct.Brand);
      setCategoryName(initialProduct.Category);
      setTracksBatch(initialProduct.Tracks_Batch);
      setTracksExpiry(initialProduct.Tracks_Expiry);
      setStatus((initialProduct.Status as "active" | "inactive") || "active");
    } else if (!initialProduct && isOpen) {
      setName("");
      setBrand("");
      setCategoryName(categories[0]?.Name || "Instant Food");
      setTracksBatch(true);
      setTracksExpiry(true);
      setStatus("active");
    }
  }, [initialProduct, isOpen, categories]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !brand.trim()) return;

    const matchedCat = categories.find((c) => c.Name === categoryName);

    const productPayload: Product = {
      Product_ID: initialProduct?.Product_ID || `prod-${Date.now().toString().slice(-4)}`,
      Business_ID: "bus-001",
      Category_ID: matchedCat?.Category_ID || "cat-001",
      Name: name.trim(),
      Brand: brand.trim(),
      Category: categoryName,
      Tracks_Batch: tracksBatch,
      Tracks_Expiry: tracksExpiry,
      Status: status,
      Created_At: initialProduct?.Created_At || new Date().toISOString(),
    };

    onSubmit(productPayload);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            {initialProduct ? `Edit Product: ${initialProduct.Name}` : "Add Parent Product"}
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
              Product Category <span className="text-red-500">*</span>
            </label>
            <select
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            >
              {categories.map((c) => (
                <option key={c.Category_ID} value={c.Name}>
                  {c.Name}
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
              onChange={(e) => setTracksBatch(e.target.checked)}
              className="rounded border-slate-300 text-[#162B4C] focus:ring-[#162B4C] h-4 w-4"
            />
            <div>
              <span className="font-medium block text-xs">Enable Batch Tracking</span>
              <span className="text-[11px] text-slate-400 block font-normal">
                Enforces batch code assignment when dispatching highway consignments
              </span>
            </div>
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer text-slate-800 hover:text-slate-900">
            <input
              type="checkbox"
              checked={tracksExpiry}
              onChange={(e) => setTracksExpiry(e.target.checked)}
              className="rounded border-slate-300 text-[#162B4C] focus:ring-[#162B4C] h-4 w-4"
            />
            <div>
              <span className="font-medium block text-xs">Enable Expiry Tracking (FEFO)</span>
              <span className="text-[11px] text-slate-400 block font-normal">
                Enforces first-expiry-first-out stock rotation and expiry alerts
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
            onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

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
            {initialProduct ? "Save Changes" : "Create Product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
