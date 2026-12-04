"use client";

import React, { useEffect, useState } from "react";
import {
  Settings,
  Shield,
  Clock,
  Globe,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Building2,
} from "lucide-react";

interface OrganizationProfile {
  id: string;
  code: string;
  name: string;
  legalName: string | null;
  panVat: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  territory: string | null;
  status: string;
}

interface OrganizationSettingsData {
  id: string;
  organizationId: string;
  currency: string;
  timezone: string;
  panVat: string | null;
  fiscalYearStartMonth: number;
  lowStockThresholdCases: number;
  expiryWarningDays: number;
  expiryCriticalDays: number;
  allowNegativeStock: boolean;
  autoApprovePrimaryOrders: boolean;
  updatedAt: string;
}

interface FormState {
  name: string;
  legalName: string;
  panVat: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  territory: string;
  currency: string;
  timezone: string;
  fiscalYearStartMonth: number;
  lowStockThresholdCases: number;
  expiryWarningDays: number;
  expiryCriticalDays: number;
  allowNegativeStock: boolean;
  autoApprovePrimaryOrders: boolean;
}

const MONTH_OPTIONS = [
  { value: 1, label: "January (1)" },
  { value: 2, label: "February (2)" },
  { value: 3, label: "March (3)" },
  { value: 4, label: "April / Baisakh (4)" },
  { value: 5, label: "May (5)" },
  { value: 6, label: "June (6)" },
  { value: 7, label: "July / Shrawan (7)" },
  { value: 8, label: "August (8)" },
  { value: 9, label: "September (9)" },
  { value: 10, label: "October (10)" },
  { value: 11, label: "November (11)" },
  { value: 12, label: "December (12)" },
];

function toFormState(
  org: OrganizationProfile,
  settings: OrganizationSettingsData
): FormState {
  return {
    name: org.name ?? "",
    legalName: org.legalName ?? "",
    panVat: org.panVat ?? settings.panVat ?? "",
    email: org.email ?? "",
    phone: org.phone ?? "",
    address: org.address ?? "",
    city: org.city ?? "",
    territory: org.territory ?? "",
    currency: settings.currency ?? "NPR",
    timezone: settings.timezone ?? "Asia/Kathmandu",
    fiscalYearStartMonth: settings.fiscalYearStartMonth ?? 4,
    lowStockThresholdCases: settings.lowStockThresholdCases ?? 10,
    expiryWarningDays: settings.expiryWarningDays ?? 90,
    expiryCriticalDays: settings.expiryCriticalDays ?? 30,
    allowNegativeStock: Boolean(settings.allowNegativeStock),
    autoApprovePrimaryOrders: Boolean(settings.autoApprovePrimaryOrders),
  };
}

