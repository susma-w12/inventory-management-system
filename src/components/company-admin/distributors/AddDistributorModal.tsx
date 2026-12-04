"use client";

import React, { useState } from "react";
import { Check, CheckCircle2, Copy, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  NEPAL_PROVINCES,
  isValidEmail,
  isValidNepalPhone,
  isValidPanVat,
} from "@/lib/validations/auth";

export interface PreparedDistributorInvitationInput {
  businessName: string;
  partnerCode: string;
  panVat: string;
  territory: string;
  city: string;
  address: string;
  adminFirstName: string;
  adminLastName: string;
  adminEmail: string;
  adminPhone: string;
}

export type CreateInvitationModalResult =
  | {
      ok: true;
      invitationUrl: string;
      businessName: string;
      adminEmail: string;
    }
  | { ok: false; error: string };

interface AddDistributorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitInvitation: (
    payload: PreparedDistributorInvitationInput
  ) => Promise<CreateInvitationModalResult>;
}

export function AddDistributorModal({
  isOpen,
  onClose,
  onSubmitInvitation,
}: AddDistributorModalProps) {
  const [businessName, setBusinessName] = useState("");
  const [partnerCode, setPartnerCode] = useState("");
  const [panVat, setPanVat] = useState("");
  const [territory, setTerritory] = useState<string>(NEPAL_PROVINCES[2]);
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [adminFirstName, setAdminFirstName] = useState("");
  const [adminLastName, setAdminLastName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<{
    invitationUrl: string;
    businessName: string;
    adminEmail: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const resetForm = () => {
    setBusinessName("");
    setPartnerCode("");
    setPanVat("");
    setTerritory(NEPAL_PROVINCES[2]);
    setCity("");
    setAddress("");
    setAdminFirstName("");
    setAdminLastName("");
    setAdminEmail("");
    setAdminPhone("");
    setFormError("");
    setIsSubmitting(false);
    setCreatedResult(null);
    setCopied(false);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleCopyUrl = async () => {
    if (!createdResult) return;
    try {
      await navigator.clipboard.writeText(createdResult.invitationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS contexts
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!businessName.trim()) {
      setFormError("Distributor business name is required.");
      return;
    }
    if (!partnerCode.trim()) {
      setFormError("Partner code is required.");
      return;
    }
    if (!isValidPanVat(panVat)) {
      setFormError("Enter a valid 9-digit PAN/VAT number.");
      return;
    }
    if (!adminFirstName.trim() || !adminLastName.trim()) {
      setFormError("Distributor administrator first and last name are required.");
      return;
    }
    if (!isValidEmail(adminEmail)) {
      setFormError("Enter a valid distributor administrator email address.");
      return;
    }
    if (!isValidNepalPhone(adminPhone)) {
      setFormError("Enter a valid Nepal phone number (e.g. +977-98XXXXXXXX or 01-XXXXXXX).");
      return;
    }

    setFormError("");
    setIsSubmitting(true);
    try {
      const result = await onSubmitInvitation({
        businessName: businessName.trim(),
        partnerCode: partnerCode.trim().toUpperCase(),
        panVat: panVat.trim(),
        territory: territory.trim(),
        city: city.trim(),
        address: address.trim(),
        adminFirstName: adminFirstName.trim(),
        adminLastName: adminLastName.trim(),
        adminEmail: adminEmail.trim().toLowerCase(),
        adminPhone: adminPhone.trim(),
      });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setCreatedResult({
        invitationUrl: result.invitationUrl,
        businessName: result.businessName,
        adminEmail: result.adminEmail,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="bg-white border-slate-200 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {createdResult ? "Distributor Invitation Created" : "Invite Distributor"}
          </DialogTitle>
          <DialogDescription>
            {createdResult
              ? "Copy and share this one-time invitation link with the distributor administrator. It expires in 7 days."
              : "Create a sponsored distributor invitation with business profile and administrator contact details."}
          </DialogDescription>
        </DialogHeader>

        {createdResult ? (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Invitation generated for {createdResult.businessName}
                </p>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  Recipient: <span className="font-mono">{createdResult.adminEmail}</span>. For security, this raw invitation link is only shown once.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Invitation URL
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={createdResult.invitationUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-800 focus:outline-none"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyUrl}
                  className="shrink-0 gap-1.5"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                size="sm"
                onClick={handleClose}
                className="bg-[#162B4C] hover:bg-[#0F1D33] text-white"
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <>
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-900 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Sponsored Invitation Workflow</p>
                <p className="text-[11px] text-blue-800 mt-0.5">
                  Generates a secure 7-day invitation link for the distributor administrator. No account or temporary password is created until the invitation is accepted.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {formError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {formError}
            </div>
          )}

          {/* Business Details */}
          <div className="space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Distributor Business Details
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pokhara Trade & Distribution Pvt. Ltd."
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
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
                  placeholder="e.g. DIST-PKR-01"
                  value={partnerCode}
                  onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PAN / VAT Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="9 digits (e.g. 601234567)"
                  value={panVat}
                  onChange={(e) => setPanVat(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Territory / Province
                </label>
                <select
                  value={territory}
                  onChange={(e) => setTerritory(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
                >
                  {NEPAL_PROVINCES.map((province) => (
                    <option key={province} value={province}>
                      {province}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City
                </label>
                <input
                  type="text"
                  placeholder="e.g. Pokhara"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Commercial Address
              </label>
              <input
                type="text"
                placeholder="Street, ward, or industrial area"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
              />
            </div>
          </div>

          {/* Distributor Admin Contact */}
          <div className="space-y-3 pt-1 border-t border-slate-100">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 pt-2">
              Distributor Administrator Contact
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh"
                  value={adminFirstName}
                  onChange={(e) => setAdminFirstName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Adhikari"
                  value={adminLastName}
                  onChange={(e) => setAdminLastName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Administrator Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="admin@distributor.com.np"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="+977-98XXXXXXXX"
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="bg-[#162B4C] hover:bg-[#0F1D33] text-white"
            >
              {isSubmitting ? "Creating Invitation..." : "Create Invitation"}
            </Button>
          </DialogFooter>
        </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
