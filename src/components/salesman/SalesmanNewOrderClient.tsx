"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Store,
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  ClipboardCheck,
  ChevronDown,
  ChevronsUpDown,
  Check,
  X,
  FileText,
  Package,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createSalesmanOrderAction } from "@/app/salesman/orders/actions";
import type {
  SalesmanCatalogItemDto,
  SalesmanNewOrderFormData,
  SalesmanOrderDto,
} from "@/lib/salesman/orders";

interface OrderLineDraft {
  productId: string;
  quantity: number;
}

export function SalesmanNewOrderClient({
  formData,
}: {
  formData: SalesmanNewOrderFormData;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRetailerId = searchParams.get("retailerId") ?? "";

  const { distributorName, retailers, catalog } = formData;

  const [step, setStep] = useState<"build" | "success">("build");
  const [selectedRetailerId, setSelectedRetailerId] = useState<string>(() =>
    initialRetailerId && retailers.some((r) => r.id === initialRetailerId)
      ? initialRetailerId
      : ""
  );
  const [isRetailerPickerOpen, setIsRetailerPickerOpen] = useState(false);
  const [retailerSearch, setRetailerSearch] = useState("");

  // Searchable Product Combobox state
  const [isProductComboOpen, setIsProductComboOpen] = useState(false);
  const [productQuery, setProductQuery] = useState("");
  const productComboRef = useRef<HTMLDivElement>(null);
  const productSearchInputRef = useRef<HTMLInputElement>(null);

  // Ordered line items list
  const [lines, setLines] = useState<OrderLineDraft[]>([]);
  const [note, setNote] = useState("");
  const [createdOrder, setCreatedOrder] = useState<SalesmanOrderDto | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Focus search input when product combobox opens
  useEffect(() => {
    if (isProductComboOpen) {
      const timer = setTimeout(() => {
        productSearchInputRef.current?.focus();
      }, 25);
      return () => clearTimeout(timer);
    }
  }, [isProductComboOpen]);

  // Close product combobox on outside click or Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        productComboRef.current &&
        !productComboRef.current.contains(event.target as Node)
      ) {
        setIsProductComboOpen(false);
    setProductQuery("");
        setProductQuery("");
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsProductComboOpen(false);
    setProductQuery("");
        setProductQuery("");
      }
    }
    if (isProductComboOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProductComboOpen]);

  const selectedRetailer = useMemo(
    () => retailers.find((r) => r.id === selectedRetailerId) ?? null,
    [retailers, selectedRetailerId]
  );

  const filteredRetailers = useMemo(() => {
    const q = retailerSearch.trim().toLowerCase();
    if (!q) return retailers;
    return retailers.filter(
      (r) =>
        r.shopName.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q)
    );
  }, [retailers, retailerSearch]);

  const filteredCatalog = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.variant.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.packSize.toLowerCase().includes(q)
    );
  }, [catalog, productQuery]);

  const catalogById = useMemo(() => {
    const map = new Map<string, SalesmanCatalogItemDto>();
    for (const p of catalog) {
      map.set(p.id, p);
    }
    return map;
  }, [catalog]);

  const orderItems = useMemo(() => {
    return lines
      .map((line) => {
        const product = catalogById.get(line.productId);
        return product ? { product, quantity: line.quantity } : null;
      })
      .filter(
        (
          entry
        ): entry is { product: SalesmanCatalogItemDto; quantity: number } =>
          entry !== null
      );
  }, [lines, catalogById]);

  const totalSkus = orderItems.length;
  const totalCases = orderItems.reduce((sum, item) => sum + item.quantity, 0);

  const addProductLine = (productId: string) => {
    setSubmitError(null);
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === productId);
      if (existing) {
        return prev.map((l) =>
          l.productId === productId
            ? { ...l, quantity: Math.min(999, l.quantity + 1) }
            : l
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
    setIsProductComboOpen(false);
    setProductQuery("");
  };

  const updateLineQty = (productId: string, nextQty: number) => {
    const clamped = Math.max(1, Math.min(999, Math.floor(nextQty || 1)));
    setLines((prev) =>
      prev.map((l) =>
        l.productId === productId ? { ...l, quantity: clamped } : l
      )
    );
  };

  const removeLine = (productId: string) => {
    setLines((prev) => prev.filter((l) => l.productId !== productId));
  };

  const openProductSearch = () => {
    setIsProductComboOpen(true);
    productComboRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const handleSubmitOrder = async () => {
    if (!selectedRetailer || orderItems.length === 0 || isSubmitting) return;
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const result = await createSalesmanOrderAction({
        retailerId: selectedRetailer.id,
        items: orderItems.map((i) => ({
          variantId: i.product.id,
          quantity: i.quantity,
        })),
        note,
      });

      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }

      setCreatedOrder(result.order);
      setStep("success");
      router.refresh();
    } catch {
      setSubmitError("Unable to submit order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForNew = () => {
    setLines([]);
    setNote("");
    setCreatedOrder(null);
    setSelectedRetailerId("");
    setSubmitError(null);
    setStep("build");
  };

  if (step === "success" && createdOrder) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs text-center space-y-4 mt-4">
        <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Order Submitted
          </p>
          <h1 className="text-xl font-bold text-[#162B4C] mt-1 tabular-nums">
            {createdOrder.orderRef}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Sent to {distributorName} for billing &amp; dispatch.
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-3.5 text-left text-xs space-y-2">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Retailer</span>
            <span className="font-semibold text-[#162B4C] text-right">
              {createdOrder.retailerName}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Items Ordered</span>
            <span className="font-semibold text-[#162B4C] tabular-nums">
              {createdOrder.items.length} SKUs &bull;{" "}
              {createdOrder.items.reduce((s, i) => s + i.orderedQty, 0)} Cases
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Status</span>
            <span className="font-semibold text-blue-700">
              {createdOrder.status}
            </span>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <Link
            href={`/salesman/orders/${createdOrder.id}`}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#162B4C] hover:bg-[#1e3a66] text-white text-sm font-semibold"
          >
            <span>View Order Details</span>
          </Link>
          <button
            type="button"
            onClick={handleResetForNew}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 text-[#162B4C] text-xs font-semibold hover:bg-slate-50"
          >
            Create Another Order
          </button>
          <Link
            href="/salesman/orders"
            className="block py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
          >
            Go to My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-4 pb-8">
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <Link
          href="/salesman"
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-base font-bold text-[#162B4C]">
            Create Retailer Order
          </h1>
          <p className="text-xs text-slate-500">
            Select retailer, add SKUs by case quantity, and submit booking
          </p>
        </div>
      </div>

      {/* 1. Retailer Selector */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
          1. Select Retailer *
        </label>
        <button
          type="button"
          onClick={() => setIsRetailerPickerOpen(true)}
          className="w-full flex items-center justify-between gap-2 border border-slate-200 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-left bg-slate-50/60 transition-colors"
        >
          {selectedRetailer ? (
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#162B4C] truncate">
                {selectedRetailer.shopName}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {selectedRetailer.code} &bull; {selectedRetailer.area}
              </p>
            </div>
          ) : (
            <span className="text-sm text-slate-400 flex items-center gap-2">
              <Store className="w-4 h-4" />
              Tap to choose a retailer...
            </span>
          )}
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      </section>

      {/* 2. Add Products (Compact Workbench) */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            2. Add Products
          </p>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
            {totalSkus} {totalSkus === 1 ? "line" : "lines"} added
          </span>
        </div>

        {/* Search & Add Combobox */}
        <div ref={productComboRef} className="relative">
          <button
            type="button"
            role="combobox"
            aria-expanded={isProductComboOpen}
            aria-label="Search and Add Product..."
            onClick={() => setIsProductComboOpen((prev) => !prev)}
            className={cn(
              "w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm rounded-xl border bg-slate-50/60 text-left transition-colors",
              isProductComboOpen
                ? "border-[#162B4C] ring-2 ring-[#162B4C]/10 bg-white"
                : "border-slate-200 hover:border-slate-300"
            )}
          >
            <span className="flex items-center gap-2 text-slate-500 truncate">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Search and Add Product...</span>
            </span>
            <ChevronsUpDown className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {isProductComboOpen && (
            <div className="absolute left-0 right-0 mt-1.5 z-40 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
              {/* Combobox Search Input */}
              <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100 bg-slate-50/70">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  ref={productSearchInputRef}
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Type product name or SKU..."
                  className="w-full text-sm bg-transparent text-[#162B4C] placeholder:text-slate-400 focus:outline-none"
                />
                {productQuery && (
                  <button
                    type="button"
                    onClick={() => setProductQuery("")}
                    className="p-0.5 text-slate-400 hover:text-slate-600"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Combobox Options (No Prices) */}
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                {filteredCatalog.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-slate-500">
                    No matching products found.
                  </div>
                ) : (
                  filteredCatalog.map((product) => {
                    const existingLine = lines.find(
                      (l) => l.productId === product.id
                    );
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => addProductLine(product.id)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="min-w-0 text-xs text-[#162B4C] truncate">
                          <span className="font-mono font-semibold text-slate-600">
                            {product.sku}
                          </span>
                          <span className="text-slate-300 mx-1.5">|</span>
                          <span className="font-semibold">
                            {product.name} {product.variant}
                          </span>
                          <span className="text-slate-300 mx-1.5">|</span>
                          <span className="text-slate-500">
                            {product.packSize}
                          </span>
                        </div>
                        {existingLine ? (
                          <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md tabular-nums">
                            <Check className="w-3 h-3" />
                            {existingLine.quantity}
                          </span>
                        ) : (
                          <Plus className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Line Items List */}
        {orderItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-7 px-4 text-center">
            <Package className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
            <p className="text-xs font-semibold text-[#162B4C]">
              No products added yet
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Use the search box above to add SKUs to this order.
            </p>
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
            {orderItems.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/50 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold text-[#162B4C] truncate">
                    {product.name} {product.variant}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                    {product.sku} &bull;{" "}
                    <span className="font-sans">{product.packSize}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Quantity Stepper */}
                  <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50/70">
                    <button
                      type="button"
                      onClick={() => updateLineQty(product.id, quantity - 1)}
                      disabled={quantity <= 1}
                      className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-[#162B4C] disabled:opacity-40"
                      aria-label={`Decrease ${product.name}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={999}
                      value={quantity}
                      onChange={(e) =>
                        updateLineQty(
                          product.id,
                          parseInt(e.target.value || "1", 10)
                        )
                      }
                      aria-label={`${product.name} cases`}
                      className="w-11 h-7 text-center text-xs font-bold text-[#162B4C] bg-white border-x border-slate-200 tabular-nums focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => updateLineQty(product.id, quantity + 1)}
                      className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-[#162B4C]"
                      aria-label={`Increase ${product.name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="hidden sm:inline text-[11px] font-medium text-slate-500 w-10">
                    {product.unit}
                  </span>

                  {/* Remove Row */}
                  <button
                    type="button"
                    onClick={() => removeLine(product.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    aria-label={`Remove ${product.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* + Add Another Product Button */}
        <div>
          <button
            type="button"
            onClick={openProductSearch}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-slate-300 hover:border-[#162B4C] text-xs font-semibold text-[#162B4C] hover:bg-slate-50 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Another Product</span>
          </button>
        </div>
      </section>

      {/* 3. Review & Submit Section */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3.5">
        {/* Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
          <span className="text-xs font-bold text-[#162B4C] tabular-nums">
            Total: {totalSkus} {totalSkus === 1 ? "SKU" : "SKUs"} | {totalCases}{" "}
            {totalCases === 1 ? "Case" : "Cases"}
          </span>
          <span className="text-[11px] text-slate-500 truncate">
            {selectedRetailer
              ? `For ${selectedRetailer.shopName}`
              : "Select a retailer above to submit"}
          </span>
        </div>

        {/* Optional Order Notes */}
        <div className="space-y-1.5">
          <label
            htmlFor="order-notes"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#162B4C]"
          >
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            <span>Order Notes (Optional)</span>
          </label>
          <textarea
            id="order-notes"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Deliver before 3 PM, shop closes on Saturday..."
            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs text-[#162B4C] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15 focus:border-[#162B4C]"
          />
        </div>

        {submitError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <p className="text-[11px] text-slate-500">
            Order booking only — billing &amp; stock deduction are handled by{" "}
            {distributorName}.
          </p>
          <button
            type="button"
            onClick={handleSubmitOrder}
            disabled={!selectedRetailer || totalSkus === 0 || isSubmitting}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#162B4C] hover:bg-[#1e3a66] disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors shrink-0"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{isSubmitting ? "Submitting..." : "Submit Order"}</span>
          </button>
        </div>
      </section>

      {/* Retailer Picker Modal */}
      {isRetailerPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsRetailerPickerOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 p-4 shadow-2xl max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#162B4C]">
                Choose Retailer
              </h2>
              <button
                type="button"
                onClick={() => setIsRetailerPickerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={retailerSearch}
                onChange={(e) => setRetailerSearch(e.target.value)}
                placeholder="Search shop name, area, or code..."
                className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15"
              />
            </div>

            <div className="overflow-y-auto space-y-2 pr-0.5">
              {filteredRetailers.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  No assigned active retailers found.
                </div>
              ) : (
                filteredRetailers.map((r) => {
                  const active = r.id === selectedRetailerId;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setSelectedRetailerId(r.id);
                        setIsRetailerPickerOpen(false);
                        setSubmitError(null);
                      }}
                      className={cn(
                        "w-full text-left p-3 rounded-xl border transition-colors",
                        active
                          ? "border-[#162B4C] bg-slate-50"
                          : "border-slate-200 hover:bg-slate-50"
                      )}
                    >
                      <p className="text-sm font-bold text-[#162B4C]">
                        {r.shopName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {r.code} &bull; {r.area} &bull; {r.phone}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
