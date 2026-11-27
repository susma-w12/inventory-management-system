"use client";

import React, { useState } from "react";
import {
  ShoppingCart,
  Trash2,
  MapPin,
  Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CartItem {
  variantId: string;
  name: string;
  skuCode: string;
  brand: string;
  cases: number;
  pricePerCase: number;
  caseFactor: number;
  baseUnit: string;
  lineTotal: number;
}

interface YourOrderCartProps {
  items: CartItem[];
  onUpdateCases: (variantId: string, cases: number) => void;
  onRemoveItem: (variantId: string) => void;
  onClearCart: () => void;
  onSubmitOrder: (remarks: string) => void;
  isSubmitting?: boolean;
  destination?: string;
}

export function YourOrderCart({
  items,
  onUpdateCases,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
  isSubmitting = false,
  destination = "Kathmandu Suppliers • Main Depot (Teku Godown)",
}: YourOrderCartProps) {
  const [remarks, setRemarks] = useState(
    "Standard weekly stock replenishment for Teku Godown."
  );
  const [isNotesExpanded, setIsNotesExpanded] = useState(false);

  const totalItems = items.length;
  const totalCases = items.reduce((sum, item) => sum + item.cases, 0);
  const subtotalNPR = items.reduce((sum, item) => sum + item.lineTotal, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    onSubmitOrder(remarks);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4.5 sticky top-4">
      {/* 1. Header: Shopping Cart Icon, Title & Items Count Badge */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <ShoppingCart className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-900 tracking-tight leading-none">
              Your order
            </h3>
            <span className="text-[11px] text-slate-400 font-medium">
              Primary Replenishment
            </span>
          </div>
        </div>

        <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-semibold tracking-tight">
          {totalItems} {totalItems === 1 ? "item" : "items"}
        </span>
      </div>

      {/* 2. Items List */}
      <div className="space-y-3 max-h-[340px] overflow-y-auto pr-0.5 divide-y divide-slate-100">
        {items.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-slate-600">Your cart is empty</p>
            <p className="text-[11px] text-slate-400 max-w-[200px] mx-auto">
              Add products from the requisition form on the left.
            </p>
          </div>
        ) : (
          items.map((item, idx) => (
            <div
              key={item.variantId}
              className={`flex items-center justify-between gap-2.5 ${
                idx > 0 ? "pt-3" : ""
              }`}
            >
              {/* Product Info */}
              <div className="min-w-0 flex-1">
                <h4 className="font-semibold text-xs text-slate-900 truncate" title={item.name}>
                  {item.name}
                </h4>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono mt-0.5">
                  <span>({item.skuCode})</span>
                  <span className="text-slate-300">&bull;</span>
                  <span className="text-slate-500 font-sans">
                    1 Cs = {item.caseFactor} {item.baseUnit}s
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                  NPR {item.pricePerCase.toLocaleString()} &times; {item.cases} {item.cases === 1 ? "case" : "cases"}
                </div>
              </div>

              {/* Stepper + Trash Button */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden h-7">
                  <button
                    type="button"
                    onClick={() => onUpdateCases(item.variantId, item.cases - 1)}
                    className="w-6 h-full text-xs font-bold text-slate-600 hover:bg-slate-200 hover:text-slate-900 flex items-center justify-center transition-colors"
                    aria-label="Decrease cases"
                  >
                    -
                  </button>
                  <span className="w-7 text-center text-xs font-bold text-slate-900 bg-white h-full flex items-center justify-center border-x border-slate-200">
                    {item.cases}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateCases(item.variantId, item.cases + 1)}
                    className="w-6 h-full text-xs font-bold text-slate-600 hover:bg-slate-200 hover:text-slate-900 flex items-center justify-center transition-colors"
                    aria-label="Increase cases"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.variantId)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                  title="Remove item"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 3. Subtotal Row */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-slate-800">Subtotal</span>
          {totalCases > 0 && (
            <span className="text-[11px] text-slate-400 ml-1.5">
              ({totalCases} total cases)
            </span>
          )}
        </div>
        <span className="text-base font-extrabold text-slate-900 tracking-tight">
          NPR {subtotalNPR.toLocaleString()}
        </span>
      </div>

      {/* 4. Delivery Destination Box */}
      <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-100 text-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="font-semibold text-slate-700 text-[11px]">
                Delivery Destination
              </div>
              <div className="text-slate-900 font-medium text-xs truncate">
                {destination}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsNotesExpanded(!isNotesExpanded)}
            className="text-[11px] font-semibold text-blue-600 hover:underline shrink-0"
          >
            {isNotesExpanded ? "Hide Note" : "Add Note"}
          </button>
        </div>

        {/* Expandable Delivery Notes */}
        {isNotesExpanded && (
          <div className="mt-2.5 pt-2 border-t border-slate-200/70">
            <label className="text-[10px] font-medium text-slate-500 block mb-1">
              PO Remarks / Dispatch instructions:
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Urgent weekend replenishment..."
              className="w-full text-xs h-7 px-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        )}
      </div>

      {/* 5. Submit Order CTA (Solid dark slate when items present, clean gray when empty) */}
      <div className="pt-2">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={items.length === 0 || isSubmitting}
          className={cn(
            "w-full font-semibold h-10 rounded-xl text-xs flex items-center justify-center transition-colors",
            items.length > 0 && !isSubmitting
              ? "bg-[#162B4C] hover:bg-[#1E3A66] text-white shadow-xs cursor-pointer"
              : "bg-slate-200 text-slate-400 hover:bg-slate-200 cursor-not-allowed border-0 shadow-none"
          )}
        >
          Submit Order
        </Button>
      </div>
    </div>
  );
}
