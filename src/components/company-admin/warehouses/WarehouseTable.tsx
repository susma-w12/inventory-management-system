"use client";

import React from "react";
import { Location, Distributor } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface WarehouseTableProps {
  locations: Location[];
  distributors?: Distributor[];
  onEditWarehouse: (location: Location) => void;
}

export function WarehouseTable({
  locations,
  distributors = [],
  onEditWarehouse,
}: WarehouseTableProps) {
  const getOperatingEntityInfo = (loc: Location) => {
    if (!loc.Distributor_ID) {
      return { line1: "Company-Owned", line2: null };
    }
    const dist = distributors.find((d) => d.Distributor_ID === loc.Distributor_ID);
    const distName = dist
      ? dist.Name.replace(/\s+Pvt\.\s*Ltd\.?/i, "").replace(/\s+&\s+Distribution/i, "").trim()
      : "Distributor";
    return { line1: distName, line2: "Distributor" };
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4 min-w-[220px]">Warehouse Name</th>
              <th className="py-3 px-4 w-[180px]">Operating Entity</th>
              <th className="py-3 px-4 min-w-[200px]">Location &amp; Address</th>
              <th className="py-3 px-4 w-[130px]">Capacity</th>
              <th className="py-3 px-4 w-[180px]">Supervisor</th>
              <th className="py-3 px-4 w-[100px]">Status</th>
              <th className="py-3 px-4 w-[90px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {locations.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <p className="text-sm font-medium text-slate-600">No warehouses found</p>
                    <p className="text-xs text-slate-400">Try adjusting your filter or search query.</p>
                  </div>
                </td>
              </tr>
            ) : (
              locations.map((loc) => {
                const isOperational = loc.Status === "active";
                const entityInfo = getOperatingEntityInfo(loc);

                return (
                  <tr
                    key={loc.Location_ID}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    {/* 1. Warehouse Name (Bold on Line 1, Code in small gray on Line 2) */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 leading-tight">
                        {loc.Name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {loc.Code}
                      </div>
                    </td>

                    {/* 2. Operating Entity (Line 1: Company-Owned or Partner; Line 2: Distributor if applicable) */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800 leading-tight">
                        {entityInfo.line1}
                      </div>
                      {entityInfo.line2 && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {entityInfo.line2}
                        </div>
                      )}
                    </td>

                    {/* 3. Location & Address (Line 1: City; Line 2: Short Address) */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800 leading-tight">
                        {loc.City || "Nepal"}
                      </div>
                      <div
                        className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[220px]"
                        title={loc.Address}
                      >
                        {loc.Address}
                      </div>
                    </td>

                    {/* 4. Capacity (e.g. 50,000 Cases) */}
                    <td className="py-3.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {loc.Capacity_Cases ? `${loc.Capacity_Cases.toLocaleString()} Cases` : "N/A"}
                    </td>

                    {/* 5. Supervisor (Line 1: Name; Line 2: Phone number) */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900 leading-tight">
                        {loc.Supervisor_Name || "—"}
                      </div>
                      {loc.Supervisor_Contact && (
                        <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                          {loc.Supervisor_Contact}
                        </div>
                      )}
                    </td>

                    {/* 6. Status (Standard Shadcn Badge for Active) */}
                    <td className="py-3.5 px-4">
                      <Badge variant={isOperational ? "Active" : "neutral"}>
                        {isOperational ? "Active" : "Inactive"}
                      </Badge>
                    </td>

                    {/* 7. Actions (ONLY an Edit ghost button size="sm") */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditWarehouse(loc)}
                      >
                        Edit
                      </Button>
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
