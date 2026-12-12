"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatUnitType } from "@/lib/company-admin/unit-types";
import type { CatalogUnitItem } from "@/lib/company-admin/unit-types";

interface UnitsTableProps {
  units: CatalogUnitItem[];
  togglingId?: string | null;
  onEditUnit: (unit: CatalogUnitItem) => void;
  onToggleUnitStatus: (unit: CatalogUnitItem) => void;
}

export function UnitsTable({
  units,
  togglingId,
  onEditUnit,
  onToggleUnitStatus,
}: UnitsTableProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = units.filter((unit) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      !q ||
      unit.name.toLowerCase().includes(q) ||
      unit.symbol.toLowerCase().includes(q) ||
      formatUnitType(unit.type).toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative min-w-[280px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search units by name, symbol, or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing{" "}
          <span className="font-semibold text-slate-900">{filtered.length}</span>{" "}
          {filtered.length === 1 ? "unit" : "units"}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-4 font-semibold text-slate-600">
                  Unit Name
                </th>
                <th className="py-3 px-4 font-semibold text-slate-600">Symbol</th>
                <th className="py-3 px-4 font-semibold text-slate-600">Type</th>
                <th className="py-3 px-4 font-semibold text-slate-600">
                  Description
                </th>
                <th className="py-3 px-4 font-semibold text-slate-600">
                  Used in Variants
                </th>
                <th className="py-3 px-4 font-semibold text-slate-600">Status</th>
                <th className="py-3 px-4 text-right font-semibold text-slate-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-1">
                      <p className="text-sm font-medium text-slate-600">
                        No units found
                      </p>
                      <p className="text-xs text-slate-400">
                        Try another search or add a unit of measurement.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((unit) => (
                  <tr
                    key={unit.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {unit.name}
                    </td>

                    <td className="py-3.5 px-4 font-mono font-medium text-slate-700 whitespace-nowrap">
                      {unit.symbol}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {formatUnitType(unit.type)}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                      {unit.description || "—"}
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                      {unit.variantCount}{" "}
                      {unit.variantCount === 1 ? "Variant" : "Variants"}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {unit.isActive ? (
                        <Badge
                          variant="outline"
                          className="bg-emerald-50 text-emerald-700 border-emerald-200"
                        >
                          Active
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-slate-50 text-slate-500 border-slate-200"
                        >
                          Inactive
                        </Badge>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onEditUnit(unit)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={togglingId === unit.id}
                          onClick={() => onToggleUnitStatus(unit)}
                        >
                          {togglingId === unit.id
                            ? "..."
                            : unit.isActive
                            ? "Deactivate"
                            : "Activate"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
