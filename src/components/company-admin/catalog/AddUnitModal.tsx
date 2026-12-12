"use client";

import React, { useState } from "react";
import { Ruler } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { formatUnitType } from "@/lib/company-admin/unit-types";
import type {
  CatalogUnitItem,
  UnitActionResult,
  UnitMutationPayload,
} from "@/lib/company-admin/unit-types";
import type { UnitType } from "@/generated/prisma/enums";

interface AddUnitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    payload: UnitMutationPayload,
    editingUnitId?: string
  ) => Promise<UnitActionResult<CatalogUnitItem>>;
  initialUnit?: CatalogUnitItem | null;
}

const UNIT_TYPE_OPTIONS: Array<{ value: UnitType; label: string }> = [
  { value: "COUNT", label: "Count (piece, packet, bottle)" },
  { value: "WEIGHT", label: "Weight (kg, gram)" },
  { value: "VOLUME", label: "Volume (litre, ml)" },
  { value: "LENGTH", label: "Length (metre, cm)" },
];

export function AddUnitModal({
  isOpen,
  onClose,
  onSubmit,
  initialUnit,
}: AddUnitModalProps) {
  const [name, setName] = useState(initialUnit?.name ?? "");
  const [symbol, setSymbol] = useState(initialUnit?.symbol ?? "");
  const [type, setType] = useState<UnitType>(initialUnit?.type ?? "COUNT");
  const [description, setDescription] = useState(
    initialUnit?.description ?? ""
  );
  const [isActive, setIsActive] = useState(initialUnit?.isActive ?? true);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim() || !symbol.trim()) {
      setFormError("Unit Name and Symbol are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onSubmit(
        {
          name: name.trim(),
          symbol: symbol.trim().toLowerCase(),
          type,
          description: description.trim() || null,
          isActive,
        },
        initialUnit?.id
      );

      if (!res.ok) {
        setFormError(res.error || "Unable to save unit.");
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
          <Ruler className="w-5 h-5 text-slate-700" />
          <span className="font-semibold text-slate-900">
            {initialUnit ? "Edit Unit of Measurement" : "Add Unit of Measurement"}
          </span>
        </div>
      }
      description="Units become the Base Unit choices when you create a variant"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {formError && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Unit Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Kilogram, Bottle, Packet"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Symbol <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. kg, btl, pkt"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toLowerCase())}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium lowercase"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Short code shown with stock quantities
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Unit Type
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as UnitType)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            {UNIT_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="text-[10px] text-slate-400 mt-1 block">
            Current grouping: {formatUnitType(type)}
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description
          </label>
          <textarea
            rows={2}
            placeholder="Optional note about how this unit is used..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        {initialUnit && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Status
            </label>
            <select
              value={isActive ? "ACTIVE" : "INACTIVE"}
              onChange={(e) => setIsActive(e.target.value === "ACTIVE")}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            >
              <option value="ACTIVE">Active (available for variants)</option>
              <option value="INACTIVE">Inactive (hidden from variants)</option>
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
              : initialUnit
              ? "Save Changes"
              : "Create Unit"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
