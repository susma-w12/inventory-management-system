"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Boxes,
  Search,
  ShoppingCart,
  AlertTriangle,
  Clock,
  Banknote,
  Building2,
  ChevronsUpDown,
  Check,
  MoreHorizontal,
  FileText,
  X,
  CheckCircle2,
  Plus,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddOpeningStockModal } from "@/components/company-admin/inventory/AddOpeningStockModal";
import { ImportWizardModal } from "@/components/company-admin/shared/ImportWizardModal";
import {
  addDistributorOpeningStockAction,
  importDistributorOpeningStockAction,
} from "./actions";
import type { DistributorGodownStockItem, OpeningStockInput } from "@/types";
import type { DistributorInventoryPageData } from "@/lib/distributor/inventory";

interface WarehouseOption {
  id: string;
  name: string;
  code: string;
  badge: string;
}

const MONTH_ABBR = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function isExpiringWithin90Days(expiryDateStr: string): boolean {
  if (!expiryDateStr || expiryDateStr === "2099-12-31") return false;
  const expMs = new Date(`${expiryDateStr}T00:00:00`).getTime();
  if (isNaN(expMs)) return false;
  const diffDays = Math.ceil((expMs - Date.now()) / (1000 * 60 * 60 * 24));
  return diffDays <= 90 && diffDays >= 0;
}

function formatExpiryMonthYear(expiryDateStr: string): string {
  const d = new Date(`${expiryDateStr}T00:00:00`);
  if (isNaN(d.getTime())) return expiryDateStr;
  return `${MONTH_ABBR[d.getMonth()]} ${d.getFullYear()}`;
}

interface InventoryClientProps {
  initialData: DistributorInventoryPageData;
}

