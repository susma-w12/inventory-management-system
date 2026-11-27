"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Download,
  Filter,
  Search,
  TrendingUp,
  Boxes,
  Store,
  Layers,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { DistributorPerformance } from "@/types";
import { formatNPR } from "@/lib/utils";

interface PrimarySecondaryReportProps {
  data: DistributorPerformance[];
  onExport: () => void;
}

export function PrimarySecondaryReport({
  data,
  onExport,
}: PrimarySecondaryReportProps) {
  const [regionFilter, setRegionFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredData = data.filter((item) => {
    const matchesSearch =
      item.distributorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.distributorCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.region.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRegion =
      regionFilter === "all" ||
      item.region.toLowerCase().includes(regionFilter.toLowerCase());

    return matchesSearch && matchesRegion;
  });

  const totalPrimaryCases = filteredData.reduce(
    (acc, d) => acc + d.primaryCases,
    0
  );
  const totalSecondaryCases = filteredData.reduce(
    (acc, d) => acc + d.secondaryCases,
    0
  );
  const totalPrimaryValue = filteredData.reduce(
    (acc, d) => acc + d.primaryValueNPR,
    0
  );
  const totalSecondaryValue = filteredData.reduce(
    (acc, d) => acc + d.secondaryValueNPR,
    0
  );
  const avgSellThrough =
    totalPrimaryCases > 0
      ? ((totalSecondaryCases / totalPrimaryCases) * 100).toFixed(1)
      : "0";

  return (
    <div className="space-y-6">
      {/* KPI Highlights for the Report */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Primary Inflow</span>
            <Boxes className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-gray-900">
            {formatNPR(totalPrimaryValue)}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {totalPrimaryCases.toLocaleString()} Total Cases Dispatched
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Secondary Outflow</span>
            <Store className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-bold text-gray-900">
            {formatNPR(totalSecondaryValue)}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {totalSecondaryCases.toLocaleString()} Total Cases to Retailers
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Network Sell-Through</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-gray-900">
            {avgSellThrough}%
          </div>
          <p className="text-xs text-emerald-700 font-medium mt-1">
            Target benchmark: &gt; 85%
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Distributor Pipeline</span>
            <Layers className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-gray-900">
            {filteredData
              .reduce((acc, d) => acc + d.inventoryCases, 0)
              .toLocaleString()}{" "}
            Cs
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Avg ~19 days inventory cover
          </p>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden space-y-4">
        {/* Controls */}
        <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Filter distributor or province..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50/70 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-gray-400"
            />
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-700 focus:outline-none"
            >
              <option value="all">All Provinces / Regions</option>
              <option value="bagmati">Bagmati / Kathmandu</option>
              <option value="gandaki">Gandaki / Pokhara</option>
              <option value="madhesh">Madhesh / Birgunj</option>
              <option value="lumbini">Lumbini / Butwal</option>
              <option value="koshi">Koshi / Biratnagar</option>
            </select>

            <button
              onClick={onExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/60 text-gray-500 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-semibold">Distributor &amp; Region</th>
                <th className="py-3 px-4 font-semibold">Primary Inflow</th>
                <th className="py-3 px-4 font-semibold">Secondary Outflow</th>
                <th className="py-3 px-4 font-semibold">Godown Stock</th>
                <th className="py-3 px-4 font-semibold">Sell-Through</th>
                <th className="py-3 px-4 font-semibold">Stock Cover</th>
                <th className="py-3 px-4 font-semibold text-right">Health Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredData.map((item) => {
                const isHealthy = item.healthStatus === "Healthy";
                const isOverstocked = item.healthStatus === "Overstocked";

                return (
                  <tr
                    key={item.distributorId}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-gray-900">
                        {item.distributorName}
                      </div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-gray-400">
                          {item.distributorCode}
                        </span>
                        <span>•</span>
                        <span>{item.region}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-gray-900">
                        {item.primaryCases.toLocaleString()} Cases
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {formatNPR(item.primaryValueNPR)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-gray-900">
                        {item.secondaryCases.toLocaleString()} Cases
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {formatNPR(item.secondaryValueNPR)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-gray-800">
                        {item.inventoryCases} Cases
                      </div>
                      <div className="text-[10px] text-gray-400">In Godown</div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-gray-900">
                        {item.sellThroughRate}%
                      </div>
                      <div className="w-16 bg-gray-200 h-1.5 rounded-full overflow-hidden mt-1">
                        <div
                          className={`h-full rounded-full ${
                            item.sellThroughRate >= 90
                              ? "bg-emerald-500"
                              : item.sellThroughRate < 75
                              ? "bg-amber-500"
                              : "bg-blue-500"
                          }`}
                          style={{ width: `${Math.min(100, item.sellThroughRate)}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap font-medium text-gray-700">
                      {item.stockCoverDays} Days
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          isHealthy
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : isOverstocked
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-red-50 text-red-800 border-red-200"
                        }`}
                      >
                        {isHealthy ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                        )}
                        {item.healthStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
