"use client";

import React from "react";
import type {
  CompanyReportsSummary,
  DistributorPerformanceRow,
  WarehouseValuationRow,
} from "@/lib/company-admin/reports";
import { formatNPR } from "@/lib/utils";

function shortLabel(name: string, max = 18): string {
  if (name.length <= max) return name;
  return `${name.slice(0, max - 1)}…`;
}

export function PrimarySecondaryChart({
  data,
  summary,
}: {
  data: DistributorPerformanceRow[];
  summary: CompanyReportsSummary;
}) {
  const topDistributors = [...data]
    .sort(
      (a, b) =>
        Math.max(b.primaryValueNPR, b.secondaryValueNPR) -
        Math.max(a.primaryValueNPR, a.secondaryValueNPR),
    )
    .slice(0, 6);

  const maxValue = Math.max(
    1,
    ...topDistributors.flatMap((d) => [d.primaryValueNPR, d.secondaryValueNPR]),
  );

  const healthyCount = data.filter((d) => d.healthStatus === "Healthy").length;
  const watchCount = data.filter((d) => d.healthStatus === "Watch").length;
  const overstockedCount = data.filter(
    (d) => d.healthStatus === "Overstocked",
  ).length;
  const noActivityCount = data.filter(
    (d) => d.healthStatus === "No Activity",
  ).length;
  const totalDist = Math.max(1, data.length);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#162B4C]">
              Primary vs. Secondary Offtake by Distributor
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Top active distributors ranked by sales volume (NPR)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#162B4C]" />
              Primary (PO)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#22A2EA]" />
              Secondary (Offtake)
            </span>
          </div>
        </div>

        {topDistributors.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-xs text-slate-400">
            No distributor activity recorded in this period.
          </div>
        ) : (
          <div className="space-y-3.5">
            {topDistributors.map((dist) => {
              const primaryPct = Math.round(
                (dist.primaryValueNPR / maxValue) * 100,
              );
              const secondaryPct = Math.round(
                (dist.secondaryValueNPR / maxValue) * 100,
              );
              return (
                <div key={dist.distributorId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className="font-medium text-slate-800 truncate max-w-[220px]"
                      title={dist.distributorName}
                    >
                      {shortLabel(dist.distributorName, 28)}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {formatNPR(dist.primaryValueNPR)} /{" "}
                      <span className="text-[#162B4C] font-medium">
                        {formatNPR(dist.secondaryValueNPR)}
                      </span>
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#162B4C] transition-all"
                        style={{
                          width: `${dist.primaryValueNPR > 0 ? Math.max(2, primaryPct) : 0}%`,
                        }}
                      />
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#22A2EA] transition-all"
                        style={{
                          width: `${dist.secondaryValueNPR > 0 ? Math.max(2, secondaryPct) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#162B4C]">
            Channel Health & Sell-Through
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Secondary cases vs. primary purchases
          </p>

          <div className="mt-5 flex items-end justify-between">
            <div>
              <p className="text-3xl font-semibold tracking-tight tabular-nums text-[#162B4C]">
                {summary.sellThroughRate}%
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {summary.secondaryCases.toLocaleString()} /{" "}
                {summary.primaryCases.toLocaleString()} cases
              </p>
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#22A2EA]/10 text-[#162B4C]">
              {summary.sellThroughRate >= 75
                ? "Strong Offtake"
                : summary.sellThroughRate >= 50
                  ? "Moderate"
                  : "Slow Sell-Through"}
            </span>
          </div>

          <div className="mt-3 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#22A2EA] transition-all"
              style={{ width: `${Math.min(100, summary.sellThroughRate)}%` }}
            />
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
          <p className="text-xs font-medium text-slate-600">
            Distributor Status Mix ({data.length})
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50">
              <span className="text-slate-600">Healthy</span>
              <span className="font-semibold text-emerald-700 tabular-nums">
                {healthyCount} ({Math.round((healthyCount / totalDist) * 100)}%)
              </span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50">
              <span className="text-slate-600">Watch</span>
              <span className="font-semibold text-amber-700 tabular-nums">
                {watchCount}
              </span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50">
              <span className="text-slate-600">Overstocked</span>
              <span className="font-semibold text-rose-700 tabular-nums">
                {overstockedCount}
              </span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50">
              <span className="text-slate-600">No Activity</span>
              <span className="font-semibold text-slate-600 tabular-nums">
                {noActivityCount}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExpiryExposureChart({
  summary,
  criticalDays,
  warningDays,
}: {
  summary: CompanyReportsSummary;
  criticalDays: number;
  warningDays: number;
}) {
  const totalValue = Math.max(
    1,
    summary.criticalValueNPR + summary.warningValueNPR + summary.safeValueNPR,
  );
  const critPct = Math.round((summary.criticalValueNPR / totalValue) * 100);
  const warnPct = Math.round((summary.warningValueNPR / totalValue) * 100);
  const safePct = Math.max(0, 100 - critPct - warnPct);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[#162B4C]">
            Batch Expiry Exposure Breakdown
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Stock value distributed by configured expiry thresholds (Critical{" "}
            {criticalDays}d / Warning {warningDays}d)
          </p>
        </div>
        <span className="text-xs font-medium text-slate-600 tabular-nums">
          Total Tracked:{" "}
          {formatNPR(
            summary.criticalValueNPR +
              summary.warningValueNPR +
              summary.safeValueNPR,
          )}
        </span>
      </div>

      <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
        {summary.criticalValueNPR > 0 && (
          <div
            className="h-full bg-rose-500"
            style={{ width: `${Math.max(2, critPct)}%` }}
            title={`Critical: ${formatNPR(summary.criticalValueNPR)}`}
          />
        )}
        {summary.warningValueNPR > 0 && (
          <div
            className="h-full bg-amber-400"
            style={{ width: `${Math.max(2, warnPct)}%` }}
            title={`Warning: ${formatNPR(summary.warningValueNPR)}`}
          />
        )}
        {summary.safeValueNPR > 0 && (
          <div
            className="h-full bg-emerald-500"
            style={{ width: `${Math.max(2, safePct)}%` }}
            title={`Safe: ${formatNPR(summary.safeValueNPR)}`}
          />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
        <div className="rounded-lg border border-rose-200/70 bg-rose-50/40 px-3.5 py-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-rose-800">
              Critical (≤ {criticalDays}d)
            </span>
            <span className="tabular-nums text-rose-700 font-semibold">
              {summary.criticalBatchCount} batches
            </span>
          </div>
          <p className="text-base font-semibold text-slate-900 tabular-nums mt-1">
            {formatNPR(summary.criticalValueNPR)}
          </p>
        </div>

        <div className="rounded-lg border border-amber-200/70 bg-amber-50/40 px-3.5 py-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-amber-800">
              Warning (≤ {warningDays}d)
            </span>
            <span className="tabular-nums text-amber-700 font-semibold">
              {summary.warningBatchCount} batches
            </span>
          </div>
          <p className="text-base font-semibold text-slate-900 tabular-nums mt-1">
            {formatNPR(summary.warningValueNPR)}
          </p>
        </div>

        <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/40 px-3.5 py-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-emerald-800">
              Safe (&gt; {warningDays}d)
            </span>
            <span className="tabular-nums text-emerald-700 font-semibold">
              {summary.safeBatchCount} batches
            </span>
          </div>
          <p className="text-base font-semibold text-slate-900 tabular-nums mt-1">
            {formatNPR(summary.safeValueNPR)}
          </p>
        </div>
      </div>
    </div>
  );
}

export function TransferSlaChart({
  summary,
  agingDays,
}: {
  summary: CompanyReportsSummary;
  agingDays: number;
}) {
  const onTrackInTransit = Math.max(
    0,
    summary.inTransitTransferCount - summary.agingTransferCount,
  );
  const total = Math.max(
    1,
    summary.completedTransferCount +
      onTrackInTransit +
      summary.agingTransferCount +
      summary.discrepancyTransferCount,
  );

  const segments = [
    {
      label: "Completed",
      count: summary.completedTransferCount,
      color: "bg-emerald-500",
      text: "text-emerald-700",
    },
    {
      label: "In Transit (On Track)",
      count: onTrackInTransit,
      color: "bg-[#22A2EA]",
      text: "text-[#162B4C]",
    },
    {
      label: `Aging (≥ ${agingDays}d)`,
      count: summary.agingTransferCount,
      color: "bg-amber-500",
      text: "text-amber-700",
    },
    {
      label: "Discrepancy",
      count: summary.discrepancyTransferCount,
      color: "bg-rose-500",
      text: "text-rose-700",
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[#162B4C]">
            Transfer SLA & Transit Distribution
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Transfers flagged aging after {agingDays} days in transit
          </p>
        </div>
        <span className="text-xs font-medium text-slate-600 tabular-nums">
          {summary.totalTransfersCount} transfers in period
        </span>
      </div>

      <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
        {segments.map(
          (seg) =>
            seg.count > 0 && (
              <div
                key={seg.label}
                className={`h-full ${seg.color}`}
                style={{
                  width: `${Math.max(3, Math.round((seg.count / total) * 100))}%`,
                }}
                title={`${seg.label}: ${seg.count}`}
              />
            ),
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
        {segments.map((seg) => (
          <div
            key={seg.label}
            className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2"
          >
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className={`w-2 h-2 rounded-full ${seg.color}`} />
              <span className="truncate">{seg.label}</span>
            </div>
            <p className={`text-lg font-semibold tabular-nums mt-0.5 ${seg.text}`}>
              {seg.count}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WarehouseValuationChart({
  warehouses,
}: {
  warehouses: WarehouseValuationRow[];
}) {
  const maxVal = Math.max(1, ...warehouses.map((w) => w.stockValueNPR));

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[#162B4C]">
            Stock Valuation by Company Warehouse
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Trade value (NPR) and available case volume per active facility
          </p>
        </div>
      </div>

      {warehouses.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          No active company warehouses found.
        </div>
      ) : (
        <div className="space-y-3">
          {warehouses.map((wh) => {
            const pct = Math.round((wh.stockValueNPR / maxVal) * 100);
            return (
              <div key={wh.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-slate-800 truncate">
                      {wh.name}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {wh.code}
                    </span>
                  </div>
                  <span className="text-slate-700 font-medium tabular-nums shrink-0">
                    {formatNPR(wh.stockValueNPR)} ({wh.totalCases.toLocaleString()}{" "}
                    cases)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#162B4C]"
                    style={{
                      width: `${wh.stockValueNPR > 0 ? Math.max(2, pct) : 0}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