export function InventoryClient({ initialData }: InventoryClientProps) {
  const router = useRouter();
  const stockItems = initialData.stockItems;
  const WAREHOUSE_OPTIONS: WarehouseOption[] = useMemo(
    () => [
      {
        id: "all",
        name: "All Warehouses",
        code: "Multi-Facility View",
        badge: "All Facilities",
      },
      ...initialData.warehouses,
    ],
    [initialData.warehouses]
  );

  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("all");
  const [warehouseSearch, setWarehouseSearch] = useState<string>("");
  const [warehouseComboOpen, setWarehouseComboOpen] = useState<boolean>(false);
  const warehouseComboRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<
    "all" | "healthy" | "low_stock" | "out_of_stock"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");

  // 3-dot row action menu state
  const [activeMenu, setActiveMenu] = useState<{
    key: string;
    item: DistributorInventoryPageData["stockItems"][number];
    top: number;
    left: number;
  } | null>(null);
  const [ledgerItem, setLedgerItem] =
    useState<DistributorGodownStockItem | null>(null);
  const [toastState, setToastState] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isAddOpeningStockModalOpen, setIsAddOpeningStockModalOpen] =
    useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isSubmittingOpening, setIsSubmittingOpening] = useState(false);

  const handleRecordOpeningStock = async (
    data: OpeningStockInput
  ): Promise<boolean> => {
    setIsSubmittingOpening(true);
    try {
      const res = await addDistributorOpeningStockAction({
        variantId: data.variantId,
        warehouseId: data.locationId,
        cases: data.cases,
        quantityBase: data.quantityBase,
        reorderLevelCases: data.reorderLevelCases ?? null,
        batchCode: data.batchCode || null,
        mfgDate: data.mfgDate || null,
        expiryDate: data.expiryDate || null,
        referenceNo: data.referenceNo || null,
        remarks: data.remarks || null,
      });

      if (!res.ok) {
        setToastState({
          type: "error",
          message: res.error || "Unable to record opening stock.",
        });
        return false;
      }

      setToastState({
        type: "success",
        message: `Credited ${data.cases} Cases (${data.quantityBase.toLocaleString()} units) of ${data.variantName} to ${data.locationName}.`,
      });
      router.refresh();
      return true;
    } finally {
      setIsSubmittingOpening(false);
    }
  };

  const handleImportInventory = async (
    rows: OpeningStockInput[],
    filename: string
  ) => {
    const res = await importDistributorOpeningStockAction(
      rows.map((r) => ({
        variantId: r.variantId,
        warehouseId: r.locationId,
        cases: r.cases,
        quantityBase: r.quantityBase,
        batchCode: r.batchCode || null,
        mfgDate: r.mfgDate || null,
        expiryDate: r.expiryDate || null,
        referenceNo: r.referenceNo || null,
        remarks: r.remarks || null,
      }))
    );

    if (!res.ok) {
      setToastState({
        type: "error",
        message: res.error || `Failed to import opening stock from "${filename}".`,
      });
      return;
    }

    const totalCases = rows.reduce((sum, r) => sum + r.cases, 0);
    setToastState({
      type: "success",
      message: `Imported ${res.data?.importedCount ?? rows.length} opening stock ${
        rows.length === 1 ? "line" : "lines"
      } (${totalCases.toLocaleString()} cases) from "${filename}".`,
    });
    router.refresh();
  };

  // Close combobox when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        warehouseComboRef.current &&
        !warehouseComboRef.current.contains(event.target as Node)
      ) {
        setWarehouseComboOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 1. Overall Metrics across ALL Warehouses (Constant KPIs for entire distribution operation)
  const totalCasesAll = useMemo(
    () => stockItems.reduce((sum, item) => sum + item.cases, 0),
    [stockItems]
  );
  const totalBaseUnitsAll = useMemo(
    () => stockItems.reduce((sum, item) => sum + item.quantityBase, 0),
    [stockItems]
  );
  const totalInventoryValueAll = useMemo(
    () =>
      stockItems.reduce(
        (sum, item) => sum + item.cases * (item.ratePerCase || 0),
        0
      ),
    [stockItems]
  );
  const allLowStockCount = useMemo(
    () => stockItems.filter((i) => i.status === "low_stock").length,
    [stockItems]
  );
  const allOutOfStockCount = useMemo(
    () => stockItems.filter((i) => i.status === "out_of_stock").length,
    [stockItems]
  );
  const expiryRiskBatchCount = useMemo(
    () =>
      stockItems.filter(
        (i) => i.cases > 0 && isExpiringWithin90Days(i.expiryDate)
      ).length,
    [stockItems]
  );

  // 2. Warehouse Filter logic
  const activeWarehouseObj = useMemo(() => {
    return (
      WAREHOUSE_OPTIONS.find((w) => w.id === selectedWarehouse) ||
      WAREHOUSE_OPTIONS[0]
    );
  }, [selectedWarehouse, WAREHOUSE_OPTIONS]);

  const filteredWarehouses = useMemo(() => {
    if (!warehouseSearch.trim()) return WAREHOUSE_OPTIONS;
    const q = warehouseSearch.toLowerCase();
    return WAREHOUSE_OPTIONS.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.code.toLowerCase().includes(q) ||
        w.badge.toLowerCase().includes(q)
    );
  }, [warehouseSearch, WAREHOUSE_OPTIONS]);

  const warehouseItems = useMemo(() => {
    if (selectedWarehouse === "all") return stockItems;
    return stockItems.filter(
      (item) => item.warehouseId === selectedWarehouse
    );
  }, [stockItems, selectedWarehouse]);

  // Tab counts dynamically based on active warehouse selection
  const tabCounts = useMemo(() => {
    return {
      all: warehouseItems.length,
      healthy: warehouseItems.filter((i) => i.status === "healthy").length,
      low_stock: warehouseItems.filter((i) => i.status === "low_stock").length,
      out_of_stock: warehouseItems.filter((i) => i.status === "out_of_stock")
        .length,
    };
  }, [warehouseItems]);

  // Filtered items (Warehouse + Tab + Search)
  const filteredItems = useMemo(() => {
    return warehouseItems.filter((item) => {
      if (activeTab === "healthy" && item.status !== "healthy") return false;
      if (activeTab === "low_stock" && item.status !== "low_stock") return false;
      if (activeTab === "out_of_stock" && item.status !== "out_of_stock")
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.variantName.toLowerCase().includes(q);
        const matchesCode = item.skuCode.toLowerCase().includes(q);
        const matchesBatch = item.batchCode.toLowerCase().includes(q);
        const matchesCat = item.category.toLowerCase().includes(q);
        const matchesWh = (item.warehouseName || "").toLowerCase().includes(q);
        return (
          matchesName || matchesCode || matchesBatch || matchesCat || matchesWh
        );
      }
      return true;
    });
  }, [warehouseItems, activeTab, searchQuery]);

  // Show "Warehouse" column only when "All Warehouses" is selected; hide when specific facility is selected
  const showWarehouseCol = selectedWarehouse === "all";

  return (
    <div className="space-y-5">
      {/* Toast Feedback */}
      {toastState && (
        <div
          className={`px-4 py-3 rounded-lg text-xs flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2 border ${
            toastState.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {toastState.type === "error" ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span className="font-medium">{toastState.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastState(null)}
            className={`p-0.5 rounded ${
              toastState.type === "error"
                ? "text-rose-600 hover:text-rose-800"
                : "text-emerald-600 hover:text-emerald-800"
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inventory Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Physical on-hand inventory balances across your distribution facilities.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsImportModalOpen(true)}
            className="text-xs bg-white border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 mr-1.5" />
            Import CSV
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setIsAddOpeningStockModalOpen(true)}
            className="bg-slate-900 hover:bg-slate-800 text-white shadow-xs text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Opening Stock
          </Button>
        </div>
      </div>

      {/* 4 Compact Bento KPI Cards (Always reflects totals across ALL warehouses) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total On-Hand Stock */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Boxes className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Total On-Hand Stock
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {totalCasesAll} Cases
            </div>
            <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
              {totalBaseUnitsAll.toLocaleString()} Base Units
            </div>
          </div>
        </div>

        {/* Card 2: Inventory Value */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Banknote className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Inventory Value
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              NPR {totalInventoryValueAll.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Across all warehouses
            </div>
          </div>
        </div>

        {/* Card 3: Action Required */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-amber-50/70 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Action Required
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {allOutOfStockCount + allLowStockCount} SKUs
            </div>
            <div className="text-[11px] text-amber-700 font-medium mt-0.5">
              {allOutOfStockCount} Stockout | {allLowStockCount} Low Stock
            </div>
          </div>
        </div>

        {/* Card 4: Expiry Risk */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-rose-50/70 border border-rose-200/70 text-rose-700 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Expiry Risk
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {expiryRiskBatchCount}{" "}
              {expiryRiskBatchCount === 1 ? "Batch" : "Batches"}
            </div>
            <div className="text-[11px] text-rose-600 font-medium mt-0.5">
              Expiring &lt; 90 Days
            </div>
          </div>
        </div>
      </div>

      {/* Filter Row: Tabs (Left) + Warehouse Combobox & Search (Right) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-medium text-slate-600 w-fit overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "all"
                ? "bg-white text-slate-900 font-semibold shadow-2xs"
                : "hover:text-slate-900"
            }`}
          >
            All Stock ({tabCounts.all})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("healthy")}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "healthy"
                ? "bg-white text-slate-900 font-semibold shadow-2xs"
                : "hover:text-slate-900"
            }`}
          >
            Available ({tabCounts.healthy})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("low_stock")}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "low_stock"
                ? "bg-white text-slate-900 font-semibold shadow-2xs"
                : "hover:text-slate-900"
            }`}
          >
            Low Stock ({tabCounts.low_stock})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("out_of_stock")}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "out_of_stock"
                ? "bg-white text-slate-900 font-semibold shadow-2xs"
                : "hover:text-slate-900"
            }`}
          >
            Stockouts ({tabCounts.out_of_stock})
          </button>
        </div>

        {/* Right Actions: Searchable Warehouse Combobox & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Searchable Warehouse Combobox Dropdown */}
          <div className="relative" ref={warehouseComboRef}>
            <button
              type="button"
              onClick={() => {
                setWarehouseComboOpen(!warehouseComboOpen);
                if (!warehouseComboOpen) setWarehouseSearch("");
              }}
              className="h-9 px-3 text-xs bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300 flex items-center justify-between gap-2.5 min-w-[210px] shadow-2xs font-medium rounded-lg transition-colors cursor-pointer"
              title="Filter by warehouse facility"
            >
              <div className="flex items-center gap-2 truncate">
                <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="truncate">{activeWarehouseObj.name}</span>
              </div>
              <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {/* Dropdown Menu Popover */}
            {warehouseComboOpen && (
              <div className="absolute right-0 mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-lg z-30 py-1.5 animate-in fade-in zoom-in-95 duration-100">
                <div className="p-2 border-b border-slate-100">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search warehouses..."
                      value={warehouseSearch}
                      onChange={(e) => setWarehouseSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white placeholder:text-slate-400"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="max-h-56 overflow-y-auto py-1">
                  {filteredWarehouses.length === 0 ? (
                    <div className="px-3 py-3 text-center text-xs text-slate-400">
                      No warehouses match your search.
                    </div>
                  ) : (
                    filteredWarehouses.map((wh) => {
                      const isSelected = selectedWarehouse === wh.id;
                      return (
                        <button
                          key={wh.id}
                          type="button"
                          onClick={() => {
                            setSelectedWarehouse(wh.id);
                            setWarehouseComboOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-slate-50 text-slate-900 font-semibold"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span>{wh.name}</span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-normal">
                              {wh.code} &bull; {wh.badge}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKU name, code, batch..."
              className="pl-9 text-xs h-9 bg-white border-slate-200 placeholder:text-slate-400"
            />
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4 min-w-[200px]">
                  SKU Code &amp; Item Name
                </th>
                <th className="py-3 px-4 min-w-[130px]">Category</th>
                {showWarehouseCol && (
                  <th className="py-3 px-4 min-w-[155px]">Warehouse</th>
                )}
                <th className="py-3 px-4 min-w-[130px]">On-Hand Stock</th>
                <th className="py-3 px-4 min-w-[130px]">Stock Value</th>
                <th className="py-3 px-4 min-w-[170px]">Active Batch</th>
                <th className="py-3 px-4 min-w-[115px]">Reorder Level</th>
                <th className="py-3 px-4 min-w-[105px]">Status</th>
                <th className="py-3 px-4 min-w-[130px]">Last Updated</th>
                <th className="py-3 px-4 w-16 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={showWarehouseCol ? 10 : 9}
                    className="py-12 text-center text-slate-400"
                  >
                    No inventory records match this filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const rowKey = `${item.variantId}-${
                    item.warehouseId || item.batchCode
                  }`;
                  const isMenuOpen = activeMenu?.key === rowKey;
                  const tracksBatch =
                    item.tracksBatch ?? item.batchCode !== "UNBATCHED";
                  const tracksExpiry =
                    item.tracksExpiry ?? Boolean(item.expiryDate);
                  const expiringSoon =
                    tracksExpiry &&
                    item.cases > 0 &&
                    Boolean(item.expiryDate) &&
                    isExpiringWithin90Days(item.expiryDate);
                  const batchCount =
                    item.batchCount ?? (tracksBatch ? 1 : 0);
                  const stockValue = item.cases * (item.ratePerCase || 0);

                  return (
                    <tr
                      key={rowKey}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      {/* 1. Item & SKU */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {item.variantName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {item.skuCode} &bull; {item.brand} (1{" "}
                          {item.caseUnitName} = {item.caseFactor}{" "}
                          {item.baseUnit}s)
                        </div>
                      </td>

                      {/* 2. Category */}
                      <td className="py-3 px-4 text-slate-600 font-medium">
                        {item.category}
                      </td>

                      {/* 3. Warehouse Column (Clean text, no building icon) */}
                      {showWarehouseCol && (
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">
                            {item.warehouseName}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {item.warehouseCode}
                          </div>
                        </td>
                      )}

                      {/* 4. On-Hand Physical Stock */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 tabular-nums">
                          {item.cases} {item.caseUnitName}s
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                          {item.quantityBase.toLocaleString()} {item.baseUnit}s
                        </div>
                      </td>

                      {/* 5. Stock Value */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 tabular-nums">
                          NPR {stockValue.toLocaleString("en-IN")}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                          @ Rs {(item.ratePerCase || 0).toLocaleString("en-IN")}/
                          {item.caseUnitName.toLowerCase()}
                        </div>
                      </td>

                      {/* 6. Active Batch (Batch Count) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {!tracksBatch ? (
                          <span className="text-slate-400 font-medium">
                            Unbatched
                          </span>
                        ) : (
                          <span className="text-slate-700 font-medium">
                            {batchCount} {batchCount === 1 ? "Batch" : "Batches"}
                          </span>
                        )}
                      </td>

                      {/* 7. Reorder Level */}
                      <td className="py-3 px-4 text-slate-600 font-medium tabular-nums">
                        {item.reorderLevelCases} {item.caseUnitName}s
                      </td>

                      {/* 8. Stock Status Badge */}
                      <td className="py-3 px-4">
                        {item.status === "healthy" && (
                          <Badge
                            variant="outline"
                            className="bg-emerald-50 text-emerald-700 border-emerald-200 font-medium"
                          >
                            Available
                          </Badge>
                        )}
                        {item.status === "low_stock" && (
                          <Badge
                            variant="outline"
                            className="bg-amber-50 text-amber-700 border-amber-200 font-medium"
                          >
                            Low Stock
                          </Badge>
                        )}
                        {item.status === "out_of_stock" && (
                          <Badge
                            variant="outline"
                            className="bg-rose-50 text-rose-700 border-rose-200 font-medium"
                          >
                            Out of Stock
                          </Badge>
                        )}
                      </td>

                      {/* 9. Last Updated */}
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {item.lastUpdated || "Nov 24, 2026"}
                      </td>

                      {/* 10. Actions (Compact 3-dot menu matching Company Panel) */}
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isMenuOpen) {
                              setActiveMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const menuWidth = 192;
                            const estimatedHeight = 88;
                            const openUpward =
                              rect.bottom + estimatedHeight > window.innerHeight;
                            setActiveMenu({
                              key: rowKey,
                              item,
                              top: openUpward
                                ? Math.max(8, rect.top - estimatedHeight)
                                : rect.bottom + 6,
                              left: Math.max(8, rect.right - menuWidth),
                            });
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          aria-label={`Actions for ${item.variantName}`}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Row Actions Menu (rendered outside overflow-hidden table) */}
      {activeMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={(e) => {
              e.stopPropagation();
              setActiveMenu(null);
            }}
          />
          <div
            style={{ top: activeMenu.top, left: activeMenu.left }}
            className="fixed z-50 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveMenu(null);
                router.push("/distributor/orders");
              }}
              className="w-full px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-slate-400" />
              Reorder from Company
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const selectedItem = activeMenu.item;
                setActiveMenu(null);
                setLedgerItem(selectedItem);
              }}
              className="w-full px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              View Ledger Trail
            </button>
          </div>
        </>
      )}

      {/* View Ledger Trail Modal */}
      {ledgerItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setLedgerItem(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg p-5 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Stock Ledger Trail
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {ledgerItem.variantName} ({ledgerItem.skuCode}) &bull;{" "}
                  {ledgerItem.warehouseName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLedgerItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {(initialData.movementsByVariant[ledgerItem.variantId] || [])
                .length === 0 ? (
                <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-lg border border-slate-200">
                  No stock movements recorded yet for this SKU.
                </div>
              ) : (
                (initialData.movementsByVariant[ledgerItem.variantId] || []).map(
                  (mv) => {
                    const isPositive =
                      mv.movementType === "GOODS_RECEIPT" ||
                      mv.movementType === "STOCK_TRANSFER_IN" ||
                      mv.movementType === "SALES_RETURN" ||
                      mv.movementType === "ADJUSTMENT_ADD" ||
                      mv.movementType === "OPENING_BALANCE";
                    const mvCases = Number(
                      (mv.quantityBase / (ledgerItem.caseFactor || 1)).toFixed(2)
                    );
                    return (
                      <div
                        key={mv.id}
                        className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            {mv.movementType.replace(/_/g, " ")}
                            {mv.referenceNo ? ` (${mv.referenceNo})` : ""}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {mv.warehouseName}
                            {mv.batchCode ? ` • Batch ${mv.batchCode}` : ""} •{" "}
                            {mv.movementDate}
                          </div>
                          {mv.notes && (
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {mv.notes}
                            </div>
                          )}
                        </div>
                        <span
                          className={`font-mono font-semibold ${
                            isPositive ? "text-emerald-700" : "text-rose-600"
                          }`}
                        >
                          {isPositive ? "+" : "-"}
                          {mvCases} {ledgerItem.caseUnitName}s
                        </span>
                      </div>
                    );
                  }
                )
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setLedgerItem(null)}
                className="text-xs h-8"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      <ImportWizardModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        type="inventory"
        onSuccess={(count, filename) => {
          setToastState({
            type: "success",
            message: `Successfully imported ${count} opening balance lines from "${filename}".`,
          });
        }}
        onImportInventory={handleImportInventory}
        skus={initialData.skus}
        warehouses={initialData.writableWarehouses}
      />

      <AddOpeningStockModal
        isOpen={isAddOpeningStockModalOpen}
        onClose={() => setIsAddOpeningStockModalOpen(false)}
        skus={initialData.skus}
        warehouses={initialData.writableWarehouses}
        onRecordOpeningStock={handleRecordOpeningStock}
        isSubmitting={isSubmittingOpening}
      />
    </div>
  );
}
