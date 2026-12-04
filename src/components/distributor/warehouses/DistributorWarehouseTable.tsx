"use client";

import React from "react";
import { Lock, Warehouse } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DistributorWarehouseItem } from "@/lib/distributor/warehouses";

interface DistributorWarehouseTableProps {
  warehouses: DistributorWarehouseItem[];
  togglingId?: string | null;
  onEditWarehouse: (warehouse: DistributorWarehouseItem) => void;
  onToggleStatus: (warehouse: DistributorWarehouseItem) => void;
}

export function DistributorWarehouseTable({
  warehouses,
  togglingId = null,
  onEditWarehouse,
  onToggleStatus,
}: DistributorWarehouseTableProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4 min-w-[220px]">Godown Name</th>
              <th className="py-3 px-4 w-[160px]">Facility Type</th>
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
                  <div className="flex flex-col items-center justify-center space-y-1.5">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-1">
                      <Warehouse className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-slate-600">
                      No godowns found
                    </p>
                    <p className="text-xs text-slate-400">
                      Try adjusting your filter or add a new distributor godown.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              warehouses.map((wh) => {
                const isOperational = wh.status === "ACTIVE";
                const isToggling = togglingId === wh.id;

                return (
                  <tr
                    key={wh.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 leading-tight">
                        {wh.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {wh.code}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800 leading-tight">
                        Distributor Godown
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Distributor-Owned
                      </div>
                    </td>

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

                    <td className="py-3.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {wh.capacityCases
                        ? `${wh.capacityCases.toLocaleString()} Cases`
                        : "—"}
                    </td>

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

                    <td className="py-3.5 px-4">
                      <Badge variant={isOperational ? "Active" : "neutral"}>
                        {wh.status === "ACTIVE"
                          ? "Active"
                          : wh.status === "INACTIVE"
                            ? "Inactive"
                            : "Archived"}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {wh.isSystem ? (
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
