"use client";

import React from "react";
import Link from "next/link";
import { Edit2, ExternalLink } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Distributor, Location } from "@/types";
import { MOCK_DISTRIBUTOR_ORDERS, MOCK_LOCATIONS } from "@/lib/mockData";

interface DistributorDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  distributor: Distributor | null;
  onEdit?: (distributor: Distributor) => void;
}

export function DistributorDetailsDrawer({
  isOpen,
  onClose,
  distributor,
  onEdit,
}: DistributorDetailsDrawerProps) {
  if (!distributor) return null;

  const linkedWarehouse = MOCK_LOCATIONS.find(
    (l) => l.Distributor_ID === distributor.Distributor_ID
  );

  const distributorOrders = MOCK_DISTRIBUTOR_ORDERS.filter(
    (o) => o.Distributor_ID === distributor.Distributor_ID
  );

  const isActive = distributor.Status === "active";

  const getOrderStatusText = (status: string) => {
    switch (status) {
      case "approved":
        return <span className="text-blue-600 font-medium">Approved</span>;
      case "partly_dispatched":
        return <span className="text-amber-600 font-medium">Partly Dispatched</span>;
      case "dispatched":
        return <span className="text-purple-600 font-medium">Dispatched</span>;
      case "completed":
        return <span className="text-emerald-600 font-medium">Completed</span>;
      case "submitted":
        return <span className="text-amber-600 font-medium">Pending Approval</span>;
      case "rejected":
        return <span className="text-red-600 font-medium">Rejected</span>;
      default:
        return <span className="text-slate-500 font-medium capitalize">{status}</span>;
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      width="xl"
      title={
        <div>
          <span className="font-semibold text-base text-slate-900 block">
            {distributor.Name}
          </span>
          <span className="text-[11px] text-slate-500 block font-normal mt-0.5">
            Code: {distributor.Code} • {distributor.Territory || "Authorized Territory"} •{" "}
            <span
              className={
                isActive ? "text-emerald-600 font-medium" : "text-slate-400 font-medium"
              }
            >
              {isActive ? "Active Partner" : "Inactive"}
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
              onEdit(distributor);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5 text-slate-500" />
            Edit Partner
          </button>
        )
      }
    >
      <div className="space-y-5 text-xs">
        {/* 1. Partner Profile & Tax Identification */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Partner Identification
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Sales Territory
              </span>
              <span className="font-semibold text-slate-900 text-sm">
                {distributor.Territory || "General Territory"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                PAN / VAT Registration
              </span>
              <span className="font-mono font-medium text-slate-800 text-sm">
                {distributor.PAN_VAT}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Partner Code
              </span>
              <span className="font-mono font-medium text-slate-800">
                {distributor.Code}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Status
              </span>
              <span
                className={
                  isActive ? "text-emerald-600 font-medium" : "text-slate-400 font-medium"
                }
              >
                {isActive ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Contact Person & Registered Address */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Contact Person &amp; Registered Address
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Contact Person
              </span>
              <span className="font-semibold text-slate-900">
                {distributor.Contact.includes("/")
                  ? distributor.Contact.split("/")[1]?.trim() || distributor.Contact
                  : distributor.Contact}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Contact Phone
              </span>
              <span className="font-mono text-slate-800">
                {distributor.Contact.includes("/")
                  ? distributor.Contact.split("/")[0]?.trim()
                  : distributor.Contact}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Official Email
              </span>
              <span className="text-slate-700">
                {distributor.Email || "accounts@fmcg-distributor.np"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Commercial Address
              </span>
              <span className="text-slate-800">
                {distributor.Address || "Nepal"}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Linked Receiving Warehouse */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Designated Receiving Warehouse
            </span>
            {linkedWarehouse && (
              <span className="text-[11px] font-mono text-slate-400">
                Code: {linkedWarehouse.Code}
              </span>
            )}
          </div>

          {linkedWarehouse ? (
            <div className="pt-1 space-y-1">
              <div className="font-medium text-slate-900 text-sm">
                {linkedWarehouse.Name}
              </div>
              <p className="text-xs text-slate-500">
                {linkedWarehouse.Address}
              </p>
              <div className="text-[11px] text-slate-600 pt-1 flex items-center gap-4">
                <span>Capacity: {linkedWarehouse.Capacity_Cases?.toLocaleString() || "15,000"} Cases</span>
                <span className="text-slate-300">|</span>
                <span>City: {linkedWarehouse.City || "Nepal"}</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic pt-1">
              No designated warehouse linked yet. Assign a warehouse in edit mode.
            </p>
          )}
        </div>

        {/* 4. Recent Purchase Orders */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Recent Purchase Orders ({distributorOrders.length})
            </span>
            <Link
              href="/company-admin/orders"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
            >
              All Orders
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </Link>
          </div>

          {distributorOrders.length === 0 ? (
            <p className="text-xs text-slate-400 italic pt-1">
              No recent orders recorded for this channel partner.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden">
              {distributorOrders.map((ord) => {
                const totalUnits = ord.lines?.reduce((sum, l) => sum + l.Ordered_Qty, 0) || 0;
                return (
                  <div
                    key={ord.Distributor_Order_ID}
                    className="p-2.5 flex items-center justify-between hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <div className="font-mono font-medium text-slate-900 text-xs">
                        {ord.Distributor_Order_ID}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Requested: {ord.Requested_Date} • {ord.lines?.length || 0} SKUs ({totalUnits} units)
                      </div>
                    </div>
                    <div className="text-right">
                      {getOrderStatusText(ord.Status)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Sheet>
  );
}
