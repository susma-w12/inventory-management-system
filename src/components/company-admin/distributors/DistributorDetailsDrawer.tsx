"use client";

import React from "react";
import { Ban, RotateCcw, ShieldAlert } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/button";
import type { CompanyDistributorConnectionItem } from "@/lib/company-admin/distributors";

interface DistributorDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  distributor: CompanyDistributorConnectionItem | null;
  onSuspend: (distributor: CompanyDistributorConnectionItem) => void;
  onReactivate: (distributor: CompanyDistributorConnectionItem) => void;
  isMutating?: boolean;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function DistributorDetailsDrawer({
  isOpen,
  onClose,
  distributor,
  onSuspend,
  onReactivate,
  isMutating = false,
}: DistributorDetailsDrawerProps) {
  if (!distributor) return null;

  const isActive = distributor.connectionStatus === "ACTIVE";
  const isSuspended = distributor.connectionStatus === "SUSPENDED";

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      width="xl"
      title={
        <div>
          <span className="font-semibold text-base text-slate-900 block">
            {distributor.businessName}
          </span>
          <span className="text-[11px] text-slate-500 block font-normal mt-0.5">
            Code: {distributor.distributorCodeForCompany || distributor.code} •{" "}
            {distributor.territory || "General Territory"} •{" "}
            <span
              className={
                isActive
                  ? "text-emerald-600 font-medium"
                  : isSuspended
                    ? "text-red-600 font-medium"
                    : "text-amber-600 font-medium"
              }
            >
              {distributor.connectionStatus}
            </span>
          </span>
        </div>
      }
      action={
        isActive ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isMutating}
            className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
            onClick={() => onSuspend(distributor)}
          >
            <Ban className="w-3.5 h-3.5 mr-1.5" />
            Suspend Connection
          </Button>
        ) : isSuspended ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isMutating}
            className="text-emerald-700 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
            onClick={() => onReactivate(distributor)}
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reactivate Connection
          </Button>
        ) : null
      }
    >
      <div className="space-y-5 text-xs">
        {isSuspended && (
          <div className="border border-red-200 bg-red-50/70 rounded-xl p-3.5 flex items-start gap-2.5 text-red-800">
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-xs">Connection Suspended</p>
              <p className="text-[11px] text-red-700">
                This distributor currently cannot access your company&apos;s product catalog or place new primary orders.
              </p>
              {distributor.notes && (
                <p className="text-[11px] text-red-900 pt-1">
                  <span className="font-semibold">Suspension Reason:</span> {distributor.notes}
                </p>
              )}
            </div>
          </div>
        )}

        {/* 1. Partner Profile & Tax Identification */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Partner Identification
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Sales Territory
              </span>
              <span className="font-semibold text-slate-900 text-sm">
                {distributor.territory || "General Territory"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                PAN / VAT Registration
              </span>
              <span className="font-mono font-medium text-slate-800 text-sm">
                {distributor.panVat || "—"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Partner Code
              </span>
              <span className="font-mono font-medium text-slate-800">
                {distributor.distributorCodeForCompany || distributor.code}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Connection Status
              </span>
              <span
                className={
                  isActive
                    ? "text-emerald-600 font-semibold"
                    : isSuspended
                      ? "text-red-600 font-semibold"
                      : "text-amber-600 font-semibold"
                }
              >
                {distributor.connectionStatus}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Contact Person & Registered Address */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Contact Person &amp; Registered Address
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Contact Person
              </span>
              <span className="font-semibold text-slate-900">
                {distributor.contactPerson || "Not assigned"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Contact Phone
              </span>
              <span className="font-mono text-slate-800">
                {distributor.phone || "—"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Official Email
              </span>
              <span className="text-slate-700 break-all">
                {distributor.email || "—"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Commercial Address
              </span>
              <span className="text-slate-800">
                {[distributor.address, distributor.city].filter(Boolean).join(", ") || "—"}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Connection Metadata & Lifecycle */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Connection Lifecycle
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Onboarding Type
              </span>
              <span className="font-medium text-slate-800">
                {distributor.isSponsored ? "Sponsored Invitation" : "Direct Connection"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Initiated By
              </span>
              <span className="font-medium text-slate-800">
                {distributor.initiatedBy}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Invited Date
              </span>
              <span className="text-slate-700">
                {formatDateTime(distributor.invitedAt)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Connected Date
              </span>
              <span className="text-slate-700">
                {formatDateTime(distributor.connectedAt)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
