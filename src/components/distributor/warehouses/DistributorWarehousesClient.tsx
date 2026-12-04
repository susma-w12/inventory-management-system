"use client";

import React, { useState } from "react";
import { FileSpreadsheet, Plus, Search, Warehouse } from "lucide-react";
import { ToastContainer, type ToastMessage } from "@/components/ui/Toast";
import { DistributorWarehouseTable } from "@/components/distributor/warehouses/DistributorWarehouseTable";
import { DistributorWarehouseModal } from "@/components/distributor/warehouses/DistributorWarehouseModal";
import {
  createDistributorWarehouseAction,
  toggleDistributorWarehouseStatusAction,
  updateDistributorWarehouseAction,
} from "@/app/distributor/warehouses/actions";
import type {
  DistributorWarehouseActionResult,
  DistributorWarehouseItem,
  DistributorWarehouseMutationPayload,
} from "@/lib/distributor/warehouses";

interface DistributorWarehousesClientProps {
  initialWarehouses: DistributorWarehouseItem[];
  organizationName: string;
}

export function DistributorWarehousesClient({
  initialWarehouses,
  organizationName,
}: DistributorWarehousesClientProps) {
  const [warehouses, setWarehouses] =
    useState<DistributorWarehouseItem[]>(initialWarehouses);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] =
    useState<DistributorWarehouseItem | null>(null);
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
      (wh.supervisorName && wh.supervisorName.toLowerCase().includes(query));

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && wh.status === "ACTIVE") ||
      (statusFilter === "inactive" && wh.status === "INACTIVE");

    return matchesSearch && matchesStatus;
  });

  const activeCount = warehouses.filter((w) => w.status === "ACTIVE").length;
  const inactiveCount = warehouses.filter(
    (w) => w.status === "INACTIVE"
  ).length;

  const handleOpenAdd = () => {
    setEditingWarehouse(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (warehouse: DistributorWarehouseItem) => {
    if (warehouse.isSystem) {
      addToast({
        type: "error",
        title: "Read-Only Facility",
        description: "System-managed warehouses cannot be manually edited.",
      });
      return;
    }
    setEditingWarehouse(warehouse);
    setIsModalOpen(true);
  };

  const handleSaveWarehouse = async (
    payload: DistributorWarehouseMutationPayload,
    editingId?: string
  ): Promise<DistributorWarehouseActionResult<DistributorWarehouseItem>> => {
    if (editingId) {
      const res = await updateDistributorWarehouseAction(editingId, payload);
      if (res.ok && res.data) {
        const updated = res.data;
        setWarehouses((prev) =>
          prev.map((w) => (w.id === updated.id ? updated : w))
        );
        addToast({
          type: "success",
          title: "Godown Updated",
          description: `Godown "${updated.name}" details saved successfully.`,
        });
        setEditingWarehouse(null);
      }
      return res;
    }

    const res = await createDistributorWarehouseAction(payload);
    if (res.ok && res.data) {
      const created = res.data;
      setWarehouses((prev) => [created, ...prev]);
      addToast({
        type: "success",
        title: "Godown Created",
        description: `Godown "${created.name}" (${created.code}) added successfully.`,
      });
    }
    return res;
  };

  const handleToggleStatus = async (warehouse: DistributorWarehouseItem) => {
    if (warehouse.isSystem) {
      addToast({
        type: "error",
        title: "Read-Only Facility",
        description: "System-managed warehouses cannot be deactivated.",
      });
      return;
    }

    const nextStatus = warehouse.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setTogglingId(warehouse.id);

    try {
      const res = await toggleDistributorWarehouseStatusAction(
        warehouse.id,
        nextStatus
      );
      if (!res.ok || !res.data) {
        addToast({
          type: "error",
          title: "Status Update Failed",
          description: res.error || "Unable to update godown status.",
        });
        return;
      }

      const updated = res.data;
      setWarehouses((prev) =>
        prev.map((w) => (w.id === updated.id ? updated : w))
      );
      addToast({
        type: "success",
        title:
          nextStatus === "ACTIVE" ? "Godown Activated" : "Godown Deactivated",
        description: `"${updated.name}" is now ${
          nextStatus === "ACTIVE" ? "Active" : "Inactive"
        }.`,
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleExportCSV = () => {
    const rows = [
      "Code,Name,Type,City,Address,Capacity_Cases,Supervisor_Name,Supervisor_Contact,Status",
      ...warehouses.map((w) =>
        [
          w.code,
          w.name,
          w.type,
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
    link.setAttribute("download", "distributor_godowns.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      {/* 1. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Warehouse className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Godowns &amp; Warehouses
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage storage godowns owned by {organizationName}.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={warehouses.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Godown
          </button>
        </div>
      </div>

      {/* 2. TABS */}
      <div className="border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            statusFilter === "all"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          All Godowns
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({warehouses.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("active")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            statusFilter === "active"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Active
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({activeCount})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("inactive")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            statusFilter === "inactive"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Inactive
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({inactiveCount})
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
            placeholder="Search godown name, code, city, supervisor, or address..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "active" | "inactive")
          }
          className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      {/* 4. TABLE */}
      <DistributorWarehouseTable
        warehouses={filteredWarehouses}
        togglingId={togglingId}
        onEditWarehouse={handleOpenEdit}
        onToggleStatus={handleToggleStatus}
      />

      {/* 5. ADD / EDIT MODAL */}
      <DistributorWarehouseModal
        key={`${editingWarehouse?.id ?? "new"}-${isModalOpen ? "open" : "closed"}`}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingWarehouse(null);
        }}
        onSubmit={handleSaveWarehouse}
        initialWarehouse={editingWarehouse}
      />

      {/* 6. TOASTS */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
