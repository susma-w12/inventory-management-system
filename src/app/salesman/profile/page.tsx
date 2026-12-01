"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  LogOut,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { useSalesman } from "@/components/salesman/SalesmanContext";

export default function SalesmanProfilePage() {
  const { profile, retailers, orders } = useSalesman();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [email, setEmail] = useState(profile.email);

  const [draftName, setDraftName] = useState(profile.name);
  const [draftPhone, setDraftPhone] = useState(profile.phone);
  const [draftEmail, setDraftEmail] = useState(profile.email);

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggedOutNotice, setLoggedOutNotice] = useState(false);

  const initials = displayName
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

  const handleStartEdit = () => {
    setDraftName(displayName);
    setDraftPhone(phone);
    setDraftEmail(email);
    setIsEditing(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftName.trim()) setDisplayName(draftName.trim());
    if (draftPhone.trim()) setPhone(draftPhone.trim());
    if (draftEmail.trim()) setEmail(draftEmail.trim());
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setDraftName(displayName);
    setDraftPhone(phone);
    setDraftEmail(email);
    setIsEditing(false);
  };

  return (
    <div className="max-w-4xl">
      {loggedOutNotice && (
        <div className="mb-6 border-b border-blue-200 pb-4 text-xs text-blue-900 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Session ended (Demo Preview)</p>
            <p className="text-blue-700 mt-0.5">
              In production, this signs you out of {profile.distributorName}.{" "}
              <Link href="/salesman" className="underline font-semibold">
                Return to Home
              </Link>
            </p>
          </div>
        </div>
      )}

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
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{initials || "RM"}</span>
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
                  {displayName}
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {profile.status}
                </span>
              </div>

              <p className="text-sm text-slate-600 mt-1">
                Field Salesman &bull;{" "}
                <span className="font-medium text-slate-800 tabular-nums">
                  {profile.employeeCode}
                </span>
              </p>

              <p className="text-sm text-slate-500 mt-0.5">
                {profile.distributorName} &bull; Beat: {profile.territory}
              </p>

              <p className="text-xs font-medium text-slate-500 mt-3 tabular-nums">
                <span className="text-[#162B4C] font-semibold">
                  {retailers.length}
                </span>{" "}
                Assigned Retailers &bull;{" "}
                <span className="text-[#162B4C] font-semibold">
                  {orders.length}
                </span>{" "}
                Orders Logged
              </p>
            </div>
          </div>

          {/* Edit Profile Button */}
          <div className="flex justify-center sm:justify-end shrink-0">
            {!isEditing && (
              <button
                type="button"
                onClick={handleStartEdit}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#162B4C] hover:bg-[#1e3a66] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        </div>

        {/* Inline Edit Form (shown when Edit Profile is clicked) */}
        {isEditing && (
          <form
            onSubmit={handleSaveEdit}
            className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                required
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Phone
              </label>
              <input
                type="text"
                value={draftPhone}
                onChange={(e) => setDraftPhone(e.target.value)}
                required
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#162B4C] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Email
              </label>
              <input
                type="email"
                value={draftEmail}
                onChange={(e) => setDraftEmail(e.target.value)}
                required
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/20 focus:border-[#162B4C]"
              />
            </div>
            <div className="sm:col-span-3 flex items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#162B4C] hover:bg-[#1e3a66] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </div>
          </form>
        )}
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
                {phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="text-sm font-medium text-[#162B4C] mt-0.5 break-all">
                {email}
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
              onClick={() => {
                setConfirmLogout(false);
                setLoggedOutNotice(true);
              }}
              className="py-2 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              Confirm Logout
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
