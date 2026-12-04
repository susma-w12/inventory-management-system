"use client";

import React, { useState, useEffect } from "react";
import { FolderPlus } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import type {
  CatalogActionResult,
  CatalogCategoryItem,
  CategoryMutationPayload,
} from "@/lib/company-admin/catalog";

interface AddCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    payload: CategoryMutationPayload,
    editingCategoryId?: string
  ) => Promise<CatalogActionResult<CatalogCategoryItem>>;
  initialCategory?: CatalogCategoryItem | null;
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
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const autoCode = (str: string) =>
    str
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 12);

  useEffect(() => {
    if (initialCategory && isOpen) {
      setName(initialCategory.name);
      setCode(initialCategory.code);
      setDescription(initialCategory.description || "");
      setStatus(initialCategory.status === "INACTIVE" ? "INACTIVE" : "ACTIVE");
      setFormError("");
      setIsSubmitting(false);
    } else if (isOpen) {
      setName("");
      setCode("");
      setDescription("");
      setStatus("ACTIVE");
      setFormError("");
      setIsSubmitting(false);
    }
  }, [initialCategory, isOpen]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!initialCategory && (!code || code === autoCode(name))) {
      setCode(autoCode(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("Category Name is required.");
      return;
    }

    const finalCode = (code.trim() || autoCode(name)).toUpperCase();
    if (!finalCode) {
      setFormError("Category Code is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onSubmit(
        {
          name: name.trim(),
          code: finalCode,
          description: description.trim() || null,
          status,
        },
        initialCategory?.id
      );

      if (!res.ok) {
        setFormError(res.error || "Unable to save category.");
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
          <FolderPlus className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            {initialCategory
              ? "Edit Product Category"
              : "Create Product Category"}
          </span>
        </div>
      }
      description="Standardize catalog grouping for reporting and inventory rollups"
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

        {initialCategory && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "ACTIVE" | "INACTIVE")
              }
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        )}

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
              : initialCategory
              ? "Save Changes"
              : "Create Category"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
