"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import type {
  CompanyManagedWarehouseType,
  CompanyWarehouseItem,
  WarehouseActionResult,
  WarehouseMutationPayload,
} from "@/lib/company-admin/warehouses";

interface AddWarehouseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    payload: WarehouseMutationPayload,
    editingWarehouseId?: string
  ) => Promise<WarehouseActionResult<CompanyWarehouseItem>>;
  initialWarehouse?: CompanyWarehouseItem | null;
}

export function AddWarehouseModal({
  isOpen,
  onClose,
  onSubmit,
  initialWarehouse,
}: AddWarehouseModalProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [warehouseType, setWarehouseType] =
    useState<CompanyManagedWarehouseType>("CENTRAL_WAREHOUSE");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [capacity, setCapacity] = useState<number | "">(25000);
  const [supervisorName, setSupervisorName] = useState("");
  const [supervisorContact, setSupervisorContact] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialWarehouse && isOpen) {
      setName(initialWarehouse.name || "");
      setCode(initialWarehouse.code || "");
      setWarehouseType(
        initialWarehouse.type === "DEPOT" ? "DEPOT" : "CENTRAL_WAREHOUSE"
      );
      setCity(initialWarehouse.city || "");
      setAddress(initialWarehouse.address || "");
      setCapacity(initialWarehouse.capacityCases ?? 25000);
      setSupervisorName(initialWarehouse.supervisorName || "");
      setSupervisorContact(initialWarehouse.supervisorContact || "");
      setStatus(initialWarehouse.status === "INACTIVE" ? "INACTIVE" : "ACTIVE");
      setFormError("");
      setIsSubmitting(false);
    } else if (!initialWarehouse && isOpen) {
      setName("");
      setCode(`WH-CEN-${Math.floor(10 + Math.random() * 90)}`);
      setWarehouseType("CENTRAL_WAREHOUSE");
      setCity("");
      setAddress("");
      setCapacity(25000);
      setSupervisorName("");
      setSupervisorContact("");
      setStatus("ACTIVE");
      setFormError("");
      setIsSubmitting(false);
    }
  }, [initialWarehouse, isOpen]);

  const handleTypeChange = (nextType: CompanyManagedWarehouseType) => {
    setWarehouseType(nextType);
    if (!initialWarehouse) {
      setCode(
        nextType === "CENTRAL_WAREHOUSE"
          ? `WH-CEN-${Math.floor(10 + Math.random() * 90)}`
          : `WH-DEP-${Math.floor(10 + Math.random() * 90)}`
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("Warehouse Name is required.");
      return;
    }
    if (!code.trim()) {
      setFormError("Warehouse Code is required.");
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
          type: warehouseType,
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
        setFormError(result.error || "Unable to save warehouse.");
        return;
      }

      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="bg-white border-slate-200 sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-slate-900">
            {initialWarehouse
              ? `Edit Warehouse: ${initialWarehouse.name}`
              : "Add Warehouse"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            {initialWarehouse
              ? "Update storage facility registry, warehouse type, supervisor, and capacity."
              : "Register an authorized company central warehouse or regional depot."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {formError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {formError}
            </div>
          )}

          {/* Row 1: Warehouse Name & Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Warehouse Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Birgunj Central Warehouse"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Warehouse Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. WH-CEN-01"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium uppercase"
              />
            </div>
          </div>

          {/* Row 2: Warehouse Type & Operational Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Warehouse Type <span className="text-red-500">*</span>
              </label>
              <select
                value={warehouseType}
                onChange={(e) =>
                  handleTypeChange(e.target.value as CompanyManagedWarehouseType)
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              >
                <option value="CENTRAL_WAREHOUSE">Central Warehouse</option>
                <option value="DEPOT">Depot</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operational Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "ACTIVE" | "INACTIVE")
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          {/* Row 3: City & Storage Capacity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Birgunj, Kathmandu, Pokhara"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Storage Capacity (Cases) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                required
                placeholder="e.g. 50000"
                value={capacity}
                onChange={(e) =>
                  setCapacity(e.target.value === "" ? "" : Number(e.target.value))
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>
          </div>

          {/* Row 4: Supervisor Name & Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supervisor Name
              </label>
              <input
                type="text"
                placeholder="e.g. Sanjay Yadav"
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supervisor Phone / Contact
              </label>
              <input
                type="text"
                placeholder="e.g. +977-9845012345"
                value={supervisorContact}
                onChange={(e) => setSupervisorContact(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>
          </div>

          {/* Row 5: Address (Short Address) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Short Address / Landmark <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Dryport Corridor, Sirsiya"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          <DialogFooter className="pt-2">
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
                : initialWarehouse
                ? "Save Changes"
                : "Save Warehouse"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
