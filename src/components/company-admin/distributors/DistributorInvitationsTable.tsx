"use client";

import React from "react";
import { Mail, RotateCw, ShieldX } from "lucide-react";
import type {
  CompanyDistributorInvitationItem,
  EffectiveInvitationStatus,
} from "@/lib/company-admin/invitations";

interface DistributorInvitationsTableProps {
  invitations: CompanyDistributorInvitationItem[];
  isLoading?: boolean;
  isMutating?: boolean;
  onRevoke: (invitation: CompanyDistributorInvitationItem) => void;
  onResend: (invitation: CompanyDistributorInvitationItem) => void;
}

const STATUS_BADGE_MAP: Record<
  EffectiveInvitationStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  ACCEPTED: {
    label: "Accepted",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  EXPIRED: {
    label: "Expired",
    className: "bg-slate-100 text-slate-700 border-slate-300",
  },
  REVOKED: {
    label: "Revoked",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function DistributorInvitationsTable({
  invitations,
  isLoading = false,
  isMutating = false,
  onRevoke,
  onResend,
}: DistributorInvitationsTableProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        Loading distributor invitations...
      </div>
    );
  }

  if (invitations.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center">
        <Mail className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-800">
          No distributor invitations found
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Use &ldquo;Invite Distributor&rdquo; to generate a sponsored 7-day onboarding link.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-2.5 px-4">Business</th>
              <th className="py-2.5 px-4">Administrator</th>
              <th className="py-2.5 px-4">Territory</th>
              <th className="py-2.5 px-4">Invited</th>
              <th className="py-2.5 px-4">Expires</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {invitations.map((inv) => {
              const badge = STATUS_BADGE_MAP[inv.effectiveStatus];
              const canRevoke =
                inv.effectiveStatus === "PENDING" ||
                inv.effectiveStatus === "EXPIRED";
              const canResend =
                inv.effectiveStatus === "PENDING" ||
                inv.effectiveStatus === "EXPIRED";

              return (
                <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">
                      {inv.businessName}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {inv.partnerCode ? `${inv.partnerCode} · ` : ""}
                      PAN: {inv.panVat || "—"}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-800">
                      {`${inv.firstName} ${inv.lastName}`.trim() || "—"}
                    </div>
                    <div className="text-[11px] text-slate-500">{inv.email}</div>
                  </td>

                  <td className="py-3 px-4 text-slate-700">
                    <div>{inv.territory || "—"}</div>
                    {inv.city && (
                      <div className="text-[11px] text-slate-500">{inv.city}</div>
                    )}
                  </td>

                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {formatDate(inv.createdAt)}
                  </td>

                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {formatDate(inv.expiresAt)}
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {canResend && (
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => onResend(inv)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <RotateCw className="w-3 h-3" />
                          Resend
                        </button>
                      )}
                      {canRevoke && (
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => onRevoke(inv)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          <ShieldX className="w-3 h-3" />
                          Revoke
                        </button>
                      )}
                      {!canResend && !canRevoke && (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
