"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  KeyRound,
  Server,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoleBadge, UserStatusBadge } from "./StatusBadge";

interface SettingsClientProps {
  adminUser: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    status: string;
    lastLoginAt: string | null;
  };
  platformInfo: {
    architecture: string;
    storageBucket: string;
    activePlatformAdmins: number;
  };
  readiness: {
    resendConfigured: boolean;
    appUrlConfigured: boolean;
    appUrlValue: string | null;
    bucketReachable: boolean;
  };
}

export function SettingsClient({
  adminUser,
  platformInfo,
  readiness,
}: SettingsClientProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (newPassword.length < 8) {
      setFeedback({
        type: "error",
        text: "Password must be at least 8 characters long.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({
        type: "error",
        text: "Passwords do not match.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/platform-admin/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Unable to update password.",
        });
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      setFeedback({
        type: "success",
        text: "Your Platform Admin password has been updated.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating password.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Settings
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Platform configuration summary and Platform Administrator security settings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Logged-in Platform Admin Account */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck className="w-4 h-4 text-[#22A2EA]" />
            <h2 className="text-sm font-semibold text-slate-900">
              Platform Admin Account
            </h2>
          </div>

          <dl className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Name</dt>
              <dd className="font-medium text-slate-900">
                {adminUser.firstName} {adminUser.lastName}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{adminUser.email}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Role</dt>
              <dd>
                <RoleBadge role={adminUser.role} />
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Account Status</dt>
              <dd>
                <UserStatusBadge status={adminUser.status} />
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Last Login</dt>
              <dd className="text-slate-700">
                {adminUser.lastLoginAt
                  ? new Date(adminUser.lastLoginAt).toLocaleString()
                  : "Current session"}
              </dd>
            </div>
          </dl>
        </div>

        {/* Platform Info */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Server className="w-4 h-4 text-[#22A2EA]" />
            <h2 className="text-sm font-semibold text-slate-900">
              Platform Information
            </h2>
          </div>

          <dl className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Platform</dt>
              <dd className="font-semibold text-slate-900">INSTOCK</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Tenant Model</dt>
              <dd className="font-medium text-slate-800">
                {platformInfo.architecture}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Applications Bucket</dt>
              <dd className="font-mono text-[11px] text-slate-700">
                {platformInfo.storageBucket}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Active Platform Admins</dt>
              <dd className="font-semibold text-slate-900">
                {platformInfo.activePlatformAdmins}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Public Admin Signup</dt>
              <dd className="text-emerald-700 font-medium">Disabled (CLI Seed Only)</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* System Readiness (Read-Only) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Activity className="w-4 h-4 text-[#22A2EA]" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              System Readiness
            </h2>
            <p className="text-[11px] text-slate-500">
              Read-only verification of email delivery, application URLs, and document storage.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border border-slate-200 p-3.5 flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold text-slate-800">Transactional Email</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                RESEND_API_KEY
              </div>
            </div>
            {readiness.resendConfigured ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" /> Configured
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                <AlertTriangle className="w-3 h-3" /> Missing
              </span>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 p-3.5 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-slate-800">Public App URL</div>
              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                {readiness.appUrlValue || "NEXT_PUBLIC_APP_URL"}
              </div>
            </div>
            {readiness.appUrlConfigured ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
                <CheckCircle2 className="w-3 h-3" /> Configured
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full shrink-0">
                <AlertTriangle className="w-3 h-3" /> Fallback
              </span>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 p-3.5 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-slate-800">Storage Bucket</div>
              <div className="text-[11px] text-slate-500 mt-0.5 truncate font-mono">
                {platformInfo.storageBucket}
              </div>
            </div>
            {readiness.bucketReachable ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
                <CheckCircle2 className="w-3 h-3" /> Reachable
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-700 bg-red-50 px-2 py-0.5 rounded-full shrink-0">
                <AlertTriangle className="w-3 h-3" /> Unreachable
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Security: Password Update */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <KeyRound className="w-4 h-4 text-[#22A2EA]" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Update Password
            </h2>
            <p className="text-[11px] text-slate-500">
              Change the password for your Platform Administrator account.
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border px-4 py-2.5 text-xs ${
              feedback.type === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handlePasswordUpdate} className="space-y-4 max-w-md text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30 focus:border-[#22A2EA]"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30 focus:border-[#22A2EA]"
            />
          </div>

          <Button
            type="submit"
            size="sm"
            disabled={saving}
            className="bg-[#162B4C] hover:bg-[#1e3a66] text-white"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}
