"use client";

import React, { useState, useEffect } from "react";
import { Location, Distributor } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface AddWarehouseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (warehouseData: Location) => void;
  initialWarehouse?: Location | null;
  distributors?: Distributor[];
}

export function AddWarehouseModal({
  isOpen,
  onClose,
  onSubmit,
  initialWarehouse,
  distributors = [],
}: AddWarehouseModalProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [operatingEntity, setOperatingEntity] = useState<"company" | "distributor">("company");
  const [selectedDistributorId, setSelectedDistributorId] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [capacity, setCapacity] = useState<number | "">(25000);
  const [supervisorName, setSupervisorName] = useState("");
  const [supervisorContact, setSupervisorContact] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (initialWarehouse && isOpen) {
      setName(initialWarehouse.Name || "");
      setCode(initialWarehouse.Code || "");
      const isDist = Boolean(initialWarehouse.Distributor_ID);
      setOperatingEntity(isDist ? "distributor" : "company");
      setSelectedDistributorId(
        initialWarehouse.Distributor_ID || distributors[0]?.Distributor_ID || ""
      );
      setCity(initialWarehouse.City || "");
      setAddress(initialWarehouse.Address || "");
      setCapacity(initialWarehouse.Capacity_Cases ?? 25000);
      setSupervisorName(initialWarehouse.Supervisor_Name || "");
      setSupervisorContact(initialWarehouse.Supervisor_Contact || "");
      setStatus((initialWarehouse.Status as "active" | "inactive") || "active");
      setFormError("");
    } else if (!initialWarehouse && isOpen) {
      setName("");
      setCode(`WH-CEN-${Math.floor(10 + Math.random() * 90)}`);
      setOperatingEntity("company");
      setSelectedDistributorId(distributors[0]?.Distributor_ID || "");
      setCity("");
      setAddress("");
      setCapacity(25000);
      setSupervisorName("");
      setSupervisorContact("");
      setStatus("active");
      setFormError("");
    }
  }, [initialWarehouse, isOpen, distributors]);

  const handleEntityChange = (entity: "company" | "distributor") => {
    setOperatingEntity(entity);
    if (!initialWarehouse) {
      setCode(
        entity === "company"
          ? `WH-CEN-${Math.floor(10 + Math.random() * 90)}`
          : `WH-DWH-${Math.floor(10 + Math.random() * 90)}`
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
    if (operatingEntity === "distributor" && !selectedDistributorId) {
      setFormError("Please select a distributor partner for distributor-owned warehouses.");
      return;
    }

    const payload: Location = {
      Location_ID:
        initialWarehouse?.Location_ID || `loc-${Date.now().toString().slice(-4)}`,
      Business_ID: initialWarehouse?.Business_ID || "bus-001",
      Distributor_ID: operatingEntity === "distributor" ? selectedDistributorId : null,
      Code: code.trim().toUpperCase(),
      Name: name.trim(),
      Type:
        operatingEntity === "distributor"
          ? "distributor_warehouse"
          : code.includes("DEP")
          ? "depot"
          : "central_warehouse",
      Address: address.trim(),
      Status: status,
      Is_System: false,
      Capacity_Cases: capacity !== "" ? Number(capacity) : 25000,
      City: city.trim(),
      Supervisor_Name: supervisorName.trim() || undefined,
      Supervisor_Contact: supervisorContact.trim() || undefined,
    };

    onSubmit(payload);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-white border-slate-200 sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-slate-900">
            {initialWarehouse ? `Edit Warehouse: ${initialWarehouse.Name}` : "Add Warehouse"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            {initialWarehouse
              ? "Update storage facility registry, operating entity, supervisor, and capacity."
              : "Register an authorized storage facility in the master data facility registry."}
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

          {/* Row 2: Operating Entity & Distributor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operating Entity <span className="text-red-500">*</span>
              </label>
              <select
                value={operatingEntity}
                onChange={(e) =>
                  handleEntityChange(e.target.value as "company" | "distributor")
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              >
                <option value="company">Company-Owned</option>
                <option value="distributor">Distributor-Owned</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Distributor Partner {operatingEntity === "distributor" && <span className="text-red-500">*</span>}
              </label>
              <select
                disabled={operatingEntity !== "distributor"}
                value={selectedDistributorId}
                onChange={(e) => setSelectedDistributorId(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium disabled:bg-slate-50 disabled:text-slate-400"
              >
                <option value="">
                  {operatingEntity === "distributor" ? "Select Distributor" : "Not Applicable (Company)"}
                </option>
                {distributors.map((d) => (
                  <option key={d.Distributor_ID} value={d.Distributor_ID}>
                    {d.Name} ({d.Code})
                  </option>
                ))}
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

          {/* Row 5: Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operational Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Row 6: Address (Short Address) */}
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
              onClick={onClose}
              className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#162B4C] text-white rounded-lg hover:bg-[#0F1D33] font-medium shadow-2xs transition-colors"
            >
              {initialWarehouse ? "Save Changes" : "Save Warehouse"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
