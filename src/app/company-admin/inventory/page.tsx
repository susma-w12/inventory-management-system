"use client";

import React, { useState, useMemo } from "react";
import {
  Boxes,
  Plus,
  UploadCloud,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { calculateInventoryLedger, MOCK_LOCATIONS } from "@/lib/mockData";
import { InventoryLedgerRow, OpeningStockInput } from "@/types";
import { StockTable } from "@/components/company-admin/inventory/StockTable";
import { LocationCombobox, LocationItem } from "@/components/company-admin/inventory/LocationCombobox";
import { MovementHistorySheet } from "@/components/company-admin/inventory/MovementHistorySheet";
import { ImportWizardModal } from "@/components/company-admin/shared/ImportWizardModal";
import { AddOpeningStockModal } from "@/components/company-admin/inventory/AddOpeningStockModal";
import { StockAdjustModal } from "@/components/company-admin/inventory/StockAdjustModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";

export default function InventoryLedgerPage() {
  const [ledgerRows, setLedgerRows] = useState<InventoryLedgerRow[]>(() => calculateInventoryLedger());
  const [activeTab, setActiveTab] = useState<"all" | "low_stock" | "out_of_stock" | "in_transit">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "sku" | "qty_asc" | "qty_desc">("name");

  // Modals & Sheets
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isAddOpeningStockModalOpen, setIsAddOpeningStockModalOpen] = useState(false);
  const [adjustingRow, setAdjustingRow] = useState<InventoryLedgerRow | null>(null);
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

  const applyOpeningStockToLedger = (
    prev: InventoryLedgerRow[],
    data: OpeningStockInput
  ): InventoryLedgerRow[] => {
    const existingIndex = prev.findIndex((r) => r.variantId === data.variantId);
    if (existingIndex >= 0) {
      return prev.map((r) => {
        if (r.variantId !== data.variantId) return r;
        const factor = r.caseFactor || 24;
        const updatedTotalQty = r.totalQty + data.quantityBase;
        const updatedCases = Math.floor(updatedTotalQty / factor);

        let updatedCentralQty = r.centralQty;
        let updatedDepotQty = r.depotQty;
        const updatedDistributorQtys = { ...r.distributorQuantities };

        if (data.locationId === "loc-cen-01") {
          updatedCentralQty += data.quantityBase;
        } else if (data.locationId === "loc-dep-01") {
          updatedDepotQty += data.quantityBase;
        } else if (data.locationId === "loc-dwh-01") {
          updatedDistributorQtys["dist-001"] =
            (updatedDistributorQtys["dist-001"] || 0) + data.quantityBase;
        } else if (data.locationId === "loc-dwh-02") {
          updatedDistributorQtys["dist-002"] =
            (updatedDistributorQtys["dist-002"] || 0) + data.quantityBase;
        }

        const updatedNodes = (r.nodeStocks || []).map((node) => {
          if (node.locationId === data.locationId) {
            const nodeQty = node.quantity + data.quantityBase;
            const nodeCases = Math.floor(nodeQty / factor);
            return {
              ...node,
              quantity: nodeQty,
              cases: nodeCases,
              status: (nodeQty <= 0
                ? "out_of_stock"
                : nodeCases <= node.reorderCases
                ? "low_stock"
                : "available") as any,
            };
          }
          return node;
        });

        const physicalNodes = updatedNodes.filter(
          (n) => n.locationType !== "in_transit"
        );
        return {
          ...r,
          totalQty: updatedTotalQty,
          centralQty: updatedCentralQty,
          depotQty: updatedDepotQty,
          distributorQuantities: updatedDistributorQtys,
          status: (updatedTotalQty <= 0
            ? "out_of_stock"
            : updatedCases <= (r.reorderPointCases || 20)
            ? "low_stock"
            : "available") as any,
          nodeStocks: updatedNodes,
          stockedNodeCount: physicalNodes.filter((n) => n.quantity > 0).length,
          hasLocalizedStockout: physicalNodes.some((n) => n.quantity <= 0),
          hasLocalizedLowStock: physicalNodes.some(
            (n) => n.status === "low_stock" || n.status === "out_of_stock"
          ),
        };
      });
    }

    const newRow: InventoryLedgerRow = {
      variantId: data.variantId,
      skuCode: data.skuCode,
      productName: data.variantName,
      variantName: data.variantName,
      brand: "Himalayan",
      category: "FMCG",
      baseUnit: "pack",
      caseFactor: 24,
      caseUnitName: "Case",
      centralQty: data.locationId === "loc-cen-01" ? data.quantityBase : 0,
      depotQty: data.locationId === "loc-dep-01" ? data.quantityBase : 0,
      inTransitQty: 0,
      distributorQuantities: {
        "dist-001": data.locationId === "loc-dwh-01" ? data.quantityBase : 0,
        "dist-002": data.locationId === "loc-dwh-02" ? data.quantityBase : 0,
      },
      totalQty: data.quantityBase,
      reorderPointCases: 20,
      primaryLocation: data.locationName,
      status: "available",
      nodeStocks: [
        {
          locationId: data.locationId,
          locationName: data.locationName,
          locationCode:
            data.locationId === "loc-cen-01" ? "WH-CEN-01" : "WH-DEP-01",
          locationType:
            data.locationId === "loc-cen-01" ? "central_warehouse" : "depot",
          operatingEntity: "Company-Owned",
          city: "Nepal",
          quantity: data.quantityBase,
          cases: data.cases,
          reorderCases: 10,
          status: "available",
        },
      ],
      stockedNodeCount: 1,
      totalNodeCount: 4,
      hasLocalizedStockout: true,
      hasLocalizedLowStock: false,
    };
    return [newRow, ...prev];
  };

  const handleImportSuccess = (count: number, filename: string) => {
    addToast({
      type: "success",
      title: "Opening Stock Imported",
      description: `Successfully loaded and verified ${count} warehouse opening balance lines from "${filename}".`,
    });
  };

  const handleImportInventory = (rows: OpeningStockInput[], filename: string) => {
    setLedgerRows((prev) =>
      rows.reduce((acc, row) => applyOpeningStockToLedger(acc, row), prev)
    );
    const totalCases = rows.reduce((sum, r) => sum + r.cases, 0);
    addToast({
      type: "success",
      title: "Stock Import Completed",
      description: `Credited ${rows.length} stock ${rows.length === 1 ? "line" : "lines"} (${totalCases.toLocaleString()} cases) from "${filename}".`,
    });
  };

  // Record Opening Stock Handler
  const handleRecordOpeningStock = (data: OpeningStockInput) => {
    setLedgerRows((prev) => applyOpeningStockToLedger(prev, data));

    addToast({
      type: "success",
      title: "Opening Stock Recorded",
      description: `Credited ${data.cases} Cases (${data.quantityBase.toLocaleString()} units) of ${data.variantName} to ${data.locationName}.`,
    });
  };

  // Adjust Stock Handler
  const handleConfirmAdjustment = (variantId: string, newTotalQty: number, reason: string) => {
    setLedgerRows((prev) =>
      prev.map((r) => {
        if (r.variantId === variantId) {
          const factor = r.caseFactor || 24;
          const cases = Math.floor(newTotalQty / factor);
          const reorder = r.reorderPointCases || 20;
          const newCentralQty = Math.max(0, newTotalQty - r.depotQty - r.inTransitQty);
          const updatedNodes = (r.nodeStocks || []).map((node) => {
            if (node.locationId === "loc-cen-01") {
              const nodeCases = Math.floor(newCentralQty / factor);
              return {
                ...node,
                quantity: newCentralQty,
                cases: nodeCases,
                status: (newCentralQty <= 0
                  ? "out_of_stock"
                  : nodeCases <= node.reorderCases
                  ? "low_stock"
                  : "available") as any,
              };
            }
            return node;
          });
          const physicalNodes = updatedNodes.filter((n) => n.locationType !== "in_transit");
          return {
            ...r,
            totalQty: newTotalQty,
            centralQty: newCentralQty,
            status: newTotalQty <= 0 ? "out_of_stock" : cases <= reorder ? "low_stock" : "available",
            nodeStocks: updatedNodes,
            stockedNodeCount: physicalNodes.filter((n) => n.quantity > 0).length,
            hasLocalizedStockout: physicalNodes.some((n) => n.quantity <= 0),
            hasLocalizedLowStock: physicalNodes.some((n) => n.status === "low_stock" || n.status === "out_of_stock"),
          };
        }
        return r;
      })
    );

    addToast({
      type: "success",
      title: "Stock Reconciled",
      description: `Updated physical balance. Ledger reason logged: "${reason}".`,
    });
  };

  // Tab counts
  const tabCounts = useMemo(() => {
    const lowStockCount = ledgerRows.filter((r) => r.hasLocalizedLowStock || r.status === "low_stock").length;
    const outOfStockCount = ledgerRows.filter((r) => r.hasLocalizedStockout || r.totalQty <= 0).length;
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

  // Locations list for searchable Combobox
  const locationOptions: LocationItem[] = useMemo(() => {
    return MOCK_LOCATIONS.filter((l) => !l.Is_System).map((l) => ({
      id: l.Location_ID,
      name: l.Name,
      code: l.Code,
      city: l.City || "",
      type: l.Type,
    }));
  }, []);

  // Filtered & Sorted Rows
  const filteredAndSortedRows = useMemo(() => {
    let result = [...ledgerRows];

    // Tab filter (Surfaces localized location stockouts and low stock)
    if (activeTab === "low_stock") {
      result = result.filter((r) => r.hasLocalizedLowStock || r.status === "low_stock");
    } else if (activeTab === "out_of_stock") {
      result = result.filter((r) => r.hasLocalizedStockout || r.totalQty <= 0);
    } else if (activeTab === "in_transit") {
      result = result.filter((r) => r.inTransitQty > 0);
    }

    // Search query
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

    // Category filter
    if (categoryFilter !== "all") {
      result = result.filter((r) => r.category === categoryFilter);
    }

    // Location filter (Type-ahead search or selection)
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

    // Sort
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
  }, [ledgerRows, activeTab, searchQuery, categoryFilter, locationFilter, sortBy]);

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
          `"${r.primaryLocation || "Birgunj Central Hub"}"`,
          r.unitCost || 25,
          `"${r.status || "available"}"`,
        ].join(",");
      }),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `himalayan_fmcg_inventory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({
      type: "success",
      title: "Export Completed",
      description: `Exported ${rowsToExport.length} SKU items to CSV.`,
    });
  };

  const selectedRow = ledgerRows.find((r) => r.variantId === selectedVariantId) || null;

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER (Matching Image 2) */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <Boxes className="w-5 h-5 text-slate-700" />
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Inventory</h1>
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

      {/* 2. TABS & MAIN ACTIONS ROW (Matching Image 2) */}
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
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">({tabCounts.all})</span>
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
            onChange={(e) => setSortBy(e.target.value as any)}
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
          {/* Search Input */}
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

          {/* Category Filter */}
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

          {/* Searchable Location Combobox (Type-ahead search) */}
          <LocationCombobox
            locations={locationOptions}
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
        onInspectLedger={(variantId) => {
          setSelectedVariantId(variantId);
          setIsDrawerOpen(true);
        }}
        onAdjustStock={(row) => {
          setAdjustingRow(row);
        }}
      />

      {/* 6. PAGINATION & FOOTER (Matching Image 2) */}
      <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3 pt-1">
        <div>
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {filteredAndSortedRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
          </span>{" "}
          to{" "}
          <span className="font-semibold text-slate-800">
            {Math.min(currentPage * pageSize, filteredAndSortedRows.length)}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">{filteredAndSortedRows.length}</span>
        </div>

        {/* Page buttons */}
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

        {/* Page size selector */}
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
      {/* 1. Movement History Sheet (Ledger Audit) */}
      <MovementHistorySheet
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        selectedRow={selectedRow}
      />

      {/* 2. Opening Stock CSV Import Wizard */}
      <ImportWizardModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        type="inventory"
        onSuccess={handleImportSuccess}
        onImportInventory={handleImportInventory}
      />

      {/* 3. Add Opening Stock Modal */}
      <AddOpeningStockModal
        isOpen={isAddOpeningStockModalOpen}
        onClose={() => setIsAddOpeningStockModalOpen(false)}
        onRecordOpeningStock={handleRecordOpeningStock}
      />

      {/* 4. Stock Adjustment Modal */}
      <StockAdjustModal
        isOpen={!!adjustingRow}
        onClose={() => setAdjustingRow(null)}
        row={adjustingRow}
        onConfirmAdjustment={handleConfirmAdjustment}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}