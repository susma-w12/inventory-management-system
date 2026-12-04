"use client";

import React from "react";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CompanyWarehouseItem } from "@/lib/company-admin/warehouses";

interface WarehouseTableProps {
  warehouses: CompanyWarehouseItem[];
  togglingId?: string | null;
  onEditWarehouse: (warehouse: CompanyWarehouseItem) => void;
  onToggleStatus: (warehouse: CompanyWarehouseItem) => void;
}

function getWarehouseTypeMeta(wh: CompanyWarehouseItem) {
  if (wh.type === "IN_TRANSIT" || wh.isSystem) {
    return { line1: "In Transit", line2: "System-Managed" };
  }
  if (wh.type === "DISTRIBUTOR_GODOWN" || wh.ownership === "DISTRIBUTOR") {
    return {
      line1: "Distributor Godown",
      line2: wh.ownerOrganizationName || "Distributor-Owned",
    };
  }
  if (wh.type === "CENTRAL_WAREHOUSE") {
    return { line1: "Central Warehouse", line2: "Company-Owned" };
  }
  return { line1: "Depot", line2: "Company-Owned" };
}

export function WarehouseTable({
  warehouses,
  togglingId = null,
  onEditWarehouse,
  onToggleStatus,
}: WarehouseTableProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4 min-w-[220px]">Warehouse Name</th>
              <th className="py-3 px-4 w-[180px]">Warehouse Type</th>
              <th className="py-3 px-4 min-w-[200px]">Location &amp; Address</th>
              <th className="py-3 px-4 w-[130px]">Capacity</th>
              <th className="py-3 px-4 w-[180px]">Supervisor</th>
              <th className="py-3 px-4 w-[100px]">Status</th>
              <th className="py-3 px-4 w-[150px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {warehouses.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <p className="text-sm font-medium text-slate-600">
                      No warehouses found
                    </p>
                    <p className="text-xs text-slate-400">
                      Try adjusting your filter or add a new warehouse.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              warehouses.map((wh) => {
                const isOperational = wh.status === "ACTIVE";
                const isReadOnlyFacility =
                  wh.isReadOnly ||
                  wh.isSystem ||
                  wh.type === "IN_TRANSIT" ||
                  wh.type === "DISTRIBUTOR_GODOWN" ||
                  wh.ownership === "DISTRIBUTOR";
                const isToggling = togglingId === wh.id;
                const typeMeta = getWarehouseTypeMeta(wh);

                return (
                  <tr
                    key={wh.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    {/* 1. Warehouse Name (Bold on Line 1, Code in small gray on Line 2) */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 leading-tight">
                        {wh.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {wh.code}
                      </div>
                    </td>

                    {/* 2. Warehouse Type */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800 leading-tight">
                        {typeMeta.line1}
                      </div>
                      {typeMeta.line2 && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {typeMeta.line2}
                        </div>
                      )}
                    </td>

                    {/* 3. Location & Address */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800 leading-tight">
                        {wh.city || "Nepal"}
                      </div>
                      <div
                        className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[220px]"
                        title={wh.address}
                      >
                        {wh.address}
                      </div>
                    </td>

                    {/* 4. Capacity */}
                    <td className="py-3.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {wh.capacityCases
                        ? `${wh.capacityCases.toLocaleString()} Cases`
                        : "—"}
                    </td>

                    {/* 5. Supervisor */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900 leading-tight">
                        {wh.supervisorName || "—"}
                      </div>
                      {wh.supervisorContact && (
                        <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                          {wh.supervisorContact}
                        </div>
                      )}
                    </td>

                    {/* 6. Status */}
                    <td className="py-3.5 px-4">
                      <Badge variant={isOperational ? "Active" : "neutral"}>
                        {wh.status === "ACTIVE"
                          ? "Active"
                          : wh.status === "INACTIVE"
                          ? "Inactive"
                          : "Archived"}
                      </Badge>
                    </td>

                    {/* 7. Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {isReadOnlyFacility ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                          <Lock className="w-3 h-3" />
                          Read-only
                        </span>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isToggling}
                            onClick={() => onEditWarehouse(wh)}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isToggling}
                            onClick={() => onToggleStatus(wh)}
                            className={
                              isOperational
                                ? "text-amber-700 hover:text-amber-800 hover:bg-amber-50"
                                : "text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50"
                            }
                          >
                            {isToggling
                              ? "..."
                              : isOperational
                              ? "Deactivate"
                              : "Activate"}
                          </Button>
                        </div>
                      )}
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
