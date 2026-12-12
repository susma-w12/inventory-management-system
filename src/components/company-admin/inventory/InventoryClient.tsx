"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Boxes,
  Plus,
  UploadCloud,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { InventoryLedgerRow, OpeningStockInput } from "@/types";
import { StockTable } from "@/components/company-admin/inventory/StockTable";
import { LocationCombobox } from "@/components/company-admin/inventory/LocationCombobox";
import { MovementHistorySheet } from "@/components/company-admin/inventory/MovementHistorySheet";
import { ImportWizardModal } from "@/components/company-admin/shared/ImportWizardModal";
import { AddOpeningStockModal } from "@/components/company-admin/inventory/AddOpeningStockModal";
import {
  StockAdjustModal,
  type StockAdjustmentSubmitInput,
} from "@/components/company-admin/inventory/StockAdjustModal";
import { ToastContainer, type ToastMessage } from "@/components/ui/Toast";
import {
  addOpeningStockAction,
  adjustStockAction,
} from "@/app/company-admin/inventory/actions";
import type { CompanyInventoryPageData } from "@/lib/company-admin/inventory";

interface InventoryClientProps {
  initialData: CompanyInventoryPageData;
}

export function InventoryClient({ initialData }: InventoryClientProps) {
  const router = useRouter();
  const ledgerRows = initialData.ledgerRows;
  const [activeTab, setActiveTab] = useState<
    "all" | "low_stock" | "out_of_stock" | "in_transit"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [sortBy, setSortBy] = useState<
    "name" | "sku" | "qty_asc" | "qty_desc"
  >("name");

  // Modals & Sheets
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isAddOpeningStockModalOpen, setIsAddOpeningStockModalOpen] =
    useState(false);
  const [adjustingRow, setAdjustingRow] = useState<InventoryLedgerRow | null>(
    null
  );
  const [isSubmittingOpening, setIsSubmittingOpening] = useState(false);
  const [isSubmittingAdjust, setIsSubmittingAdjust] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleImportSuccess = (count: number, filename: string) => {
    addToast({
      type: "success",
      title: "Opening Stock Imported",
      description: `Successfully loaded and verified ${count} warehouse opening balance lines from "${filename}".`,
    });
  };

  const handleImportInventory = (
    rows: OpeningStockInput[],
    filename: string
  ) => {
    const totalCases = rows.reduce((sum, r) => sum + r.cases, 0);
    addToast({
      type: "info",
      title: "CSV Preview Loaded",
      description: `Parsed ${rows.length} stock ${
        rows.length === 1 ? "line" : "lines"
      } (${totalCases.toLocaleString()} cases) from "${filename}".`,
    });
  };

  // Record Opening Stock Handler (persisted to PostgreSQL)
  const handleRecordOpeningStock = async (
    data: OpeningStockInput
  ): Promise<boolean> => {
    setIsSubmittingOpening(true);
    try {
      const res = await addOpeningStockAction({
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
        addToast({
          type: "error",
          title: "Opening Stock Failed",
          description: res.error || "Unable to record opening stock.",
        });
        return false;
      }

      addToast({
        type: "success",
        title: "Opening Stock Recorded",
        description: `Credited ${data.cases} Cases (${data.quantityBase.toLocaleString()} units) of ${data.variantName} to ${data.locationName}.`,
      });
      router.refresh();
      return true;
    } finally {
      setIsSubmittingOpening(false);
    }
  };

  // Adjust Stock Handler (persisted to PostgreSQL)
  const handleConfirmAdjustment = async (
    data: StockAdjustmentSubmitInput
  ): Promise<boolean> => {
    setIsSubmittingAdjust(true);
    try {
      const res = await adjustStockAction({
        variantId: data.variantId,
        warehouseId: data.warehouseId,
        adjustmentType: data.adjustmentType,
        quantityBase: data.quantityBase,
        reasonCode: data.reasonCode,
        notes: data.notes,
        batchCode: data.batchCode,
        mfgDate: data.mfgDate,
        expiryDate: data.expiryDate,
      });

      if (!res.ok) {
        addToast({
          type: "error",
          title: "Stock Adjustment Failed",
          description: res.error || "Unable to apply stock adjustment.",
        });
        return false;
      }

      addToast({
        type: "success",
        title: "Stock Reconciled",
        description: `Updated physical balance. Ledger reason logged: "${data.reasonCode}".`,
      });
      router.refresh();
      return true;
    } finally {
      setIsSubmittingAdjust(false);
    }
  };

  // Tab counts
  const tabCounts = useMemo(() => {
    const lowStockCount = ledgerRows.filter(
      (r) => r.hasLocalizedLowStock || r.status === "low_stock"
    ).length;
    const outOfStockCount = ledgerRows.filter(
      (r) => r.hasLocalizedStockout || r.totalQty <= 0
    ).length;
    const inTransitCount = ledgerRows.filter((r) => r.inTransitQty > 0).length;
    return {
      all: ledgerRows.length,
      low_stock: lowStockCount,
      out_of_stock: outOfStockCount,
      in_transit: inTransitCount,
    };
  }, [ledgerRows]);

  // Categories list
  const categories = useMemo(() => {
    const set = new Set(ledgerRows.map((r) => r.category));
    return Array.from(set);
  }, [ledgerRows]);

  // Filtered & Sorted Rows
  const filteredAndSortedRows = useMemo(() => {
    let result = [...ledgerRows];

    if (activeTab === "low_stock") {
      result = result.filter(
        (r) => r.hasLocalizedLowStock || r.status === "low_stock"
      );
    } else if (activeTab === "out_of_stock") {
      result = result.filter(
        (r) => r.hasLocalizedStockout || r.totalQty <= 0
      );
    } else if (activeTab === "in_transit") {
      result = result.filter((r) => r.inTransitQty > 0);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (r) =>
          r.variantName.toLowerCase().includes(q) ||
          r.skuCode.toLowerCase().includes(q) ||
          r.brand.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          (r.primaryLocation && r.primaryLocation.toLowerCase().includes(q))
      );
    }

    if (categoryFilter !== "all") {
      result = result.filter((r) => r.category === categoryFilter);
    }

    if (locationFilter !== "all" && locationFilter.trim()) {
      const locQuery = locationFilter.toLowerCase();
      result = result.filter((r) =>
        r.nodeStocks?.some(
          (n) =>
            n.quantity > 0 &&
            (n.locationName.toLowerCase().includes(locQuery) ||
              n.locationCode.toLowerCase().includes(locQuery) ||
              n.city.toLowerCase().includes(locQuery))
        )
      );
    }

    result.sort((a, b) => {
      if (sortBy === "name") {
        return a.variantName.localeCompare(b.variantName);
      }
      if (sortBy === "sku") {
        return a.skuCode.localeCompare(b.skuCode);
      }
      if (sortBy === "qty_asc") {
        return a.totalQty - b.totalQty;
      }
      if (sortBy === "qty_desc") {
        return b.totalQty - a.totalQty;
      }
      return 0;
    });

    return result;
  }, [
    ledgerRows,
    activeTab,
    searchQuery,
    categoryFilter,
    locationFilter,
    sortBy,
  ]);

  // Paginated Rows
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedRows.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedRows, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredAndSortedRows.length / pageSize) || 1;

  // CSV Export Handler
  const handleExportCSV = (rowsToExport = filteredAndSortedRows) => {
    const headers = [
      "SKU Code",
      "Item Name",
      "Brand",
      "Category",
      "Stock (Cases)",
      "Base Units",
      "Reorder Point (Cases)",
      "Location",
      "Unit Cost (NPR)",
      "Status",
    ];

    const csvContent = [
      headers.join(","),
      ...rowsToExport.map((r) => {
        const cases = Math.floor(r.totalQty / r.caseFactor);
        return [
          `"${r.skuCode}"`,
          `"${r.variantName}"`,
          `"${r.brand}"`,
          `"${r.category}"`,
          cases,
          r.totalQty,
          r.reorderPointCases || 20,
          `"${r.primaryLocation || "Company Warehouse"}"`,
          r.unitCost ?? 0,
          `"${r.status || "available"}"`,
        ].join(",");
      }),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `company_inventory_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({
      type: "success",
      title: "Export Completed",
      description: `Exported ${rowsToExport.length} SKU items to CSV.`,
    });
  };

  const selectedRow =
    ledgerRows.find((r) => r.variantId === selectedVariantId) || null;

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <Boxes className="w-5 h-5 text-slate-700" />
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Inventory
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsAddOpeningStockModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Opening Stock
          </button>
        </div>
      </div>

      {/* 2. TABS & MAIN ACTIONS ROW */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 gap-3">
        {/* Underline Tabs */}
        <div className="flex items-center gap-6">
          <button
            onClick={() => {
              setActiveTab("all");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative ${
              activeTab === "all"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            All Items
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
              ({tabCounts.all})
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("low_stock");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative ${
              activeTab === "low_stock"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Low Stock
            {tabCounts.low_stock > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                {tabCounts.low_stock}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab("out_of_stock");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative ${
              activeTab === "out_of_stock"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Out of Stock
            {tabCounts.out_of_stock > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800">
                {tabCounts.out_of_stock}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab("in_transit");
              setCurrentPage(1);
            }}
            className={`py-2 text-xs font-medium transition-colors relative ${
              activeTab === "in_transit"
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            In-Transit
            {tabCounts.in_transit > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800">
                {tabCounts.in_transit}
              </span>
            )}
          </button>
        </div>

        {/* Right side Import / Export */}
        <div className="flex items-center gap-2 pb-2 sm:pb-0">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <UploadCloud className="w-3.5 h-3.5 text-slate-500" />
            Import CSV
          </button>
          <button
            onClick={() => handleExportCSV()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export
          </button>
        </div>
      </div>

      {/* 3. TOOLBAR & FILTERS ROW */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-1">
        {/* Left Side: Sort By */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as "name" | "sku" | "qty_asc" | "qty_desc"
              )
            }
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="name">Sort by: Item Name</option>
            <option value="sku">Sort by: SKU Code</option>
            <option value="qty_desc">Sort by: Highest Stock</option>
            <option value="qty_asc">Sort by: Lowest Stock</option>
          </select>
        </div>

        {/* Right Side: Search, Category Filter, Searchable Location Combobox */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search Items..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value="all">Category: All</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <LocationCombobox
            locations={initialData.locations}
            selectedLocation={locationFilter}
            onSelectLocation={(locName) => {
              setLocationFilter(locName);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* 4. DATA TABLE */}
      <StockTable
        rows={paginatedRows}
        disableExpand={locationFilter !== "all" && locationFilter.trim().length > 0}
        onInspectLedger={(variantId) => {
          setSelectedVariantId(variantId);
          setIsDrawerOpen(true);
        }}
        onAdjustStock={(row) => {
          setAdjustingRow(row);
        }}
      />

      {/* 6. PAGINATION & FOOTER */}
      <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3 pt-1">
        <div>
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {filteredAndSortedRows.length === 0
              ? 0
              : (currentPage - 1) * pageSize + 1}
          </span>{" "}
          to{" "}
          <span className="font-semibold text-slate-800">
            {Math.min(currentPage * pageSize, filteredAndSortedRows.length)}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">
            {filteredAndSortedRows.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${
                currentPage === page
                  ? "bg-[#162B4C] text-white"
                  : "border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {page}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span>Show</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* MODALS & DRAWERS */}
      <MovementHistorySheet
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        selectedRow={selectedRow}
      />

      <ImportWizardModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        type="inventory"
        onSuccess={handleImportSuccess}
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

      <StockAdjustModal
        key={adjustingRow?.variantId || "none"}
        isOpen={!!adjustingRow}
        onClose={() => setAdjustingRow(null)}
        row={adjustingRow}
        warehouses={initialData.writableWarehouses}
        onConfirmAdjustment={handleConfirmAdjustment}
        isSubmitting={isSubmittingAdjust}
      />

      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
