"use client";

import React, { useState } from "react";
import { Warehouse, Plus, Search, FileSpreadsheet } from "lucide-react";
import { MOCK_LOCATIONS, MOCK_DISTRIBUTORS } from "@/lib/mockData";
import { Location, Distributor } from "@/types";
import { WarehouseTable } from "@/components/company-admin/warehouses/WarehouseTable";
import { AddWarehouseModal } from "@/components/company-admin/warehouses/AddWarehouseModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";

export default function WarehousesPage() {
  const [locations, setLocations] = useState<Location[]>(() => MOCK_LOCATIONS);
  const [distributors] = useState<Distributor[]>(() => MOCK_DISTRIBUTORS);

  const [activeTab, setActiveTab] = useState<"all" | "company" | "distributor">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEntityFilter, setSelectedEntityFilter] = useState("all");

  // Modals & State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Location | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Filter locations
  const filteredLocations = locations.filter((loc) => {
    const matchesSearch =
      loc.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.Code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.Address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (loc.City && loc.City.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (loc.Supervisor_Name &&
        loc.Supervisor_Name.toLowerCase().includes(searchQuery.toLowerCase()));

    const isCompany = !loc.Distributor_ID;
    const isDistributor = Boolean(loc.Distributor_ID);

    let matchesTab = true;
    if (activeTab === "company") matchesTab = isCompany;
    else if (activeTab === "distributor") matchesTab = isDistributor;

    let matchesDropdown = true;
    if (selectedEntityFilter === "company") matchesDropdown = isCompany;
    else if (selectedEntityFilter === "distributor") matchesDropdown = isDistributor;

    return matchesSearch && matchesTab && matchesDropdown;
  });

  const handleOpenAdd = () => {
    setEditingWarehouse(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (warehouse: Location) => {
    setEditingWarehouse(warehouse);
    setIsAddModalOpen(true);
  };

  const handleSaveWarehouse = (whData: Location) => {
    if (editingWarehouse) {
      setLocations((prev) =>
        prev.map((l) =>
          l.Location_ID === whData.Location_ID ? whData : l
        )
      );

      addToast({
        type: "success",
        title: "Warehouse Updated",
        description: `Warehouse "${whData.Name}" details saved successfully.`,
      });
      setEditingWarehouse(null);
    } else {
      setLocations((prev) => [whData, ...prev]);

      addToast({
        type: "success",
        title: "Warehouse Created",
        description: `Warehouse "${whData.Name}" (${whData.Code}) added successfully.`,
      });
    }
    setIsAddModalOpen(false);
  };

  const handleExportCSV = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      ["Code,Name,Operating_Entity,City,Address,Capacity_Cases,Supervisor_Name,Supervisor_Contact,Status"]
        .concat(
          locations.map(
            (l) =>
              `"${l.Code}","${l.Name}","${
                l.Distributor_ID ? "Distributor-Owned" : "Company-Owned"
              }","${l.City || ""}","${l.Address}","${l.Capacity_Cases || 0}","${l.Supervisor_Name || ""}","${l.Supervisor_Contact || ""}","${l.Status}"`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `warehouses_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({
      type: "info",
      title: "Export Ready",
      description: "Warehouse registry exported to CSV format.",
    });
  };

  const companyCount = locations.filter((l) => !l.Distributor_ID).length;
  const distributorCount = locations.filter((l) => Boolean(l.Distributor_ID)).length;

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER (Clean, modern Linear/Stripe style) */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Warehouses
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Facility registry for storage warehouses, operating entities, and capacities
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

      {/* 2. TABS ROW (Only: All Warehouses, Company-Owned, Distributor-Owned) */}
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
            ({locations.length})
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
            ({companyCount})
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
            ({distributorCount})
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
            placeholder="Search warehouse name, code, city, supervisor, or address..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        {/* Operating Entity Filter Dropdown */}
        <select
          value={selectedEntityFilter}
          onChange={(e) => setSelectedEntityFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
        >
          <option value="all">All Operating Entities</option>
          <option value="company">Company-Owned Warehouses</option>
          <option value="distributor">Distributor-Owned Warehouses</option>
        </select>
      </div>

      {/* 4. WAREHOUSE TABLE (Exactly 7 Columns) */}
      <WarehouseTable
        locations={filteredLocations}
        distributors={distributors}
        onEditWarehouse={handleOpenEdit}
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
        distributors={distributors}
      />

      {/* 6. TOAST CONTAINER */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
