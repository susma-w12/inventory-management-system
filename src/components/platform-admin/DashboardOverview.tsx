import React from "react";
import Link from "next/link";
import {
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  Store,
  ArrowRight,
  ScrollText,
  FileCheck2,
} from "lucide-react";
import { PlatformKpiCard } from "./PlatformKpiCard";
import { ApplicationStatusBadge } from "./StatusBadge";

export interface DashboardMetrics {
  totalCompanies: number;
  pendingApplications: number;
  approvedCompanies: number;
  rejectedApplications: number;
  totalDistributors: number;
}

export interface RecentApplicationItem {
  id: string;
  organizationName: string;
  applicantName: string;
  applicantEmail: string;
  panVat: string | null;
  status: string;
  submittedAt: string;
}

export interface RecentActivityItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorName: string;
  actorEmail: string | null;
  createdAt: string;
}

interface DashboardOverviewProps {
  metrics: DashboardMetrics;
  recentApplications: RecentApplicationItem[];
  recentActivities: RecentActivityItem[];
}

export function DashboardOverview({
  metrics,
  recentApplications,
  recentActivities,
}: DashboardOverviewProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Platform Overview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            NEXORA Company → Distributor network governance, onboarding, and activity.
          </p>
        </div>
        <Link
          href="/platform-admin/applications"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#162B4C] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1e3a66] transition-colors self-start sm:self-auto"
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          Review Applications
        </Link>
      </div>

      {/* Compact KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <PlatformKpiCard
          title="Registered Companies"
          value={metrics.totalCompanies}
          subtitle="Total COMPANY tenants"
          icon={Building2}
          iconColor="text-[#22A2EA]"
        />
        <PlatformKpiCard
          title="Pending Applications"
          value={metrics.pendingApplications}
          subtitle={
            metrics.pendingApplications > 0 ? "Requires review" : "All caught up"
          }
          subtitleColor={metrics.pendingApplications > 0 ? "amber" : "slate"}
          icon={Clock}
          iconColor="text-amber-500"
        />
        <PlatformKpiCard
          title="Approved Companies"
          value={metrics.approvedCompanies}
          subtitle="Active & approved"
          subtitleColor="emerald"
          icon={CheckCircle2}
          iconColor="text-emerald-600"
        />
        <PlatformKpiCard
          title="Rejected Applications"
          value={metrics.rejectedApplications}
          subtitle="Declined registrations"
          subtitleColor={metrics.rejectedApplications > 0 ? "red" : "slate"}
          icon={XCircle}
          iconColor="text-red-500"
        />
        <PlatformKpiCard
          title="Total Distributors"
          value={metrics.totalDistributors}
          subtitle="Linked distributor orgs"
          icon={Store}
          iconColor="text-indigo-500"
        />
      </div>

      {/* Two-Column Recent Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Company Applications */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Recent Company Applications
              </h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Latest onboarding submissions
              </p>
            </div>
            <Link
              href="/platform-admin/applications"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#22A2EA] hover:text-[#162B4C] transition-colors"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentApplications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No company registration applications submitted yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-2.5">Company</th>
                    <th className="px-4 py-2.5">Applicant</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recentApplications.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <div>{app.organizationName}</div>
                        {app.panVat && (
                          <div className="text-[11px] text-slate-400">
                            PAN/VAT: {app.panVat}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{app.applicantName}</div>
                        <div className="text-[11px] text-slate-400">
                          {app.applicantEmail}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <ApplicationStatusBadge status={app.status} />
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500 whitespace-nowrap">
                        {new Date(app.submittedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Platform Activities */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Recent Platform Activities
              </h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Latest recorded administrative actions
              </p>
            </div>
            <Link
              href="/platform-admin/audit-logs"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#22A2EA] hover:text-[#162B4C] transition-colors"
            >
              Audit logs <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No platform audit activity recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivities.map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3 flex items-start justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="mt-0.5 p-1.5 rounded-md bg-slate-100 text-slate-600 shrink-0">
                      <ScrollText className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {item.action.replace(/_/g, " ")}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.actorName} · {item.entityType} ({item.entityId.slice(0, 8)}...)
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
