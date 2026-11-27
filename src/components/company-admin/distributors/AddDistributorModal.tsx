"use client";

import React, { useState, useEffect } from "react";
import { Distributor, Location } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface AddDistributorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (distributorData: Distributor, linkedWarehouseId?: string) => void;
  initialDistributor?: Distributor | null;
  locations?: Location[];
}

export function AddDistributorModal({
  isOpen,
  onClose,
  onSubmit,
  initialDistributor,
  locations = [],
}: AddDistributorModalProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [territory, setTerritory] = useState("Kathmandu Valley");
  const [panVat, setPanVat] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (initialDistributor && isOpen) {
      setName(initialDistributor.Name);
      setCode(initialDistributor.Code);
      setTerritory(initialDistributor.Territory || "Kathmandu Valley");
      setPanVat(initialDistributor.PAN_VAT);

      if (initialDistributor.Contact.includes("/")) {
        const parts = initialDistributor.Contact.split("/");
        setContactPhone(parts[0]?.trim() || "");
        setContactPerson(parts[1]?.trim() || "");
      } else {
        setContactPerson(initialDistributor.Contact);
        setContactPhone("");
      }

      setEmail(initialDistributor.Email || "");
      setAddress(initialDistributor.Address || "");
      setStatus((initialDistributor.Status as "active" | "inactive") || "active");

      const existingWarehouse = locations.find(
        (l) => l.Distributor_ID === initialDistributor.Distributor_ID
      );
      setWarehouseId(existingWarehouse?.Location_ID || "");
      setFormError("");
    } else if (!initialDistributor && isOpen) {
      setName("");
      setCode(`DIST-${Date.now().toString().slice(-4)}`);
      setTerritory("Kathmandu Valley");
      setPanVat("");
      setContactPerson("");
      setContactPhone("");
      setEmail("");
      setAddress("");
      setWarehouseId("");
      setStatus("active");
      setFormError("");
    }
  }, [initialDistributor, isOpen, locations]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError("Distributor Business Name is required.");
      return;
    }
    if (!code.trim()) {
      setFormError("Partner Code is required.");
      return;
    }
    if (!panVat.trim() || panVat.trim().length < 9) {
      setFormError("A valid 9-digit PAN/VAT registration number is required in Nepal.");
      return;
    }
    if (!contactPerson.trim()) {
      setFormError("Primary Contact Person is required.");
      return;
    }

    const contactCombined = contactPhone.trim()
      ? `${contactPhone.trim()} / ${contactPerson.trim()}`
      : contactPerson.trim();

    const distributorPayload: Distributor = {
      Distributor_ID:
        initialDistributor?.Distributor_ID || `dist-${Date.now().toString().slice(-4)}`,
      Business_ID: "bus-001",
      Code: code.trim().toUpperCase(),
      Name: name.trim(),
      PAN_VAT: panVat.trim(),
      Contact: contactCombined,
      Status: status,
      Territory: territory.trim(),
      Address: address.trim(),
      Email: email.trim(),
    };

    onSubmit(distributorPayload, warehouseId || undefined);
    onClose();
  };

  const distributorWarehouses = locations.filter(
    (l) => l.Type === "distributor_warehouse"
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-white border-slate-200">
        <DialogHeader>
          <DialogTitle>
            {initialDistributor
              ? `Edit Partner: ${initialDistributor.Name}`
              : "Add Distributor Partner"}
          </DialogTitle>
          <DialogDescription>
            {initialDistributor
              ? "Update distributor details, sales territory, and receiving warehouse."
              : "Register an authorized FMCG distribution channel partner."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {formError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {formError}
            </div>
          )}

          {/* Name and Code */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Distributor Business Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Pokhara Trade & Distribution Pvt. Ltd."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Partner Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. PKR-DIST-02"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium uppercase"
              />
            </div>
          </div>

          {/* Territory & PAN/VAT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sales Territory <span className="text-red-500">*</span>
              </label>
              <select
                value={territory}
                onChange={(e) => setTerritory(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              >
                <option value="Kathmandu Valley">Kathmandu Valley</option>
                <option value="Gandaki & Western">Gandaki &amp; Western (Pokhara)</option>
                <option value="Madhesh (Birgunj Hub)">Madhesh (Birgunj Hub)</option>
                <option value="Lumbini & Terai">Lumbini &amp; Terai (Butwal)</option>
                <option value="Koshi (Eastern Hub)">Koshi (Eastern Hub - Itahari/Dharan)</option>
                <option value="Bagmati Outskirts">Bagmati Outskirts (Chitwan/Hetauda)</option>
                <option value="Sudurpashchim">Sudurpashchim (Dhangadhi)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                PAN / VAT Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={9}
                placeholder="9-digit PAN e.g. 301889211"
                value={panVat}
                onChange={(e) => setPanVat(e.target.value.replace(/\D/g, ""))}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>
          </div>

          {/* Contact Person & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Contact Person <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Rajesh Sharma"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                placeholder="+977-9851000000"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Billing Email
              </label>
              <input
                type="email"
                placeholder="orders@partner.np"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>
          </div>

          {/* Linked Warehouse & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Receiving Warehouse
              </label>
              <select
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              >
                <option value="">No warehouse assigned (unlinked)</option>
                {distributorWarehouses.map((wh) => (
                  <option key={wh.Location_ID} value={wh.Location_ID}>
                    {wh.Name} ({wh.Code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Partner Status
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
          </div>

          {/* Address */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Registered Commercial Address
            </label>
            <input
              type="text"
              placeholder="e.g. Ward 4, Industrial Area, Pokhara"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            />
          </div>

          {/* Footer & Actions */}
          <DialogFooter>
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
              {initialDistributor ? "Save Changes" : "Register Partner"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
