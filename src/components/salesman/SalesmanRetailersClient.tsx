"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  MapPin,
  Phone,
  User,
  Store,
  X,
  PlusCircle,
  CheckCircle2,
  ChevronRight,
  Loader2,
} from "lucide-react";
import {
  RouteCombobox,
  RouteOption,
} from "@/components/distributor/retailers/RouteCombobox";
import type {
  SalesmanPortalRetailerItem,
  SalesmanRetailersPortalData,
} from "@/lib/salesman/retailers";
import { createSalesmanRetailerAction } from "@/app/salesman/retailers/actions";

interface SalesmanRetailersClientProps {
  initialData: SalesmanRetailersPortalData;
}

export function SalesmanRetailersClient({
  initialData,
}: SalesmanRetailersClientProps) {
  const [retailers, setRetailers] = useState<SalesmanPortalRetailerItem[]>(
    initialData.retailers
  );
  const [assignedBeats, setAssignedBeats] = useState(
    initialData.assignedBeats
  );

  const [search, setSearch] = useState("");
  const [selectedArea, setSelectedArea] = useState("all");
  const [selectedRetailer, setSelectedRetailer] =
    useState<SalesmanPortalRetailerItem | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Add Retailer Form State
  const [shopName, setShopName] = useState("");
  const [proprietorName, setProprietorName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedBeatId, setSelectedBeatId] = useState<string>(
    initialData.assignedBeats[0]?.id ?? ""
  );
  const [area, setArea] = useState(
    initialData.assignedBeats[0]?.area ?? initialData.assignedBeats[0]?.name ?? ""
  );
  const [address, setAddress] = useState("");
  const [channelType, setChannelType] = useState("Kirana Store");
  const [formError, setFormError] = useState<string | null>(null);

  const areaOptions = useMemo<RouteOption[]>(() => {
    const counts = new Map<string, number>();
    for (const beat of assignedBeats) {
      counts.set(beat.name, 0);
    }
    for (const r of retailers) {
      const key = r.beatName || r.area;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([value, count]) => ({
      value,
      count,
    }));
  }, [assignedBeats, retailers]);

  const filteredRetailers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return retailers.filter((r) => {
      const routeLabel = r.beatName || r.area;
      const matchesArea = selectedArea === "all" || routeLabel === selectedArea;
      const matchesQuery =
        !q ||
        r.shopName.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.proprietorName.toLowerCase().includes(q);
      return matchesArea && matchesQuery;
    });
  }, [retailers, search, selectedArea]);

  const handleBeatSelectChange = (beatId: string) => {
    setSelectedBeatId(beatId);
    const beat = assignedBeats.find((b) => b.id === beatId);
    if (beat) {
      setArea(beat.area || beat.name);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !shopName.trim() ||
      !proprietorName.trim() ||
      !phone.trim() ||
      !area.trim() ||
      !address.trim()
    ) {
      setFormError("Please fill in all required retailer fields.");
      return;
    }

    setFormError(null);
    startTransition(async () => {
      const res = await createSalesmanRetailerAction({
        shopName,
        proprietorName,
        phone,
        area,
        address,
        beatId: selectedBeatId || null,
        channelType,
      });

      if (!res.ok) {
        setFormError(res.error);
        return;
      }

      setRetailers(res.data.portalData.retailers);
      setAssignedBeats(res.data.portalData.assignedBeats);
      setShopName("");
      setProprietorName("");
      setPhone("");
      setSelectedBeatId(res.data.portalData.assignedBeats[0]?.id ?? "");
      setArea(
        res.data.portalData.assignedBeats[0]?.area ??
          res.data.portalData.assignedBeats[0]?.name ??
          ""
      );
      setAddress("");
      setChannelType("Kirana Store");
      setFormError(null);
      setIsAddOpen(false);
      setToastMessage(
        `Added ${res.data.created.shopName} (${res.data.created.code}) to your assigned outlets`
      );
      setTimeout(() => setToastMessage(null), 4000);
    });
  };

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#162B4C]">Retailers</h1>
          <p className="text-xs text-slate-500">
            {retailers.length} assigned shops in your territory
            {assignedBeats.length > 0
              ? ` • ${assignedBeats.map((b) => b.name).join(", ")}`
              : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-1.5 bg-[#162B4C] hover:bg-[#1e3a66] text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Retailer</span>
        </button>
      </div>

      {/* Inline Toast Feedback */}
      {toastMessage && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium px-3.5 py-2.5 rounded-xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Search & Area Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shop name, code, or phone..."
            className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-10 pr-9 text-xs text-[#162B4C] placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <RouteCombobox
          routes={areaOptions}
          selectedRoute={selectedArea}
          onSelectRoute={setSelectedArea}
          totalCount={retailers.length}
          placeholder="Filter by Area/Beat"
          selectedPrefix="Area/Beat:"
          allLabel="All"
          searchPlaceholder="Search area / beat..."
          emptyText="No matching area found."
        />
      </div>

      {/* Retailer List */}
      {filteredRetailers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <Store className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#162B4C]">
            No retailers found
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {retailers.length === 0
              ? "No retailers are currently assigned to your route. Add a retailer or contact your distributor admin."
              : "Try clearing your search or selecting another area."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredRetailers.map((retailer) => (
            <button
              key={retailer.id}
              type="button"
              onClick={() => setSelectedRetailer(retailer)}
              className="w-full text-left bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs hover:border-slate-300 active:bg-slate-50 transition-colors flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
                    {retailer.code}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {retailer.channelType}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#162B4C] truncate mt-1.5">
                  {retailer.shopName}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    {retailer.beatName ? `${retailer.beatName} (${retailer.area})` : retailer.area}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Phone className="w-3 h-3 text-slate-400" />
                    {retailer.phone}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Retailer Details Bottom Sheet Modal */}
      {selectedRetailer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedRetailer(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md tabular-nums">
                  {selectedRetailer.code}
                </span>
                <h2 className="text-base font-bold text-[#162B4C] mt-1.5">
                  {selectedRetailer.shopName}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedRetailer.channelType} &bull;{" "}
                  {selectedRetailer.lastVisitedLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRetailer(null)}
                aria-label="Close details"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5 text-slate-700">
                <User className="w-4 h-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-[11px] text-slate-400">Proprietor</p>
                  <p className="font-semibold text-[#162B4C]">
                    {selectedRetailer.proprietorName}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-[11px] text-slate-400">Phone Number</p>
                  <p className="font-semibold text-[#162B4C] tabular-nums">
                    {selectedRetailer.phone}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-slate-400">
                    Area &amp; Address
                  </p>
                  <p className="font-semibold text-[#162B4C]">
                    {selectedRetailer.beatName
                      ? `${selectedRetailer.beatName} • ${selectedRetailer.area}`
                      : selectedRetailer.area}
                  </p>
                  <p className="text-slate-600">{selectedRetailer.address}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSelectedRetailer(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                Close
              </button>
              <Link
                href={`/salesman/orders/new?retailerId=${selectedRetailer.id}`}
                className="flex-[2] py-2.5 px-4 rounded-xl bg-[#162B4C] hover:bg-[#1e3a66] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create Order for Retailer</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Add New Retailer Modal / Bottom Sheet */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => !isPending && setIsAddOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 p-5 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#162B4C]">
                  Add New Retailer
                </h2>
                <p className="text-xs text-slate-500">
                  Outlet will be automatically assigned to your account
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isPending && setIsAddOpen(false)}
                aria-label="Close form"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              {formError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shop Name *
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g., Everest Kirana Pasal"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15 focus:border-[#162B4C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Proprietor / Contact Name *
                </label>
                <input
                  type="text"
                  value={proprietorName}
                  onChange={(e) => setProprietorName(e.target.value)}
                  placeholder="e.g., Dipak Shrestha"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15 focus:border-[#162B4C]"
                />
              </div>

              {assignedBeats.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Beat / Route
                  </label>
                  <select
                    value={selectedBeatId}
                    onChange={(e) => handleBeatSelectChange(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#162B4C] bg-white focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15 focus:border-[#162B4C]"
                  >
                    <option value="">Other / Unlinked Beat</option>
                    {assignedBeats.map((beat) => (
                      <option key={beat.id} value={beat.id}>
                        {beat.name} ({beat.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+977 98..."
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15 focus:border-[#162B4C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Area / Beat *
                  </label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g., Naxal"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15 focus:border-[#162B4C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Channel Type
                </label>
                <select
                  value={channelType}
                  onChange={(e) => setChannelType(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#162B4C] bg-white focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15 focus:border-[#162B4C]"
                >
                  <option value="Kirana Store">Kirana Store</option>
                  <option value="Mini Mart">Mini Mart</option>
                  <option value="Supermarket">Supermarket</option>
                  <option value="Tea & Dairy Shop">Tea &amp; Dairy Shop</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Address *
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street / Tole / Landmark"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm text-[#162B4C] focus:outline-none focus:ring-2 focus:ring-[#162B4C]/15 focus:border-[#162B4C]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setIsAddOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-[2] py-2.5 px-4 rounded-xl bg-[#162B4C] hover:bg-[#1e3a66] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Retailer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
