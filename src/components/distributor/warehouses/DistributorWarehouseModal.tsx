"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  DistributorWarehouseActionResult,
  DistributorWarehouseItem,
  DistributorWarehouseMutationPayload,
} from "@/lib/distributor/warehouses";

interface DistributorWarehouseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    payload: DistributorWarehouseMutationPayload,
    editingWarehouseId?: string
  ) => Promise<DistributorWarehouseActionResult<DistributorWarehouseItem>>;
  initialWarehouse?: DistributorWarehouseItem | null;
}

export function DistributorWarehouseModal({
  isOpen,
  onClose,
  onSubmit,
  initialWarehouse,
}: DistributorWarehouseModalProps) {
  const [name, setName] = useState(initialWarehouse?.name ?? "");
  const [code, setCode] = useState(
    () =>
      initialWarehouse?.code ?? `GDN-${Math.floor(100 + Math.random() * 900)}`
  );
  const [city, setCity] = useState(initialWarehouse?.city ?? "");
  const [address, setAddress] = useState(initialWarehouse?.address ?? "");
  const [capacity, setCapacity] = useState<number | "">(
    initialWarehouse?.capacityCases ?? 5000
  );
  const [supervisorName, setSupervisorName] = useState(
    initialWarehouse?.supervisorName ?? ""
  );
  const [supervisorContact, setSupervisorContact] = useState(
    initialWarehouse?.supervisorContact ?? ""
  );
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">(
    initialWarehouse?.status === "INACTIVE" ? "INACTIVE" : "ACTIVE"
  );
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("Godown Name is required.");
      return;
    }
    if (!code.trim()) {
      setFormError("Godown Code is required.");
      return;
    }
    if (!city.trim()) {
      setFormError("City is required.");
      return;
    }
    if (!address.trim()) {
      setFormError("Address is required.");
      return;
    }
    if (capacity === "" || Number(capacity) < 1) {
      setFormError("Storage Capacity must be at least 1 case.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSubmit(
        {
          name: name.trim(),
          code: code.trim().toUpperCase(),
          city: city.trim(),
          address: address.trim(),
          capacityCases: Number(capacity),
          supervisorName: supervisorName.trim() || null,
          supervisorContact: supervisorContact.trim() || null,
          status,
        },
        initialWarehouse?.id
      );

      if (!result.ok) {
        setFormError(result.error || "Unable to save godown.");
        return;
      }

      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !open && !isSubmitting && onClose()}
    >
      <DialogContent className="bg-white border-slate-200 sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-slate-900">
            {initialWarehouse
              ? `Edit Godown: ${initialWarehouse.name}`
              : "Add Distributor Godown"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            {initialWarehouse
              ? "Update godown details, storage capacity, supervisor, and operational status."
              : "Register a distributor-owned godown for storing and dispatching inventory."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {formError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Godown Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Pokhara Main Godown"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Godown Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. GDN-PKR-01"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Kathmandu"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operational Status <span className="text-red-500">*</span>
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value === "INACTIVE" ? "INACTIVE" : "ACTIVE")
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Street Address <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Industrial Estate, Ward 10, Pokhara"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Capacity (Cases) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={10000000}
                required
                value={capacity}
                onChange={(e) =>
                  setCapacity(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supervisor Name
              </label>
              <input
                type="text"
                placeholder="e.g. Ramesh Adhikari"
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supervisor Contact
              </label>
              <input
                type="text"
                placeholder="e.g. 9801234567"
                value={supervisorContact}
                onChange={(e) => setSupervisorContact(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              {isSubmitting
                ? "Saving..."
                : initialWarehouse
                  ? "Save Changes"
                  : "Create Godown"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
