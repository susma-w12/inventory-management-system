"use client";

import React, { useState } from "react";
import { Warehouse, Plus, Search, FileSpreadsheet } from "lucide-react";
import { WarehouseTable } from "@/components/company-admin/warehouses/WarehouseTable";
import { AddWarehouseModal } from "@/components/company-admin/warehouses/AddWarehouseModal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import {
  createWarehouseAction,
  toggleWarehouseStatusAction,
  updateWarehouseAction,
} from "@/app/company-admin/warehouses/actions";
import type {
  CompanyWarehouseItem,
  WarehouseActionResult,
  WarehouseMutationPayload,
} from "@/lib/company-admin/warehouses";

interface WarehousesClientProps {
  initialWarehouses: CompanyWarehouseItem[];
}

export function WarehousesClient({ initialWarehouses }: WarehousesClientProps) {
  const [warehouses, setWarehouses] =
    useState<CompanyWarehouseItem[]>(initialWarehouses);
  const [prevInitialWarehouses, setPrevInitialWarehouses] =
    useState<CompanyWarehouseItem[]>(initialWarehouses);
  if (initialWarehouses !== prevInitialWarehouses) {
    setPrevInitialWarehouses(initialWarehouses);
    setWarehouses(initialWarehouses);
  }
  const [activeTab, setActiveTab] = useState<"all" | "company" | "distributor">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<
    | "all"
    | "company"
    | "central"
    | "depot"
    | "distributor"
    | "active"
    | "inactive"
  >("all");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] =
    useState<CompanyWarehouseItem | null>(null);
  const [confirmDeactivateWarehouse, setConfirmDeactivateWarehouse] =
    useState<CompanyWarehouseItem | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const filteredWarehouses = warehouses.filter((wh) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      wh.name.toLowerCase().includes(query) ||
      wh.code.toLowerCase().includes(query) ||
      wh.address.toLowerCase().includes(query) ||
      (wh.city && wh.city.toLowerCase().includes(query)) ||
      (wh.supervisorName && wh.supervisorName.toLowerCase().includes(query)) ||
      (wh.ownerOrganizationName &&
        wh.ownerOrganizationName.toLowerCase().includes(query));

    let matchesTab = true;
    if (activeTab === "company") matchesTab = wh.ownership === "COMPANY";
    else if (activeTab === "distributor")
      matchesTab = wh.ownership === "DISTRIBUTOR";

    let matchesDropdown = true;
    if (selectedFilter === "company") {
      matchesDropdown = wh.ownership === "COMPANY";
    } else if (selectedFilter === "central") {
      matchesDropdown = wh.type === "CENTRAL_WAREHOUSE";
    } else if (selectedFilter === "depot") {
      matchesDropdown = wh.type === "DEPOT";
    } else if (selectedFilter === "distributor") {
      matchesDropdown = wh.ownership === "DISTRIBUTOR";
    } else if (selectedFilter === "active") {
      matchesDropdown = wh.status === "ACTIVE";
    } else if (selectedFilter === "inactive") {
      matchesDropdown = wh.status === "INACTIVE";
    }

    return matchesSearch && matchesTab && matchesDropdown;
  });

  const handleOpenAdd = () => {
    setEditingWarehouse(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (warehouse: CompanyWarehouseItem) => {
    if (
      warehouse.isReadOnly ||
      warehouse.isSystem ||
      warehouse.type === "IN_TRANSIT" ||
      warehouse.ownership === "DISTRIBUTOR"
    ) {
      addToast({
        type: "error",
        title: "Read-Only Facility",
        description:
          warehouse.ownership === "DISTRIBUTOR"
            ? "Connected distributor godowns are read-only and managed by the distributor."
            : "System-managed IN_TRANSIT warehouses cannot be manually edited.",
      });
      return;
    }
    setEditingWarehouse(warehouse);
    setIsAddModalOpen(true);
  };

  const handleSaveWarehouse = async (
    payload: WarehouseMutationPayload,
    editingId?: string
  ): Promise<WarehouseActionResult<CompanyWarehouseItem>> => {
    if (editingId) {
      const res = await updateWarehouseAction(editingId, payload);
      if (res.ok && res.data) {
        const updated = res.data;
        setWarehouses((prev) =>
          prev.map((w) => (w.id === updated.id ? updated : w))
        );
        addToast({
          type: "success",
          title: "Warehouse Updated",
          description: `Warehouse "${updated.name}" details saved successfully.`,
        });
        setEditingWarehouse(null);
      }
      return res;
    }

    const res = await createWarehouseAction(payload);
    if (res.ok && res.data) {
      const created = res.data;
      setWarehouses((prev) => [created, ...prev]);
      addToast({
        type: "success",
        title: "Warehouse Created",
        description: `Warehouse "${created.name}" (${created.code}) added successfully.`,
      });
    }
    return res;
  };

  const executeStatusToggle = async (
    warehouse: CompanyWarehouseItem,
    nextStatus: "ACTIVE" | "INACTIVE"
  ) => {
    setTogglingId(warehouse.id);

    try {
      const res = await toggleWarehouseStatusAction(warehouse.id, nextStatus);
      if (!res.ok || !res.data) {
        addToast({
          type: "error",
          title: "Status Update Failed",
          description: res.error || "Unable to update warehouse status.",
        });
        return;
      }

      const updated = res.data;
      setWarehouses((prev) =>
        prev.map((w) => (w.id === updated.id ? updated : w))
      );
      setConfirmDeactivateWarehouse((prev) =>
        prev?.id === updated.id ? null : prev
      );
      addToast({
        type: "success",
        title:
          nextStatus === "ACTIVE"
            ? "Warehouse Activated"
            : "Warehouse Deactivated",
        description: `"${updated.name}" is now ${
          nextStatus === "ACTIVE" ? "Active" : "Inactive"
        }.`,
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleToggleStatus = async (warehouse: CompanyWarehouseItem) => {
    if (
      warehouse.isReadOnly ||
      warehouse.isSystem ||
      warehouse.type === "IN_TRANSIT" ||
      warehouse.ownership === "DISTRIBUTOR"
    ) {
      addToast({
        type: "error",
        title: "Read-Only Facility",
        description:
          warehouse.ownership === "DISTRIBUTOR"
            ? "Connected distributor godowns are read-only and managed by the distributor."
            : "System-managed IN_TRANSIT warehouses cannot be deactivated or modified.",
      });
      return;
    }

    const nextStatus = warehouse.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    if (nextStatus === "INACTIVE") {
      setConfirmDeactivateWarehouse(warehouse);
      return;
    }

    await executeStatusToggle(warehouse, nextStatus);
  };

  const handleExportCSV = () => {
    const rows = [
      "Code,Name,Type,Ownership,Owner_Organization,City,Address,Capacity_Cases,Supervisor_Name,Supervisor_Contact,Status",
      ...warehouses.map((w) =>
        [
          w.code,
          w.name,
          w.type,
          w.ownership,
          w.ownerOrganizationName || "Company",
          w.city || "",
          w.address,
          w.capacityCases ?? 0,
          w.supervisorName || "",
          w.supervisorContact || "",
          w.status,
        ]
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(",")
      ),
    ];

    const csvContent = "data:text/csv;charset=utf-8," + rows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `warehouses_export_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({
      type: "info",
      title: "Export Ready",
      description: "Warehouse registry exported to CSV format.",
    });
  };

  const companyOwnedCount = warehouses.filter(
    (w) => w.ownership === "COMPANY"
  ).length;
  const distributorOwnedCount = warehouses.filter(
    (w) => w.ownership === "DISTRIBUTOR"
  ).length;

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Warehouses
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Facility registry for company central warehouses, regional depots,
            and connected distributor godowns (read-only)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            Export CSV
          </button>

          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Warehouse
          </button>
        </div>
      </div>

      {/* 2. TABS ROW */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          onClick={() => setActiveTab("all")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            activeTab === "all"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          All Warehouses
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({warehouses.length})
          </span>
        </button>

        <button
          onClick={() => setActiveTab("company")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            activeTab === "company"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Company-Owned
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({companyOwnedCount})
          </span>
        </button>

        <button
          onClick={() => setActiveTab("distributor")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            activeTab === "distributor"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Distributor-Owned
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({distributorOwnedCount})
          </span>
        </button>
      </div>

      {/* 3. FILTER & SEARCH BAR */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative min-w-[280px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search warehouse name, code, distributor, city, or address..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        <select
          value={selectedFilter}
          onChange={(e) =>
            setSelectedFilter(
              e.target.value as
                | "all"
                | "company"
                | "central"
                | "depot"
                | "distributor"
                | "active"
                | "inactive"
            )
          }
          className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
        >
          <option value="all">All Types &amp; Statuses</option>
          <option value="company">Company-Owned</option>
          <option value="central">Central Warehouses</option>
          <option value="depot">Depots</option>
          <option value="distributor">Distributor Godowns</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      {/* 4. WAREHOUSE TABLE */}
      <WarehouseTable
        warehouses={filteredWarehouses}
        togglingId={togglingId}
        onEditWarehouse={handleOpenEdit}
        onToggleStatus={handleToggleStatus}
      />

      {/* 5. ADD / EDIT WAREHOUSE DIALOG */}
      <AddWarehouseModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingWarehouse(null);
        }}
        onSubmit={handleSaveWarehouse}
        initialWarehouse={editingWarehouse}
      />

      {/* 6. DEACTIVATE CONFIRMATION DIALOG */}
      <Dialog
        open={Boolean(confirmDeactivateWarehouse)}
        onOpenChange={(open) => {
          if (!open && togglingId !== confirmDeactivateWarehouse?.id) {
            setConfirmDeactivateWarehouse(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-slate-900">
              Deactivate Warehouse?
            </DialogTitle>
            <DialogDescription className="text-slate-600 text-xs leading-relaxed pt-1">
              Are you sure you want to deactivate{" "}
              <span className="font-semibold text-slate-800">
                {confirmDeactivateWarehouse?.name}
              </span>{" "}
              ({confirmDeactivateWarehouse?.code})? Deactivation requires zero
              on-hand/reserved stock and no pending or in-transit transfers.
              Inactive warehouses cannot be selected for new stock entries,
              transfers, or dispatches.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2 pt-2">
            <button
              type="button"
              disabled={togglingId === confirmDeactivateWarehouse?.id}
              onClick={() => setConfirmDeactivateWarehouse(null)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                !confirmDeactivateWarehouse ||
                togglingId === confirmDeactivateWarehouse.id
              }
              onClick={async () => {
                if (!confirmDeactivateWarehouse) return;
                await executeStatusToggle(
                  confirmDeactivateWarehouse,
                  "INACTIVE"
                );
              }}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors disabled:opacity-50"
            >
              {togglingId === confirmDeactivateWarehouse?.id
                ? "Deactivating..."
                : "Deactivate Warehouse"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 7. TOAST CONTAINER */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
