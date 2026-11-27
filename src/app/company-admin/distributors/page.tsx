"use client";

import React, { useState } from "react";
import { Users, Plus, Search, FileSpreadsheet } from "lucide-react";
import { MOCK_DISTRIBUTORS, MOCK_LOCATIONS } from "@/lib/mockData";
import { Distributor, Location } from "@/types";
import { DistributorTable } from "@/components/company-admin/distributors/DistributorTable";
import { DistributorDetailsDrawer } from "@/components/company-admin/distributors/DistributorDetailsDrawer";
import { AddDistributorModal } from "@/components/company-admin/distributors/AddDistributorModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";

export default function DistributorsPage() {
  const [distributors, setDistributors] = useState<Distributor[]>(() => MOCK_DISTRIBUTORS);
  const [locations, setLocations] = useState<Location[]>(() => MOCK_LOCATIONS);

  const [activeTab, setActiveTab] = useState<"all" | "active" | "inactive">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTerritory, setSelectedTerritory] = useState("all");

  // Modals & Drawers
  const [selectedDistributor, setSelectedDistributor] = useState<Distributor | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingDistributor, setEditingDistributor] = useState<Distributor | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Distinct territories list for filtering
  const territories = Array.from(
    new Set(distributors.map((d) => d.Territory).filter(Boolean))
  ) as string[];

  // Filter distributors
  const filteredDistributors = distributors.filter((dist) => {
    const matchesSearch =
      dist.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dist.Code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dist.PAN_VAT.includes(searchQuery) ||
      dist.Contact.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (dist.Territory && dist.Territory.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus =
      activeTab === "all" || dist.Status === activeTab;

    const matchesTerritory =
      selectedTerritory === "all" || dist.Territory === selectedTerritory;

    return matchesSearch && matchesStatus && matchesTerritory;
  });

  const handleOpenDrawer = (distributor: Distributor) => {
    setSelectedDistributor(distributor);
    setIsDrawerOpen(true);
  };

  const handleOpenAdd = () => {
    setEditingDistributor(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (distributor: Distributor) => {
    setEditingDistributor(distributor);
    setIsAddModalOpen(true);
  };

  const handleSaveDistributor = (
    distData: Distributor,
    linkedWarehouseId?: string
  ) => {
    if (editingDistributor) {
      setDistributors((prev) =>
        prev.map((d) =>
          d.Distributor_ID === distData.Distributor_ID ? distData : d
        )
      );

      // Update linked warehouse if changed
      if (linkedWarehouseId) {
        setLocations((prev) =>
          prev.map((loc) => {
            if (loc.Location_ID === linkedWarehouseId) {
              return { ...loc, Distributor_ID: distData.Distributor_ID };
            }
            if (
              loc.Distributor_ID === distData.Distributor_ID &&
              loc.Location_ID !== linkedWarehouseId
            ) {
              return { ...loc, Distributor_ID: null };
            }
            return loc;
          })
        );
      }

      if (selectedDistributor?.Distributor_ID === distData.Distributor_ID) {
        setSelectedDistributor(distData);
      }

      addToast({
        type: "success",
        title: "Distributor Profile Updated",
        description: `Partner "${distData.Name}" details saved successfully.`,
      });
      setEditingDistributor(null);
    } else {
      setDistributors((prev) => [distData, ...prev]);

      if (linkedWarehouseId) {
        setLocations((prev) =>
          prev.map((loc) =>
            loc.Location_ID === linkedWarehouseId
              ? { ...loc, Distributor_ID: distData.Distributor_ID }
              : loc
          )
        );
      }

      addToast({
        type: "success",
        title: "Distributor Onboarded",
        description: `Partner "${distData.Name}" (${distData.Code}) successfully registered.`,
      });
    }
    setIsAddModalOpen(false);
  };

  const handleExportCSV = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      ["Code,Name,Territory,PAN_VAT,Contact,Status"]
        .concat(
          distributors.map(
            (d) =>
              `"${d.Code}","${d.Name}","${d.Territory || ""}","${d.PAN_VAT}","${d.Contact}","${d.Status}"`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `distributors_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({
      type: "info",
      title: "Export Ready",
      description: "Distributors list exported to CSV format.",
    });
  };

  const activeCount = distributors.filter((d) => d.Status === "active").length;
  const inactiveCount = distributors.filter((d) => d.Status === "inactive").length;

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER (Clean, modern Linear/Stripe style) */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Distributors Registry
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain authorized FMCG distribution channel partners, sales territories, and tax credentials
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
            Add Distributor
          </button>
        </div>
      </div>

      {/* 2. TABS ROW (Matching Inventory, Transfers, Orders, Catalog) */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          onClick={() => setActiveTab("all")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            activeTab === "all"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          All Partners
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({distributors.length})
          </span>
        </button>

        <button
          onClick={() => setActiveTab("active")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            activeTab === "active"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Active Partners
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({activeCount})
          </span>
        </button>

        <button
          onClick={() => setActiveTab("inactive")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            activeTab === "inactive"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Inactive Partners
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
            placeholder="Search distributor name, code, PAN, or contact..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        {/* Territory Filter Dropdown */}
        <select
          value={selectedTerritory}
          onChange={(e) => setSelectedTerritory(e.target.value)}
          className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
        >
          <option value="all">All Sales Territories</option>
          {territories.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* 4. DISTRIBUTOR TABLE */}
      <DistributorTable
        distributors={filteredDistributors}
        onDistributorClick={handleOpenDrawer}
        onEditDistributor={handleOpenEdit}
      />

      {/* 5. DISTRIBUTOR DETAILS DRAWER */}
      <DistributorDetailsDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        distributor={selectedDistributor}
        onEdit={handleOpenEdit}
      />

      {/* 6. ADD / EDIT DISTRIBUTOR MODAL */}
      <AddDistributorModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingDistributor(null);
        }}
        onSubmit={handleSaveDistributor}
        initialDistributor={editingDistributor}
        locations={locations}
      />

      {/* 7. TOAST CONTAINER */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
