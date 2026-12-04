"use client";

import React from "react";
import type { ConnectionStatus } from "@/generated/prisma/client";
import type { CompanyDistributorConnectionItem } from "@/lib/company-admin/distributors";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface DistributorTableProps {
  distributors: CompanyDistributorConnectionItem[];
  isLoading?: boolean;
  onDistributorClick: (distributor: CompanyDistributorConnectionItem) => void;
  onSuspendDistributor: (distributor: CompanyDistributorConnectionItem) => void;
  onReactivateDistributor: (distributor: CompanyDistributorConnectionItem) => void;
}

function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getStatusBadge(status: ConnectionStatus) {
  switch (status) {
    case "ACTIVE":
      return <Badge variant="Active">Active</Badge>;
    case "SUSPENDED":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200">
          Suspended
        </span>
      );
    case "PENDING":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
          Pending
        </span>
      );
    case "TERMINATED":
      return <Badge variant="neutral">Terminated</Badge>;
    case "REJECTED":
      return <Badge variant="neutral">Rejected</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function DistributorTable({
  distributors,
  isLoading = false,
  onDistributorClick,
  onSuspendDistributor,
  onReactivateDistributor,
}: DistributorTableProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4 min-w-[220px]">Distributor</th>
              <th className="py-3 px-4 min-w-[190px]">Contact Person &amp; Email</th>
              <th className="py-3 px-4 min-w-[160px]">Territory / Location</th>
              <th className="py-3 px-4 w-[140px]">Connected / Invited</th>
              <th className="py-3 px-4 w-[110px]">Status</th>
              <th className="py-3 px-4 w-[190px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-40 bg-slate-200 rounded mb-1.5" />
                    <div className="h-2.5 w-24 bg-slate-100 rounded" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-32 bg-slate-200 rounded mb-1.5" />
                    <div className="h-2.5 w-36 bg-slate-100 rounded" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-28 bg-slate-200 rounded" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-20 bg-slate-200 rounded" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-5 w-16 bg-slate-200 rounded-full" />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="h-7 w-28 bg-slate-200 rounded ml-auto" />
                  </td>
                </tr>
              ))
            ) : distributors.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <p className="text-sm font-medium text-slate-600">
                      No distributors found
                    </p>
                    <p className="text-xs text-slate-400">
                      Connected distributors will appear here once onboarded, or try adjusting your filters.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              distributors.map((dist) => {
                const locationLabel =
                  [dist.territory, dist.city].filter(Boolean).join(" • ") ||
                  "General Territory";
                const dateLabel = dist.connectedAt
                  ? formatShortDate(dist.connectedAt)
                  : dist.invitedAt
                    ? `Invited ${formatShortDate(dist.invitedAt)}`
                    : formatShortDate(dist.createdAt);

                return (
                  <tr
                    key={dist.connectionId}
                    onClick={() => onDistributorClick(dist)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">
                        {dist.businessName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {dist.distributorCodeForCompany || dist.code}
                        {dist.panVat ? ` • PAN ${dist.panVat}` : ""}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800">
                        {dist.contactPerson || "Not assigned"}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {dist.email || "No email on file"}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {locationLabel}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {dateLabel}
                    </td>

                    <td className="py-3.5 px-4">
                      {getStatusBadge(dist.connectionStatus)}
                    </td>

                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onDistributorClick(dist)}
                        >
                          View Details
                        </Button>
                        {dist.connectionStatus === "ACTIVE" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => onSuspendDistributor(dist)}
                          >
                            Suspend
                          </Button>
                        )}
                        {dist.connectionStatus === "SUSPENDED" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50"
                            onClick={() => onReactivateDistributor(dist)}
                          >
                            Reactivate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
