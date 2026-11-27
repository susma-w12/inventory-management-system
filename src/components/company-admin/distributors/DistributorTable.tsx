"use client";

import React from "react";
import { Distributor } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface DistributorTableProps {
  distributors: Distributor[];
  onDistributorClick: (distributor: Distributor) => void;
  onEditDistributor?: (distributor: Distributor) => void;
}

export function DistributorTable({
  distributors,
  onDistributorClick,
  onEditDistributor,
}: DistributorTableProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4 min-w-[220px]">Distributor Name</th>
              <th className="py-3 px-4 w-[130px]">Partner Code</th>
              <th className="py-3 px-4 min-w-[180px]">Territory</th>
              <th className="py-3 px-4 w-[140px]">PAN / VAT No.</th>
              <th className="py-3 px-4 w-[100px]">Status</th>
              <th className="py-3 px-4 w-[170px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {distributors.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <p className="text-sm font-medium text-slate-600">No distributors found</p>
                    <p className="text-xs text-slate-400">Try adjusting your territory filter or search query.</p>
                  </div>
                </td>
              </tr>
            ) : (
              distributors.map((dist) => {
                const isActive = dist.Status === "active";

                return (
                  <tr
                    key={dist.Distributor_ID}
                    onClick={() => onDistributorClick(dist)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    {/* 1. Distributor Name */}
                    <td className="py-3.5 px-4 font-medium text-slate-900">
                      {dist.Name}
                    </td>

                    {/* 2. Partner Code */}
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-700 text-xs">
                      {dist.Code}
                    </td>

                    {/* 3. Sales Territory */}
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {dist.Territory || "General Territory"}
                    </td>

                    {/* 4. PAN / VAT */}
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {dist.PAN_VAT}
                    </td>

                    {/* 5. Status (Standard Shadcn Badge) */}
                    <td className="py-3.5 px-4">
                      <Badge variant={isActive ? "Active" : "neutral"}>
                        {isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>

                    {/* 6. Actions (Standard size="sm") */}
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
                        {onEditDistributor && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onEditDistributor(dist)}
                          >
                            Edit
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
