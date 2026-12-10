"use client";

import React from "react";
import {
  Store,
  Phone,
  MapPin,
  FileText,
  Receipt,
  User,
  Edit2,
  Navigation,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Retailer } from "@/types";
import type {
  DistributorRetailerInvoiceSummary,
  DistributorRetailerItem,
} from "@/lib/distributor/retailers";

interface RetailerDetailsSheetProps<T extends Retailer = DistributorRetailerItem> {
  retailer: T | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (retailer: T) => void;
}

export function RetailerDetailsSheet<T extends Retailer = DistributorRetailerItem>({
  retailer,
  isOpen,
  onClose,
  onEdit,
}: RetailerDetailsSheetProps<T>) {
  if (!retailer) return null;

  const isActive = retailer.Status !== "inactive";
  const dbRetailer = retailer as Partial<DistributorRetailerItem>;

  const recentOrders: DistributorRetailerInvoiceSummary[] = Array.isArray(
    dbRetailer.recentInvoices
  )
    ? dbRetailer.recentInvoices
    : [];

  const totalOrderValue = recentOrders.reduce(
    (sum, inv) => sum + (inv.Total_Amount_NPR || 0),
    0
  );

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      width="xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Store className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-base text-slate-900 truncate">
                {retailer.Name}
              </span>
              <Badge variant={isActive ? "Active" : "neutral"}>
                {isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="text-[11px] text-slate-500 font-normal mt-0.5 font-mono">
              {retailer.Code} &bull; {retailer.Beat || retailer.Area}
            </p>
          </div>
        </div>
      }
      description="Retail outlet profile and recent order history"
      action={
        onEdit && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              onClose();
              onEdit(retailer);
            }}
            className="text-xs border-slate-200 text-slate-700 hover:bg-slate-50 h-8"
          >
            <Edit2 className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
            Edit
          </Button>
        )
      }
    >
      <div className="space-y-5 text-xs">
        {/* 1. Store Profile & Tax Registry */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            <span>Store Profile &amp; Registration</span>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Retailer Code
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {retailer.Code}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                PAN / VAT Number
              </span>
              <span className="font-mono font-medium text-slate-800">
                {retailer.PAN_VAT || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Assigned Route / Beat
              </span>
              <span className="font-medium text-slate-900">
                {retailer.Beat || retailer.Area}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Total Completed Orders
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {retailer.Total_Orders ?? recentOrders.length} Orders
              </span>
            </div>
            {dbRetailer.Assigned_Salesman_Name && (
              <div className="col-span-2">
                <span className="text-[11px] text-slate-400 block font-medium">
                  Assigned Salesman
                </span>
                <span className="font-medium text-slate-900">
                  {dbRetailer.Assigned_Salesman_Name}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 2. Contact Info & Delivery Location */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span>Contact Info &amp; Delivery Location</span>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Proprietor Name
              </span>
              <span className="font-semibold text-slate-900">
                {retailer.Proprietor || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                Contact Phone
              </span>
              <span className="font-mono text-slate-800 inline-flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-slate-400" />
                {retailer.Phone}
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-[11px] text-slate-400 block font-medium">
                Physical Address
              </span>
              <span className="text-slate-800 inline-flex items-center gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {retailer.Address}
              </span>
            </div>
            <div className="col-span-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold flex items-center gap-1.5 mb-1">
                <Navigation className="w-3 h-3 text-slate-500" />
                Landmark / Delivery Notes
              </span>
              <p className="text-xs text-slate-700">
                {retailer.Landmark?.trim()
                  ? retailer.Landmark
                  : "No delivery landmark notes recorded."}
              </p>
            </div>
          </div>
        </div>

        {/* 3. Recent Order History */}
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-slate-400" />
              <span>Recent Order History ({recentOrders.length})</span>
            </div>
            {recentOrders.length > 0 && (
              <span className="text-[11px] font-mono font-semibold text-slate-700">
                Total: NPR {totalOrderValue.toLocaleString()}
              </span>
            )}
          </div>

          {recentOrders.length === 0 ? (
            <div className="py-6 text-center border border-slate-100 rounded-lg bg-slate-50/50 text-slate-400 text-xs">
              No recent orders recorded for this outlet.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100">
              {recentOrders.map((inv) => (
                <div key={inv.Invoice_ID} className="p-3 bg-white hover:bg-slate-50/60 transition-colors space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono font-semibold text-slate-900">
                        {inv.Invoice_No}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {inv.Invoice_Date} &bull; {inv.Total_Cases} Cases ({inv.SKU_Count}{" "}
                        {inv.SKU_Count === 1 ? "SKU" : "SKUs"})
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-slate-900">
                        NPR {inv.Total_Amount_NPR.toLocaleString()}
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          inv.Status === "CANCELLED"
                            ? "bg-rose-50 text-rose-700 border-rose-200 text-[10px] mt-0.5"
                            : inv.Status === "DRAFT"
                            ? "bg-slate-50 text-slate-700 border-slate-200 text-[10px] mt-0.5"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] mt-0.5"
                        }
                      >
                        {inv.Status === "CANCELLED"
                          ? "Cancelled"
                          : inv.Status === "DRAFT"
                          ? "Draft"
                          : "Invoiced"}
                      </Badge>
                    </div>
                  </div>

                  {inv.Lines && inv.Lines.length > 0 && (
                    <div className="pt-1.5 border-t border-slate-100 space-y-1">
                      {inv.Lines.map((line, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-[11px] text-slate-600"
                        >
                          <span className="truncate pr-2">
                            {line.Variant_Name}{" "}
                            <span className="font-mono text-slate-400">
                              ({line.SKU_Code})
                            </span>
                          </span>
                          <span className="font-mono shrink-0 text-slate-700">
                            {line.Cases} Cs
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs border-slate-200"
          >
            Close
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