export default function SettingsPage() {
  const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
  const [settings, setSettings] = useState<OrganizationSettingsData | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/company-admin/settings", {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load organization settings.");
        }
        if (!active) return;
        setOrganization(data.organization);
        setSettings(data.settings);
        setForm(toFormState(data.organization, data.settings));
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load organization settings."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSettings();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;

    setSaving(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/company-admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          legalName: form.legalName || null,
          panVat: form.panVat || null,
          email: form.email || null,
          phone: form.phone || null,
          address: form.address || null,
          city: form.city || null,
          territory: form.territory || null,
          currency: form.currency,
          timezone: form.timezone,
          fiscalYearStartMonth: Number(form.fiscalYearStartMonth),
          lowStockThresholdCases: Number(form.lowStockThresholdCases),
          expiryWarningDays: Number(form.expiryWarningDays),
          expiryCriticalDays: Number(form.expiryCriticalDays),
          allowNegativeStock: form.allowNegativeStock,
          autoApprovePrimaryOrders: form.autoApprovePrimaryOrders,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save organization settings.");
      }
      setOrganization(data.organization);
      setSettings(data.settings);
      setForm(toFormState(data.organization, data.settings));
      setSuccessMessage("Organization settings saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save organization settings."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-10 shadow-sm flex items-center justify-center gap-3 text-sm text-gray-500">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
        Loading organization settings...
      </div>
    );
  }

  if (!form || !organization || !settings) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-6 shadow-sm flex items-center gap-3 text-sm text-red-700">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span>{error || "Organization settings are unavailable."}</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">System Configuration</h1>
              <p className="text-xs text-gray-500">
                Tenant specifications and multi-node operational parameters.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-gray-400">
              Code: <span className="font-mono font-semibold text-gray-700">{organization.code}</span>
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-600" />
            Company Profile &amp; Contact
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1 sm:col-span-2">
              <span className="block text-gray-500 font-medium">Principal Tenant Name</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-gray-500 font-medium">Legal Name</span>
              <input
                type="text"
                value={form.legalName}
                onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-gray-500 font-medium">PAN / VAT Registration</span>
              <input
                type="text"
                value={form.panVat}
                onChange={(e) => setForm({ ...form, panVat: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 font-mono text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-gray-500 font-medium">Contact Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-gray-500 font-medium">Phone</span>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="block text-gray-500 font-medium">Address</span>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-gray-500 font-medium">City</span>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-gray-500 font-medium">Territory</span>
              <input
                type="text"
                value={form.territory}
                onChange={(e) => setForm({ ...form, territory: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>
          </div>

          <div className="pt-2 border-t border-gray-100">
            <h3 className="text-xs font-bold text-gray-900 flex items-center gap-2 mb-3">
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              Tenant Localization
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="block text-gray-500 font-medium">Currency</span>
                <input
                  type="text"
                  maxLength={5}
                  value={form.currency}
                  onChange={(e) =>
                    setForm({ ...form, currency: e.target.value.toUpperCase() })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 font-mono uppercase text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </label>

              <label className="space-y-1">
                <span className="block text-gray-500 font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3 text-emerald-600" />
                  Timezone
                </span>
                <input
                  type="text"
                  value={form.timezone}
                  onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </label>

              <label className="space-y-1">
                <span className="block text-gray-500 font-medium">Fiscal Year Start</span>
                <select
                  value={form.fiscalYearStartMonth}
                  onChange={(e) =>
                    setForm({ ...form, fiscalYearStartMonth: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-5">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600" />
            Inventory &amp; Order Policies
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block text-gray-500 font-medium">
                Low Stock Threshold (Cases)
              </span>
              <input
                type="number"
                min={0}
                max={100000}
                value={form.lowStockThresholdCases}
                onChange={(e) =>
                  setForm({
                    ...form,
                    lowStockThresholdCases: Number(e.target.value),
                  })
                }
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-gray-500 font-medium">
                Expiry Warning (Days)
              </span>
              <input
                type="number"
                min={1}
                max={3650}
                value={form.expiryWarningDays}
                onChange={(e) =>
                  setForm({ ...form, expiryWarningDays: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-gray-500 font-medium">
                Expiry Critical (Days)
              </span>
              <input
                type="number"
                min={1}
                max={3650}
                value={form.expiryCriticalDays}
                onChange={(e) =>
                  setForm({ ...form, expiryCriticalDays: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </label>
          </div>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50/60 px-3.5 py-2.5 cursor-pointer">
              <div>
                <span className="block font-semibold text-gray-900">
                  Allow Negative Stock
                </span>
                <span className="block text-gray-500">
                  Permit stock ledger deductions when available warehouse balance is zero.
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.allowNegativeStock}
                onChange={(e) =>
                  setForm({ ...form, allowNegativeStock: e.target.checked })
                }
                className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50/60 px-3.5 py-2.5 cursor-pointer">
              <div>
                <span className="block font-semibold text-gray-900">
                  Auto-Approve Primary Orders
                </span>
                <span className="block text-gray-500">
                  Automatically approve incoming purchase orders from connected distributors.
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.autoApprovePrimaryOrders}
                onChange={(e) =>
                  setForm({ ...form, autoApprovePrimaryOrders: e.target.checked })
                }
                className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-gray-100 space-y-2.5 text-xs">
            <h3 className="font-bold text-gray-900">Ledger &amp; System Invariants</h3>
            <div className="flex justify-between py-1.5 border-b border-gray-100">
              <span className="text-gray-500">Ledger Immutability</span>
              <span className="font-medium text-emerald-700">
                Strict Append-Only (Triggers enforced)
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-gray-100">
              <span className="text-gray-500">Retailer Privacy Isolation</span>
              <span className="font-medium text-gray-900">
                Distributor-owned (Hidden from Principal)
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-gray-500">Quantity Storage</span>
              <span className="font-medium text-gray-900">
                Base Unit (Decimal 3 places)
              </span>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
