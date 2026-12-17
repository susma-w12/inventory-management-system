"use client";

import React, { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Store,
  PauseCircle,
  MapPin,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from "@/components/ui/pagination";
import { Retailer } from "@/types";
import type {
  DistributorRetailerItem,
  DistributorRetailersData,
} from "@/lib/distributor/retailers";
import {
  createRetailerAction,
  importRetailersAction,
  updateRetailerAction,
} from "@/app/distributor/retailers/actions";
import { AddRetailerModal } from "@/components/distributor/retailers/AddRetailerModal";
import {
  RouteCombobox,
  RouteOption,
} from "@/components/distributor/retailers/RouteCombobox";
import { RetailerDetailsSheet } from "@/components/distributor/retailers/RetailerDetailsSheet";
import { ImportRetailersModal } from "@/components/distributor/retailers/ImportRetailersModal";
import { ManageRoutesModal } from "@/components/distributor/beats/ManageRoutesModal";

type RetailerSortBy = "newest" | "name_asc" | "most_orders";

interface DistributorRetailersClientProps {
  initialData: DistributorRetailersData;
}

export function DistributorRetailersClient({
  initialData,
}: DistributorRetailersClientProps) {
  const router = useRouter();
  const [directory, setDirectory] = useState<DistributorRetailersData>(initialData);
  const [selectedRoute, setSelectedRoute] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<RetailerSortBy>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [isPending, startTransition] = useTransition();

  // Modals & Slide-out Drawer State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingRetailer, setEditingRetailer] =
    useState<DistributorRetailerItem | null>(null);
  const [selectedRetailerForSheet, setSelectedRetailerForSheet] =
    useState<DistributorRetailerItem | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isManageRoutesOpen, setIsManageRoutesOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const retailers = directory.retailers;

  const showToast = (msg: string) => {
    setErrorMessage(null);
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 5000);
  };

  const showError = (msg: string) => {
    setToastMessage(null);
    setErrorMessage(msg);
  };

  // Summary KPI Counts & Percentage Shares
  const kpiMetrics = useMemo(() => {
    const total = retailers.length;
    const active = retailers.filter((r) => r.Status !== "inactive").length;
    const inactive = retailers.filter((r) => r.Status === "inactive").length;
    const activePct = total > 0 ? ((active / total) * 100).toFixed(1) : "0.0";
    const inactivePct = total > 0 ? ((inactive / total) * 100).toFixed(1) : "0.0";
    return { total, active, inactive, activePct, inactivePct };
  }, [retailers]);

  // Compute unique routes / beats with counts for searchable RouteCombobox
  const routeOptions: RouteOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const beat of directory.beats) {
      if (beat.name) counts.set(beat.name, 0);
    }
    for (const r of retailers) {
      const beat = r.Beat || r.Area || "General";
      counts.set(beat, (counts.get(beat) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value));
  }, [retailers, directory.beats]);

  const availableRoutesForModal = useMemo(() => {
    const names = new Set<string>();
    for (const opt of routeOptions) {
      names.add(opt.value);
    }
    for (const beat of directory.beats) {
      names.add(beat.name);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [routeOptions, directory.beats]);

  // Filtered and Sorted Retailers
  const filteredAndSortedRetailers = useMemo(() => {
    const filtered = retailers.filter((ret) => {
      const normalizedStatus = ret.Status === "inactive" ? "inactive" : "active";
      if (statusFilter !== "all" && normalizedStatus !== statusFilter) {
        return false;
      }
      const beat = ret.Beat || ret.Area || "General";
      if (selectedRoute !== "all" && beat !== selectedRoute) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = ret.Name.toLowerCase().includes(q);
        const matchesCode = ret.Code.toLowerCase().includes(q);
        const matchesProp = (ret.Proprietor || "").toLowerCase().includes(q);
        const matchesPhone = ret.Phone.toLowerCase().includes(q);
        return matchesName || matchesCode || matchesProp || matchesPhone;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "newest") {
        const timeA = a.Created_At ? new Date(a.Created_At).getTime() : 0;
        const timeB = b.Created_At ? new Date(b.Created_At).getTime() : 0;
        return timeB - timeA;
      }
      if (sortBy === "name_asc") {
        return a.Name.localeCompare(b.Name);
      }
      if (sortBy === "most_orders") {
        return (b.Total_Orders ?? 0) - (a.Total_Orders ?? 0);
      }
      return 0;
    });
  }, [retailers, statusFilter, selectedRoute, searchQuery, sortBy]);

  // Pagination calculations (Strictly 10 rows per page)
  const totalPages = Math.ceil(filteredAndSortedRetailers.length / pageSize) || 1;
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRetailers = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredAndSortedRetailers.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedRetailers, safePage, pageSize]);

  const handleOpenAdd = () => {
    setEditingRetailer(null);
    setErrorMessage(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (retailer: DistributorRetailerItem) => {
    setEditingRetailer(retailer);
    setErrorMessage(null);
    setIsFormModalOpen(true);
  };

  const handleSaveRetailer = (
    savedRetailer: Retailer,
    salesmanId: string | null
  ) => {
    const targetEditId = editingRetailer?.Retailer_ID ?? null;
    const payload = {
      name: savedRetailer.Name,
      proprietorName: savedRetailer.Proprietor || "",
      phone: savedRetailer.Phone,
      beatName: savedRetailer.Beat || savedRetailer.Area || "",
      address: savedRetailer.Address,
      landmark: savedRetailer.Landmark,
      panVat: savedRetailer.PAN_VAT,
      status: (savedRetailer.Status === "inactive" ? "inactive" : "active") as
        | "active"
        | "inactive",
      salesmanId,
    };

    startTransition(async () => {
      if (targetEditId) {
        const res = await updateRetailerAction(targetEditId, payload);
        if (!res.ok) {
          showError(res.error);
          return;
        }
        setDirectory(res.data.directory);
        if (selectedRetailerForSheet?.Retailer_ID === targetEditId) {
          const refreshed =
            res.data.directory.retailers.find(
              (r) => r.Retailer_ID === targetEditId
            ) ?? null;
          setSelectedRetailerForSheet(refreshed);
        }
        showToast(
          `Retailer ${res.data.name} (${res.data.code}) updated successfully.`
        );
        setEditingRetailer(null);
      } else {
        const res = await createRetailerAction(payload);
        if (!res.ok) {
          showError(res.error);
          return;
        }
        setDirectory(res.data.directory);
        setCurrentPage(1);
        showToast(
          `Retailer ${res.data.name} (${res.data.code}) registered successfully.`
        );
      }
    });
  };

  const handleBulkImportRetailers = (imported: Retailer[]) => {
    const rows = imported.map((r) => ({
      name: r.Name,
      proprietor: r.Proprietor || "Owner",
      phone: r.Phone,
      beat: r.Beat || r.Area || "Naxal-Baluwatar",
      address: r.Address || "Kathmandu",
      landmark: r.Landmark,
      panVat: r.PAN_VAT,
    }));

    startTransition(async () => {
      const res = await importRetailersAction(rows);
      if (!res.ok) {
        showError(res.error);
        return;
      }
      setDirectory(res.data.directory);
      setCurrentPage(1);
      showToast(
        `Imported ${res.data.importedCount} retailers successfully.`
      );
    });
  };

  const startItemIndex =
    filteredAndSortedRetailers.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItemIndex = Math.min(
    safePage * pageSize,
    filteredAndSortedRetailers.length
  );

  return (
    <div className="space-y-5">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-xs flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 font-bold ml-4"
            aria-label="Dismiss notification"
          >
            &times;
          </button>
        </div>
      )}

      {/* Error Feedback */}
      {errorMessage && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-lg text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-medium">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-600 hover:text-rose-900 font-bold ml-4"
            aria-label="Dismiss error"
          >
            &times;
          </button>
        </div>
      )}

      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Retailers
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Grocery stores, supermarkets, and wholesale outlets across Kathmandu territory.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setIsManageRoutesOpen(true)}
            className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs text-xs h-9 px-3.5"
          >
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            Manage Routes
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setIsImportModalOpen(true)}
            className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs text-xs h-9 px-3.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            Import CSV
          </Button>

          <Button
            type="button"
            disabled={isPending}
            onClick={handleOpenAdd}
            size="sm"
            className="bg-slate-900 hover:bg-slate-800 text-white shadow-xs text-xs h-9 px-3.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Retailer
          </Button>
        </div>
      </div>

      {/* 2. Interactive Framed-Icon Bento KPI Filter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Total Retailers */}
        <button
          type="button"
          onClick={() => {
            setStatusFilter("all");
            setCurrentPage(1);
          }}
          aria-pressed={statusFilter === "all"}
          className={`flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border text-left w-full transition-all cursor-pointer ${
            statusFilter === "all"
              ? "border-slate-900 ring-1 ring-slate-900/5 shadow-sm"
              : "border-slate-200 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Store className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Total Retailers
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {kpiMetrics.total}
            </div>
          </div>
        </button>

        {/* Card 2: Active Retailers */}
        <button
          type="button"
          onClick={() => {
            setStatusFilter("active");
            setCurrentPage(1);
          }}
          aria-pressed={statusFilter === "active"}
          className={`flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border text-left w-full transition-all cursor-pointer ${
            statusFilter === "active"
              ? "border-slate-900 ring-1 ring-slate-900/5 shadow-sm"
              : "border-slate-200 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="w-[38px] h-[38px] rounded-lg bg-emerald-50/70 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Active Retailers
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {kpiMetrics.active}
            </div>
          </div>
          <span className="bg-slate-100 text-slate-600 text-[11px] font-medium px-2 py-0.5 rounded-full tabular-nums shrink-0">
            {kpiMetrics.activePct}%
          </span>
        </button>

        {/* Card 3: Inactive Retailers */}
        <button
          type="button"
          onClick={() => {
            setStatusFilter("inactive");
            setCurrentPage(1);
          }}
          aria-pressed={statusFilter === "inactive"}
          className={`flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border text-left w-full transition-all cursor-pointer ${
            statusFilter === "inactive"
              ? "border-slate-900 ring-1 ring-slate-900/5 shadow-sm"
              : "border-slate-200 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-100/80 border border-slate-200 text-slate-500 flex items-center justify-center shrink-0">
            <PauseCircle className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Inactive Retailers
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {kpiMetrics.inactive}
            </div>
          </div>
          <span className="bg-slate-100 text-slate-600 text-[11px] font-medium px-2 py-0.5 rounded-full tabular-nums shrink-0">
            {kpiMetrics.inactivePct}%
          </span>
        </button>
      </div>

      {/* 3. Filters & Sorting Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search store name, proprietor, or phone..."
              className="pl-9 text-xs h-9 bg-white border-slate-200 rounded-lg"
            />
          </div>

          {/* Searchable Route / Beat Combobox */}
          <RouteCombobox
            routes={routeOptions}
            selectedRoute={selectedRoute}
            onSelectRoute={(route) => {
              setSelectedRoute(route);
              setCurrentPage(1);
            }}
            totalCount={retailers.length}
          />
        </div>

        {/* Sort By Dropdown */}
        <div className="flex items-center justify-end">
          <select
            aria-label="Sort By"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as RetailerSortBy);
              setCurrentPage(1);
            }}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900 shadow-2xs cursor-pointer"
          >
            <option value="newest">Sort By: Newest First</option>
            <option value="name_asc">Sort By: Name A-Z</option>
            <option value="most_orders">Sort By: Most Orders</option>
          </select>
        </div>
      </div>

      {/* 4. Retailers Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-3 min-w-[155px]">Retailer Store &amp; Code</th>
                <th className="py-3 px-3 min-w-[135px]">Proprietor &amp; Contact</th>
                <th className="py-3 px-3 min-w-[125px]">Route / Beat</th>
                <th className="py-3 px-3 min-w-[90px]">PAN / VAT</th>
                <th className="py-3 px-3 min-w-[155px]">Address</th>
                <th className="py-3 px-3 min-w-[95px] text-right">Total Orders</th>
                <th className="py-3 px-3 min-w-[80px]">Status</th>
                <th className="py-3 px-3 w-36 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedRetailers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    No retailer outlets found matching the selected route or search query.
                  </td>
                </tr>
              ) : (
                paginatedRetailers.map((ret) => {
                  const isActive = ret.Status !== "inactive";
                  return (
                    <tr
                      key={ret.Retailer_ID}
                      onClick={() => setSelectedRetailerForSheet(ret)}
                      className="hover:bg-slate-50/75 transition-colors cursor-pointer"
                    >
                      {/* 1. Retailer Store & Code */}
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">
                          {ret.Name}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {ret.Code}
                        </div>
                      </td>

                      {/* 2. Proprietor & Contact */}
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">
                          {ret.Proprietor || "N/A"}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {ret.Phone}
                        </div>
                      </td>

                      {/* 3. Route / Beat */}
                      <td className="py-3 px-3 text-slate-700 font-medium whitespace-nowrap">
                        {ret.Beat || ret.Area}
                      </td>

                      {/* 4. PAN / VAT */}
                      <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                        {ret.PAN_VAT || "N/A"}
                      </td>

                      {/* 5. Address */}
                      <td className="py-3 px-3">
                        <div className="text-slate-900 truncate max-w-[165px]">
                          {ret.Address}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[165px]">
                          {ret.Landmark ? ret.Landmark : ret.Area}
                        </div>
                      </td>

                      {/* 6. Total Orders */}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <span className="font-mono font-semibold text-slate-900">
                          {ret.Total_Orders ?? 0}
                        </span>
                      </td>

                      {/* 7. Status Badge */}
                      <td className="py-3 px-3">
                        <Badge variant={isActive ? "Active" : "neutral"}>
                          {isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>

                      {/* 8. Explicit Text Actions (View Details and Edit) */}
                      <td
                        className="py-3 px-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedRetailerForSheet(ret)}
                            className="text-xs border-slate-200 text-slate-700 hover:bg-slate-50 h-8"
                          >
                            View Details
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenEdit(ret)}
                            className="text-xs text-slate-600 hover:text-slate-900 h-8 px-2.5"
                          >
                            Edit
                          </Button>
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

      {/* 5. Pagination Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-1">
        <div>
          Showing{" "}
          <span className="font-semibold text-slate-900">
            {startItemIndex}-{endItemIndex}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-900">
            {filteredAndSortedRetailers.length}
          </span>{" "}
          retailers
        </div>

        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                disabled={safePage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              />
            </PaginationItem>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(
              (pageNum) => (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    isActive={pageNum === safePage}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </PaginationLink>
                </PaginationItem>
              )
            )}

            <PaginationItem>
              <PaginationNext
                disabled={safePage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>

      {/* Retailer Details Slide-Out Drawer (Sheet) */}
      <RetailerDetailsSheet
        retailer={selectedRetailerForSheet}
        isOpen={!!selectedRetailerForSheet}
        onClose={() => setSelectedRetailerForSheet(null)}
        onEdit={(ret) => handleOpenEdit(ret)}
      />

      {/* Add / Edit Retailer 2-Column Dialog Modal */}
      <AddRetailerModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingRetailer(null);
        }}
        onSaveRetailer={handleSaveRetailer}
        initialRetailer={editingRetailer}
        nextAutoCode={directory.nextAutoCode}
        availableRoutes={availableRoutesForModal}
        salesmen={directory.salesmen}
      />

      {/* CSV Bulk Import Modal */}
      <ImportRetailersModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportRetailers={handleBulkImportRetailers}
        nextCodeStartIndex={directory.nextAutoCodeIndex}
      />

      <ManageRoutesModal
        isOpen={isManageRoutesOpen}
        onClose={() => setIsManageRoutesOpen(false)}
        onRoutesUpdated={(updatedBeats) => {
          const active = updatedBeats.filter((b) => b.status === "ACTIVE");
          const beatNameById = new Map(updatedBeats.map((b) => [b.id, b.name]));
          setDirectory((prev) => ({
            ...prev,
            beats: active.map((b) => ({
              id: b.id,
              code: b.code,
              name: b.name,
              area: b.area,
            })),
            retailers: prev.retailers.map((r) => {
              if (!r.Beat_ID) return r;
              const nextName = beatNameById.get(r.Beat_ID);
              return nextName ? { ...r, Beat: nextName } : r;
            }),
          }));
          router.refresh();
        }}
      />
    </div>
  );
}
