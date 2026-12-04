"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
} from "lucide-react";
import type { SalesmanPortalProfileData } from "@/lib/salesman/profile";
import { validatePasswordStrength } from "@/lib/validations/auth";

interface SalesmanProfileClientProps {
  profile: SalesmanPortalProfileData;
}

export function SalesmanProfileClient({ profile }: SalesmanProfileClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Password Change State
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [isUpdatingPw, setIsUpdatingPw] = useState(false);

  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword) {
      setPwError("Current password is required.");
      return;
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      setPwError(strengthError);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPwError("New passwords do not match.");
      return;
    }

    setIsUpdatingPw(true);
    try {
      const response = await fetch("/api/salesman/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setPwError(data?.error || "Failed to update password.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setShowPasswordForm(false);
      setPwSuccess("Your password has been updated successfully.");
    } catch {
      setPwError("Network error while updating password. Please try again.");
    } finally {
      setIsUpdatingPw(false);
    }
  };

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="max-w-4xl">
      {/* Top Section: Profile Header */}
      <section className="pb-6 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            {/* Circular Avatar + Photo Upload */}
            <div className="flex flex-col items-center shrink-0">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload profile photo"
                  className="w-20 h-20 rounded-full bg-[#162B4C] text-white flex items-center justify-center text-xl font-bold overflow-hidden ring-2 ring-slate-200 hover:ring-[#162B4C] transition-all cursor-pointer"
                >
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={profile.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{initials || "SM"}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Change photo"
                  className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-white border border-slate-300 text-[#162B4C] flex items-center justify-center shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 text-xs font-medium text-[#162B4C] hover:underline cursor-pointer"
              >
                Upload Photo
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </div>

            {/* Identity & Inline Stats */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <h1 className="text-2xl font-bold text-[#162B4C] tracking-tight">
                  {profile.name}
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Active
                </span>
              </div>

              <p className="text-sm text-slate-600 mt-1">
                Field Salesman &bull;{" "}
                <span className="font-medium text-slate-800 tabular-nums">
                  {profile.salesmanCode}
                </span>
              </p>

              <p className="text-sm text-slate-500 mt-0.5">
                {profile.distributorName} &bull; Beat: {profile.assignedBeat}
              </p>

              <p className="text-xs font-medium text-slate-500 mt-3 tabular-nums">
                <span className="text-[#162B4C] font-semibold">
                  {profile.ordersThisMonth}
                </span>{" "}
                Orders This Month &bull;{" "}
                <span className="text-[#162B4C] font-semibold">
                  {profile.totalCasesBooked}
                </span>{" "}
                Cases Booked
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Middle Section: Two-Column Document Layout */}
      <section className="py-6 border-b border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
        {/* Left Column: Contact Information */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
            Contact Information
          </h2>
          <dl className="space-y-4">
            <div>
              <dt className="text-xs text-slate-500">Phone</dt>
              <dd className="text-sm font-medium text-[#162B4C] tabular-nums mt-0.5">
                {profile.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="text-sm font-medium text-[#162B4C] mt-0.5 break-all">
                {profile.email}
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Column: Assignment Details */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
            Assignment Details
          </h2>
          <dl className="space-y-4">
            <div>
              <dt className="text-xs text-slate-500">Distributor Code</dt>
              <dd className="text-sm font-medium text-[#162B4C] tabular-nums mt-0.5">
                {profile.distributorCode}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Distributor Address</dt>
              <dd className="text-sm font-medium text-[#162B4C] mt-0.5">
                {profile.distributorLocation}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Distributor Phone</dt>
              <dd className="text-sm font-medium text-[#162B4C] tabular-nums mt-0.5">
                {profile.distributorPhone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Date Joined</dt>
              <dd className="text-sm font-medium text-[#162B4C] mt-0.5">
                {profile.joinedDate}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Account Security: Self-Service Password Change */}
      <section className="py-6 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Account Security
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Update your account password. Requires your current password.
            </p>
          </div>
          {!showPasswordForm && (
            <button
              type="button"
              onClick={() => {
                setPwError(null);
                setPwSuccess(null);
                setShowPasswordForm(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-[#162B4C] hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Change Password</span>
            </button>
          )}
        </div>

        {pwSuccess && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 flex items-center gap-2 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{pwSuccess}</span>
          </div>
        )}

        {showPasswordForm && (
          <form
            onSubmit={handleChangePassword}
            className="mt-4 space-y-3 max-w-md"
          >
            {pwError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 flex items-start gap-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{pwError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="current-password"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  id="current-password"
                  type={showPasswords ? "text" : "password"}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-9 px-3 pr-9 rounded-lg border border-slate-300 bg-white text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                >
                  {showPasswords ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                New Password
              </label>
              <input
                id="new-password"
                type={showPasswords ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number, symbol"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-new-password"
                type={showPasswords ? "text" : "password"}
                required
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              />
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={isUpdatingPw}
                className="px-4 py-2 rounded-lg bg-[#162B4C] hover:bg-[#1e3a66] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {isUpdatingPw ? "Updating..." : "Update Password"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPasswordForm(false);
                  setPwError(null);
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmNewPassword("");
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Bottom Section: Logout */}
      <section className="pt-6">
        {!confirmLogout ? (
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg border border-rose-300 text-rose-600 hover:bg-rose-50 hover:border-rose-400 text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-rose-700">
              Are you sure you want to sign out?
            </span>
            <button
              type="button"
              onClick={() => setConfirmLogout(false)}
              className="py-2 px-3.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleConfirmLogout}
              className="py-2 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {isLoggingOut ? "Signing Out..." : "Confirm Logout"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
