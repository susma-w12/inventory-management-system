"use client";

import React from "react";
import Link from "next/link";
import { Edit2, ExternalLink } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Location, Distributor } from "@/types";
import { calculateInventoryLedger, MOCK_DISTRIBUTORS } from "@/lib/mockData";

interface WarehouseStockDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  location: Location | null;
  onEdit?: (location: Location) => void;
}

export function WarehouseStockDrawer({
  isOpen,
  onClose,
  location,
  onEdit,
}: WarehouseStockDrawerProps) {
  if (!location) return null;

  const linkedDistributor = location.Distributor_ID
    ? MOCK_DISTRIBUTORS.find((d) => d.Distributor_ID === location.Distributor_ID)
    : null;

  const isOperational = location.Status === "active";

  const formatNodeType = (type: string) => {
    switch (type) {
      case "central_warehouse":
        return "Central Mother Godown";
      case "depot":
        return "Regional Buffer Depot";
      case "distributor_warehouse":
        return "Distributor Warehouse";
      case "in_transit":
        return "National Fleet In-Transit";
      default:
        return type;
    }
  };

  // Compute live on-hand stocks held at this node from the inventory ledger
  const allStockRows = calculateInventoryLedger();
  const stockAtNode = allStockRows.map((row) => {
    let baseUnits = 0;

    if (location.Type === "central_warehouse") {
      baseUnits = row.centralQty;
    } else if (location.Type === "depot") {
      baseUnits = row.depotQty;
    } else if (location.Type === "distributor_warehouse") {
      if (location.Distributor_ID && row.distributorQuantities) {
        baseUnits = row.distributorQuantities[location.Distributor_ID] || 0;
      }
    } else if (location.Type === "in_transit") {
      baseUnits = row.inTransitQty;
    }

    const factor = row.caseFactor || 1;
    const cases = Math.floor(baseUnits / factor);
    const remainderUnits = baseUnits % factor;

    return {
      sku: row.skuCode,
      variantName: row.variantName,
      cases,
      remainderUnits,
      baseUnits,
      hasStock: baseUnits !== 0,
    };
  });

  const totalCasesHeld = stockAtNode.reduce((sum, s) => sum + Math.max(0, s.cases), 0);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      width="xl"
      title={
        <div>
          <span className="font-semibold text-base text-slate-900 block">
            {location.Name}
          </span>
          <span className="text-[11px] text-slate-500 block font-normal mt-0.5">
            Node: {location.Code} • {formatNodeType(location.Type)} •{" "}
            <span
              className={
                isOperational
                  ? "text-emerald-600 font-medium"
                  : "text-slate-400 font-medium"
              }
            >
              {isOperational ? "Operational" : "Closed"}
            </span>
          </span>
        </div>
      }
      action={
        onEdit && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(location);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5 text-slate-500" />
            Edit Warehouse
          </button>
        )
      }
    >
      <div className="space-y-5 text-xs">
        {/* 1. Facility Specs & Location */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Warehouse Details
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">Operating Entity</span>
              <span className="font-semibold text-slate-900">
                {linkedDistributor
                  ? `Distributor: ${linkedDistributor.Name}`
                  : "Company-Owned"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">Warehouse Code</span>
              <span className="font-mono font-medium text-slate-800">
                {location.Code}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">City / Municipality</span>
              <span className="font-medium text-slate-800">
                {location.City || "Nepal"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">Address</span>
              <span className="text-slate-800">
                {location.Address}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Capacity & Supervisor */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Capacity &amp; Supervision
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">Total Capacity</span>
              <span className="font-semibold text-slate-900 text-sm">
                {location.Type === "in_transit"
                  ? "N/A"
                  : `${location.Capacity_Cases?.toLocaleString() || "20,000"} Cases`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">Current Stock Held</span>
              <span className="font-semibold text-slate-900 text-sm">
                {totalCasesHeld.toLocaleString()} Cases
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">Supervisor</span>
              <span className="font-medium text-slate-800">
                {location.Type === "in_transit"
                  ? "System Managed"
                  : location.Supervisor_Name || "Warehouse Supervisor"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">Contact Phone</span>
              <span className="font-mono text-slate-800">
                {location.Type === "in_transit"
                  ? "N/A"
                  : location.Supervisor_Contact || "+977-9800000000"}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Live Physical Stock Holdings */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              On-Hand Inventory Balances ({totalCasesHeld} Cases)
            </span>
            <Link
              href="/company-admin/inventory"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
            >
              Full Ledger
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden">
            {stockAtNode.map((item) => (
              <div
                key={item.sku}
                className="p-2.5 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div>
                  <div className="font-medium text-slate-900 text-xs">
                    {item.variantName}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    SKU: {item.sku}
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`font-semibold text-xs ${
                      item.cases > 0
                        ? "text-slate-900"
                        : item.cases < 0
                        ? "text-rose-600"
                        : "text-slate-400"
                    }`}
                  >
                    {item.cases} Cases
                  </span>
                  {item.remainderUnits !== 0 && (
                    <div className="text-[11px] text-slate-400">
                      +{item.remainderUnits} pcs
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
