"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Plus,
  Minus,
  Trash2,
  Search,
  AlertCircle,
  PackagePlus,
  Check,
  X,
  Boxes,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MOCK_VARIANTS,
  MOCK_PRODUCTS,
  MOCK_VARIANT_UNITS,
  MOCK_DISTRIBUTOR_GODOWN_STOCK,
} from "@/lib/mockData";
import { CartItem } from "./YourOrderCart";

interface OrderRequisitionFormProps {
  cartItems: CartItem[];
  onAddOrUpdateCart: (item: CartItem) => void;
  onUpdateCases: (variantId: string, cases: number) => void;
  onRemoveItem: (variantId: string) => void;
  onClearCart: () => void;
}

export function OrderRequisitionForm({
  cartItems,
  onAddOrUpdateCart,
  onUpdateCases,
  onRemoveItem,
  onClearCart,
}: OrderRequisitionFormProps) {
  const [isComboboxOpen, setIsComboboxOpen] = useState(false);
  const [comboboxSearch, setComboboxSearch] = useState("");
  const comboboxInputRef = useRef<HTMLInputElement>(null);
  const comboboxContainerRef = useRef<HTMLDivElement>(null);

  // Focus search input when combobox opens
  useEffect(() => {
    if (isComboboxOpen) {
      setTimeout(() => {
        comboboxInputRef.current?.focus();
      }, 50);
    } else {
      setComboboxSearch("");
    }
  }, [isComboboxOpen]);

  // Close combobox on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        comboboxContainerRef.current &&
        !comboboxContainerRef.current.contains(event.target as Node)
      ) {
        setIsComboboxOpen(false);
      }
    }
    if (isComboboxOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isComboboxOpen]);

  // Full catalog lookup with conversion factors & Teku Godown stock
  const catalog = useMemo(() => {
    return MOCK_VARIANTS.map((v) => {
      const prod = MOCK_PRODUCTS.find((p) => p.Product_ID === v.Product_ID);
      const unit = MOCK_VARIANT_UNITS.find((u) => u.Variant_ID === v.Variant_ID);
      const godownStock = MOCK_DISTRIBUTOR_GODOWN_STOCK.find(
        (s) => s.variantId === v.Variant_ID
      );
      const factor = unit?.Factor_To_Base || 24;
      const unitName = unit?.Unit_Name || "Case";
      const pricePerCase = (v.Trade_Price || 25) * factor;

      return {
        variantId: v.Variant_ID,
        skuCode: v.SKU_Code,
        name: v.Variant_Name,
        brand: prod?.Brand || "General",
        category: prod?.Category || "Other",
        caseFactor: factor,
        baseUnit: v.Base_Unit,
        caseUnitName: unitName,
        pricePerCase,
        unitTradePrice: v.Trade_Price || 25,
        godownStockCases: godownStock?.cases ?? 0,
        godownStatus: godownStock?.status || "healthy",
        reorderLevelCases: godownStock?.reorderLevelCases || 10,
      };
    });
  }, []);

  // Low stock items from Teku Godown for reorder assist
  const lowStockSuggestions = useMemo(() => {
    return catalog.filter(
      (item) => item.godownStatus === "low_stock" || item.godownStatus === "out_of_stock"
    );
  }, [catalog]);

  // Filtered SKUs for the Combobox search
  const filteredCatalog = useMemo(() => {
    if (!comboboxSearch.trim()) return catalog;
    const q = comboboxSearch.toLowerCase();
    return catalog.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.skuCode.toLowerCase().includes(q) ||
        s.brand.toLowerCase().includes(q)
    );
  }, [catalog, comboboxSearch]);

  const handleSelectSku = (sku: (typeof catalog)[0]) => {
    const existing = cartItems.find((c) => c.variantId === sku.variantId);
    if (existing) {
      onUpdateCases(sku.variantId, existing.cases + 1);
    } else {
      const newItem: CartItem = {
        variantId: sku.variantId,
        name: sku.name,
        skuCode: sku.skuCode,
        brand: sku.brand,
        cases: 1,
        pricePerCase: sku.pricePerCase,
        caseFactor: sku.caseFactor,
        baseUnit: sku.baseUnit,
        lineTotal: sku.pricePerCase * 1,
      };
      onAddOrUpdateCart(newItem);
    }
    setIsComboboxOpen(false);
  };

  const handleQuickAddLowStock = (sku: (typeof catalog)[0]) => {
    const suggested = Math.max(10, sku.reorderLevelCases);
    const existing = cartItems.find((c) => c.variantId === sku.variantId);
    const nextCases = existing ? existing.cases + suggested : suggested;

    const cartItem: CartItem = {
      variantId: sku.variantId,
      name: sku.name,
      skuCode: sku.skuCode,
      brand: sku.brand,
      cases: nextCases,
      pricePerCase: sku.pricePerCase,
      caseFactor: sku.caseFactor,
      baseUnit: sku.baseUnit,
      lineTotal: sku.pricePerCase * nextCases,
    };
    onAddOrUpdateCart(cartItem);
  };

  return (
    <div className="space-y-4">
      {/* 1. Low-Stock Operational Table (White background, standard border, structured rows) */}
      {lowStockSuggestions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
          {/* Header */}
          <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <h3 className="font-semibold text-xs text-slate-900 tracking-tight">
                Low Stock Alerts ({lowStockSuggestions.length} Items)
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              Teku Godown threshold warnings
            </span>
          </div>

          {/* Structured Rows */}
          <div className="divide-y divide-slate-100">
            {lowStockSuggestions.map((item) => {
              const suggested = Math.max(10, item.reorderLevelCases);
              const inCart = cartItems.find((c) => c.variantId === item.variantId);

              return (
                <div
                  key={item.variantId}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-slate-900">
                      {item.name}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono ml-1.5">
                      ({item.skuCode})
                    </span>
                  </div>

                  {/* Current Stock (Red text) */}
                  <div className="shrink-0 text-right px-2">
                    <span className="font-semibold text-rose-600 text-xs">
                      {item.godownStockCases === 0 ? "Out of stock (0 left)" : `${item.godownStockCases} left`}
                    </span>
                  </div>

                  {/* Small Outline Button */}
                  <div className="shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickAddLowStock(item)}
                      className="text-xs h-7.5 px-3 border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 font-medium"
                    >
                      {inCart ? `+ Add ${suggested} Cs` : "Add to Order"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Dynamic Requisition Form Container */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
        {/* Form Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-sm text-slate-900 tracking-tight">
              Order Line Items ({cartItems.length})
            </h2>
            <p className="text-[11px] text-slate-400">
              Wholesale SKU requisition for Teku Godown Facility replenishment
            </p>
          </div>

          {cartItems.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClearCart}
              className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 text-xs font-semibold h-8 px-3 rounded-lg inline-flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </Button>
          )}
        </div>

        {/* 3. The Empty State (Starts completely empty, clean white card without dashed inner box) */}
        {cartItems.length === 0 && !isComboboxOpen && (
          <div className="py-12 text-center flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
              <PackagePlus className="w-5 h-5 text-slate-500" />
            </div>
            <div>
              <h3 className="font-bold text-xs text-slate-800">
                No products added to this order yet
              </h3>
              <p className="text-[11px] text-slate-400 max-w-sm mt-0.5">
                Click below to search and add SKUs from the master catalog, or select a low-stock suggestion above.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => setIsComboboxOpen(true)}
              className="bg-[#162B4C] hover:bg-[#1E3A66] text-white font-semibold text-xs h-9 px-5 rounded-xl shadow-xs inline-flex items-center gap-2 mt-1 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product to Order</span>
            </Button>
          </div>
        )}

        {/* 4. Active Line Item Rows */}
        {cartItems.length > 0 && (
          <div className="space-y-2.5">
            {cartItems.map((item) => {
              const stock = catalog.find((s) => s.variantId === item.variantId);

              return (
                <div
                  key={item.variantId}
                  className="p-3.5 border border-slate-200 rounded-xl bg-white hover:border-slate-300 transition-colors space-y-2.5"
                >
                  {/* Line 1: Bold SKU Name, small gray SKU Code, Teku Godown Stock badge, and Remove Trash */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <span className="font-bold text-xs text-slate-900">
                        {item.name}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        ({item.skuCode})
                      </span>

                      {/* Teku Godown Stock badge */}
                      {stock?.godownStatus === "healthy" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {stock.godownStockCases} Cases On-hand
                        </span>
                      )}
                      {stock?.godownStatus === "low_stock" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                          {stock.godownStockCases} Cases (Low Stock)
                        </span>
                      )}
                      {stock?.godownStatus === "out_of_stock" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          Out of Stock
                        </span>
                      )}
                    </div>

                    {/* Remove button */}
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.variantId)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors shrink-0"
                      title="Remove line"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Line 2: Stepper [-] [ Input ] [+], case conversion (1 Case = 24 pcs), and Line Total in NPR right-aligned */}
                  <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100">
                    <div className="flex items-center gap-3">
                      {/* Stepper with direct numeric input */}
                      <div className="flex items-center border border-slate-300 rounded-lg bg-slate-50 overflow-hidden h-7.5 shadow-2xs">
                        <button
                          type="button"
                          onClick={() => onUpdateCases(item.variantId, item.cases - 1)}
                          className="w-7 h-full text-xs font-bold text-slate-600 hover:bg-slate-200 hover:text-slate-900 flex items-center justify-center transition-colors"
                          aria-label="Decrease cases"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min="1"
                          value={item.cases || ""}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            onUpdateCases(item.variantId, isNaN(val) ? 0 : Math.max(0, val));
                          }}
                          onBlur={() => {
                            if (!item.cases || item.cases < 1) {
                              onUpdateCases(item.variantId, 1);
                            }
                          }}
                          className="w-12 h-full text-center text-xs font-bold text-slate-900 bg-white border-x border-slate-200 focus:outline-none focus:ring-1 focus:ring-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => onUpdateCases(item.variantId, item.cases + 1)}
                          className="w-7 h-full text-xs font-bold text-slate-600 hover:bg-slate-200 hover:text-slate-900 flex items-center justify-center transition-colors"
                          aria-label="Increase cases"
                        >
                          +
                        </button>
                      </div>

                      <span className="text-xs text-slate-500 font-medium">
                        Cases{" "}
                        <span className="text-[11px] text-slate-400">
                          (1 Case = {item.caseFactor} {item.baseUnit}s)
                        </span>
                      </span>
                    </div>

                    {/* Line Total NPR right-aligned */}
                    <div className="text-right">
                      <span className="text-[11px] text-slate-400 mr-2 font-mono">
                        @ NPR {item.pricePerCase.toLocaleString()} / cs
                      </span>
                      <span className="font-extrabold text-xs text-slate-900 font-mono">
                        NPR {item.lineTotal.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 5. The Add Product Action: Searchable Combobox Dropdown */}
        <div ref={comboboxContainerRef} className="pt-2">
          {isComboboxOpen ? (
            <div className="border border-slate-300 rounded-xl bg-slate-50 p-3 shadow-xs space-y-2 animate-in fade-in duration-150">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span className="flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-blue-600" />
                  Select SKU from Master Catalog
                </span>
                <button
                  type="button"
                  onClick={() => setIsComboboxOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Type-ahead Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={comboboxInputRef}
                  type="text"
                  value={comboboxSearch}
                  onChange={(e) => setComboboxSearch(e.target.value)}
                  placeholder="Type SKU name, code (e.g. MAG-70G, Wai Wai)..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 font-medium"
                />
              </div>

              {/* Dropdown Options List */}
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 bg-white border border-slate-200 rounded-lg">
                {filteredCatalog.length === 0 ? (
                  <div className="py-4 text-center text-xs text-slate-400">
                    No matching SKUs found.
                  </div>
                ) : (
                  filteredCatalog.map((sku) => {
                    const alreadyAdded = cartItems.some(
                      (c) => c.variantId === sku.variantId
                    );

                    return (
                      <button
                        key={sku.variantId}
                        type="button"
                        onClick={() => handleSelectSku(sku)}
                        className="w-full text-left p-2.5 hover:bg-slate-50/80 transition-colors flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 truncate">
                              {sku.name}
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                              ({sku.skuCode})
                            </span>
                            {alreadyAdded && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-blue-50 text-blue-700">
                                In Order
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            1 Case = {sku.caseFactor} {sku.baseUnit}s &bull; NPR{" "}
                            {sku.pricePerCase.toLocaleString()} / case
                          </div>
                        </div>

                        {/* Teku Godown Stock Badge in Dropdown */}
                        <div className="shrink-0 text-right">
                          {sku.godownStatus === "healthy" && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              {sku.godownStockCases} Cases On-hand
                            </span>
                          )}
                          {sku.godownStatus === "low_stock" && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              {sku.godownStockCases} Cases (Low)
                            </span>
                          )}
                          {sku.godownStatus === "out_of_stock" && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              Out of Stock
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            cartItems.length > 0 && (
              <Button
                type="button"
                onClick={() => setIsComboboxOpen(true)}
                className="w-full bg-[#162B4C] hover:bg-[#1E3A66] text-white font-semibold text-xs h-9 rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product to Order</span>
              </Button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
