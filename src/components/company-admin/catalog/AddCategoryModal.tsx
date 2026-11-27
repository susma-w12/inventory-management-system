"use client";

import React, { useState, useEffect } from "react";
import { FolderPlus } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Category } from "@/types";

interface AddCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (newCat: Category) => void;
  initialCategory?: Category | null;
}

export function AddCategoryModal({
  isOpen,
  onClose,
  onSubmit,
  initialCategory,
}: AddCategoryModalProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (initialCategory) {
      setName(initialCategory.Name);
      setCode(initialCategory.Code);
      setDescription(initialCategory.Description || "");
    } else {
      setName("");
      setCode("");
      setDescription("");
    }
  }, [initialCategory, isOpen]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!initialCategory && (!code || code === autoCode(name))) {
      setCode(autoCode(val));
    }
  };

  const autoCode = (str: string) => {
    return str
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 12);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newCat: Category = {
      Category_ID: initialCategory?.Category_ID || `cat-${Date.now().toString().slice(-4)}`,
      Business_ID: "bus-001",
      Name: name.trim(),
      Code: code.trim() || autoCode(name),
      Description: description.trim(),
      Status: initialCategory?.Status || "active",
      Product_Count: initialCategory?.Product_Count || 0,
      Created_At: initialCategory?.Created_At || new Date().toISOString(),
    };

    onSubmit(newCat);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <FolderPlus className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            {initialCategory ? "Edit Product Category" : "Create Product Category"}
          </span>
        </div>
      }
      description="Standardize catalog grouping for reporting and inventory rollups"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Category Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Instant Food, Dairy Products, Beverages"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Category Code <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. INST-FOOD, BEV"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium uppercase"
          />
          <span className="text-[10px] text-slate-400 mt-1 block">
            Used as prefix for SKU classification and category rollups
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description
          </label>
          <textarea
            rows={3}
            placeholder="Describe what products belong to this category..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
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
            {initialCategory ? "Save Changes" : "Create Category"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
