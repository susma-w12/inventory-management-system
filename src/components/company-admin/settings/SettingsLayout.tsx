"use client";

import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Lock, X } from "lucide-react";
import { SettingsNav } from "@/components/company-admin/settings/SettingsNav";

export interface SettingsToastMessage {
  type: "success" | "error";
  message: string;
}

interface SettingsLayoutProps {
  children: ReactNode;
  hasUnsavedChanges?: boolean;
  canEdit?: boolean;
  toast?: SettingsToastMessage | null;
  onDismissToast?: () => void;
}

export function SettingsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <div className="h-5 w-48 rounded bg-gray-200" />
        <div className="h-4 w-80 rounded bg-gray-100" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <div className="h-4 w-28 rounded bg-gray-200" />
              <div className="h-10 w-full rounded-lg bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SettingsLayout({
  children,
  hasUnsavedChanges = false,
  canEdit = true,
  toast,
  onDismissToast,
}: SettingsLayoutProps) {
  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            Settings
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your company profile, regional localization, inventory rules,
            and operational policies.
          </p>
        </div>

        {!canEdit ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
            <Lock className="h-3.5 w-3.5" />
            Read-only access (Company Admin role required to edit)
          </div>
        ) : null}
      </div>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            )}
            <span>{toast.message}</span>
          </div>
          {onDismissToast ? (
            <button
              type="button"
              onClick={onDismissToast}
              aria-label="Dismiss notification"
              className="rounded p-1 hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <SettingsNav hasUnsavedChanges={hasUnsavedChanges} />
        <div className="flex-1 min-w-0 w-full">{children}</div>
      </div>
    </div>
  );
}
