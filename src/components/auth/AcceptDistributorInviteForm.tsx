"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";
import type { DistributorInvitationPreview } from "@/lib/auth/distributor-onboarding";
import {
  isValidNepalPhone,
  validatePasswordStrength,
} from "@/lib/validations/auth";

interface AcceptDistributorInviteFormProps {
  token: string;
  preview: DistributorInvitationPreview;
}

export function AcceptDistributorInviteForm({
  token,
  preview,
}: AcceptDistributorInviteFormProps) {
  const router = useRouter();
  const [firstName, setFirstName] = useState(preview.firstName);
  const [lastName, setLastName] = useState(preview.lastName);
  const [phone, setPhone] = useState(preview.phone);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isActivated, setIsActivated] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!firstName.trim() || !lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }

    if (!isValidNepalPhone(phone)) {
      setError("Enter a valid Nepal phone number (e.g. +977-98XXXXXXXX).");
      return;
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      setError(strengthError);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/accept-distributor-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          password,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error || "Failed to activate distributor account.");
        return;
      }

      setIsActivated(true);
      setTimeout(() => {
        router.push(data?.redirectTo || "/login?invited=1");
      }, 1500);
    } catch {
      setError("Network error while activating account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isActivated) {
    return (
      <div className="space-y-4 text-center py-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Distributor Account Activated
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Your organization <span className="font-semibold">{preview.businessName}</span> is now connected to{" "}
            <span className="font-semibold">{preview.companyName}</span>. Redirecting to sign in...
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#162B4C] hover:bg-[#0F1D33] transition-colors"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Invited Business Summary */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2 text-xs">
        <div className="flex items-center gap-2 text-slate-900 font-semibold">
          <Building2 className="w-4 h-4 text-slate-600 shrink-0" />
          <span>{preview.businessName}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
          <div>
            <span className="text-slate-400 block">Sponsoring Company</span>
            <span className="font-medium text-slate-800">{preview.companyName}</span>
          </div>
          <div>
            <span className="text-slate-400 block">PAN / VAT</span>
            <span className="font-mono font-medium text-slate-800">
              {preview.panVat || "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Territory</span>
            <span className="font-medium text-slate-800">
              {[preview.city, preview.territory].filter(Boolean).join(", ") || "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Role</span>
            <span className="font-medium text-slate-800">Distributor Admin</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 flex items-start gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Administrator Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              readOnly
              value={preview.email}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 font-medium focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              First Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Last Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Contact Phone <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+977-98XXXXXXXX"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white font-mono text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Create Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, upper, lower, number, symbol"
              className="w-full pl-9 pr-9 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Confirm Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-white bg-[#162B4C] hover:bg-[#0F1D33] transition-colors disabled:opacity-50"
        >
          {isSubmitting
            ? "Activating Distributor Account..."
            : "Accept Invitation & Activate Account"}
        </button>
      </form>
    </div>
  );
}
