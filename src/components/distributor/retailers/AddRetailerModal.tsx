"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Store,
  AlertCircle,
  ChevronsUpDown,
  Check,
  Search,
  MapPin,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Retailer } from "@/types";
import type { DistributorRetailerSalesmanOption } from "@/lib/distributor/retailers";

type EditableRetailer = Retailer & { Assigned_Salesman_ID?: string | null };

interface AddRetailerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveRetailer: (retailer: Retailer, salesmanId: string | null) => void;
  initialRetailer?: EditableRetailer | null;
  nextAutoCode?: string;
  availableRoutes?: string[];
  salesmen?: DistributorRetailerSalesmanOption[];
}

export function AddRetailerModal({
  isOpen,
  onClose,
  onSaveRetailer,
  initialRetailer,
  nextAutoCode = "RET-006",
  availableRoutes = [],
  salesmen = [],
}: AddRetailerModalProps) {
  const [name, setName] = useState("");
  const [proprietor, setProprietor] = useState("");
  const [phone, setPhone] = useState("+977-");
  const [beat, setBeat] = useState(availableRoutes[0] || "");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [panVat, setPanVat] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [salesmanId, setSalesmanId] = useState("");
  const [error, setError] = useState("");

  // Searchable Route Combobox state
  const [routeDropdownOpen, setRouteDropdownOpen] = useState(false);
  const [routeQuery, setRouteQuery] = useState("");
  const routeBoxRef = useRef<HTMLDivElement>(null);
  const routeSearchInputRef = useRef<HTMLInputElement>(null);

  const routeOptions = useMemo(() => {
    return Array.from(
      new Set([
        ...availableRoutes,
        ...(initialRetailer?.Beat ? [initialRetailer.Beat] : []),
      ])
    ).sort();
  }, [availableRoutes, initialRetailer]);

  // Only salesmen who work on the selected route can be picked.
  const routeSalesmen = useMemo(() => {
    const route = beat.trim().toLowerCase();
    if (!route) return [];
    return salesmen.filter((s) =>
      s.beatNames.some((name) => name.trim().toLowerCase() === route)
    );
  }, [salesmen, beat]);

  // Drop a salesman when the route changes to a route he does not cover.
  useEffect(() => {
    if (!salesmanId) return;
    if (!routeSalesmen.some((s) => s.id === salesmanId)) {
      setSalesmanId("");
    }
  }, [routeSalesmen, salesmanId]);

  const filteredRouteOptions = useMemo(() => {
    if (!routeQuery.trim()) return routeOptions;
    const q = routeQuery.toLowerCase();
    return routeOptions.filter((r) => r.toLowerCase().includes(q));
  }, [routeOptions, routeQuery]);

  useEffect(() => {
    if (!isOpen) {
      setRouteDropdownOpen(false);
      setRouteQuery("");
      return;
    }

    if (initialRetailer) {
      setName(initialRetailer.Name || "");
      setProprietor(initialRetailer.Proprietor || "");
      setPhone(initialRetailer.Phone || "+977-");
      setBeat(initialRetailer.Beat || initialRetailer.Area || availableRoutes[0] || "");
      setAddress(initialRetailer.Address || "");
      setLandmark(initialRetailer.Landmark || "");
      setPanVat(
        initialRetailer.PAN_VAT === "N/A" ? "" : initialRetailer.PAN_VAT || ""
      );
      setStatus(initialRetailer.Status === "inactive" ? "inactive" : "active");
      setSalesmanId(initialRetailer.Assigned_Salesman_ID || "");
      setError("");
    } else {
      setName("");
      setProprietor("");
      setPhone("+977-");
      setBeat(availableRoutes[0] || "");
      setAddress("");
      setLandmark("");
      setPanVat("");
      setStatus("active");
      setSalesmanId("");
      setError("");
    }
  }, [isOpen, initialRetailer]);

  useEffect(() => {
    if (routeDropdownOpen) {
      const t = setTimeout(() => routeSearchInputRef.current?.focus(), 25);
      return () => clearTimeout(t);
    } else {
      setRouteQuery("");
    }
  }, [routeDropdownOpen]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        routeBoxRef.current &&
        !routeBoxRef.current.contains(e.target as Node)
      ) {
        setRouteDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && routeDropdownOpen) {
        e.preventDefault();
        setRouteDropdownOpen(false);
      }
    }
    if (routeDropdownOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [routeDropdownOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter the store name.");
      return;
    }
    if (!proprietor.trim()) {
      setError("Please enter the proprietor name.");
      return;
    }
    if (!phone.trim() || phone.trim() === "+977-") {
      setError("Please enter a valid contact phone number.");
      return;
    }
    if (!beat.trim()) {
      setError("Please select or enter a Route / Beat.");
      return;
    }
    if (!address.trim()) {
      setError("Please enter the physical address.");
      return;
    }

    const retailerPayload: Retailer = {
      Retailer_ID: initialRetailer?.Retailer_ID || `ret-${Date.now()}`,
      Business_ID: initialRetailer?.Business_ID || "bus-001",
      Distributor_ID: initialRetailer?.Distributor_ID || "dist-001",
      Code: initialRetailer?.Code || nextAutoCode,
      Name: name.trim(),
      Proprietor: proprietor.trim(),
      Phone: phone.trim(),
      Area: beat.split("-")[0]?.trim() || "Kathmandu",
      Beat: beat.trim(),
      Address: address.trim(),
      Landmark: landmark.trim() || undefined,
      PAN_VAT: panVat.trim() || "N/A",
      Total_Orders: initialRetailer?.Total_Orders ?? 0,
      Created_At: initialRetailer?.Created_At || new Date().toISOString(),
      Status: status,
    };

    onSaveRetailer(retailerPayload, salesmanId || null);
    onClose();
  };

  const trimmedQuery = routeQuery.trim();
  const exactRouteMatch = routeOptions.some(
    (r) => r.toLowerCase() === trimmedQuery.toLowerCase()
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-white border-slate-200 max-w-2xl overflow-visible">
        <DialogHeader className="mb-3">
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
            <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </div>
            <span>
              {initialRetailer
                ? `Edit Retailer: ${initialRetailer.Name}`
                : "Register New Retail Outlet"}
            </span>
          </DialogTitle>
          <DialogDescription>
            {initialRetailer
              ? "Update store details, route assignment, and Kathmandu delivery landmarks."
              : "Quick-entry onboarding for grocery stores, supermarkets, and wholesalers."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {/* Clean 2-Column Non-Scrolling Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-3">
            {/* LEFT COLUMN: Store Name, Proprietor Name, Phone Number, Route/Beat (Searchable Combobox) */}
            <div className="space-y-3">
              {/* 1. Store Name */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Store Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Annapurna Department Store"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg font-medium text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              {/* 2. Proprietor Name */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Proprietor Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ram Krishna Shrestha"
                  value={proprietor}
                  onChange={(e) => setProprietor(e.target.value)}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              {/* 3. Phone Number */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg font-mono text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              {/* 4. Route/Beat (Searchable Combobox) */}
              <div ref={routeBoxRef} className="space-y-1 relative">
                <label className="block text-xs font-semibold text-slate-700">
                  Route / Beat <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  role="combobox"
                  aria-expanded={routeDropdownOpen}
                  aria-label="Route / Beat"
                  onClick={() => setRouteDropdownOpen((prev) => !prev)}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg bg-white text-slate-900 flex items-center justify-between hover:border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  <span className="flex items-center gap-2 truncate">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-medium truncate">
                      {beat || "Select Route / Beat"}
                    </span>
                  </span>
                  <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-2" />
                </button>

                {routeOptions.length === 0 && !routeDropdownOpen && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-1.5 leading-snug">
                    No routes exist yet. Open the list, type a new route name,
                    then click <span className="font-semibold">Use route</span>. You
                    can also add routes in Manage Routes.
                  </p>
                )}

                {routeDropdownOpen && (
                  <div className="absolute left-0 bottom-full mb-1.5 z-50 w-full rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden animate-in fade-in duration-100">
                    <div className="p-2 border-b border-slate-100 bg-slate-50/75">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          ref={routeSearchInputRef}
                          type="text"
                          value={routeQuery}
                          onChange={(e) => setRouteQuery(e.target.value)}
                          placeholder="Search route / beat..."
                          className="w-full h-8 pl-8 pr-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
                        />
                      </div>
                    </div>

                    <div className="max-h-44 overflow-y-auto py-1 divide-y divide-slate-50">
                      {filteredRouteOptions.map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => {
                            setBeat(option);
                            setRouteDropdownOpen(false);
                          }}
                          className={cn(
                            "w-full px-3 py-2 text-left text-xs flex items-center gap-2 hover:bg-slate-50 transition-colors",
                            beat === option && "bg-slate-50 font-semibold text-slate-900"
                          )}
                        >
                          <Check
                            className={cn(
                              "w-3.5 h-3.5 shrink-0",
                              beat === option
                                ? "text-slate-900 opacity-100"
                                : "opacity-0"
                            )}
                          />
                          <span className="truncate">{option}</span>
                        </button>
                      ))}

                      {trimmedQuery.length > 0 && !exactRouteMatch && (
                        <button
                          type="button"
                          onClick={() => {
                            setBeat(trimmedQuery);
                            setRouteDropdownOpen(false);
                          }}
                          className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 font-medium"
                        >
                          Use route: &quot;{trimmedQuery}&quot;
                        </button>
                      )}

                      {filteredRouteOptions.length === 0 && !trimmedQuery && (
                        <div className="py-4 text-center text-xs text-slate-400">
                          No routes found.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Salesman for this route (manual choice) */}
              <div className="space-y-1">
                <label
                  htmlFor="retailer-salesman"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Salesman
                </label>
                <select
                  id="retailer-salesman"
                  value={salesmanId}
                  onChange={(e) => setSalesmanId(e.target.value)}
                  disabled={routeSalesmen.length === 0}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                >
                  <option value="">No salesman</option>
                  {routeSalesmen.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
                {routeSalesmen.length === 0 ? (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-1.5 leading-snug">
                    No salesman works on this route. Pick a route with a
                    salesman, or assign one in Salesmen &gt; Assign Route.
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Only salesmen on this route are listed. The outlet stays
                    unassigned if you keep No salesman.
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Auto-generated Retailer Code (read-only), PAN/VAT, Physical Address, Landmark */}
            <div className="space-y-3">
              {/* 1. Retailer Code (Read-only) */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Retailer Code
                </label>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={initialRetailer ? initialRetailer.Code : ""}
                  placeholder={`Auto-generated (e.g. ${nextAutoCode})`}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg font-mono text-slate-500 bg-slate-100 cursor-not-allowed placeholder:text-slate-400"
                />
              </div>

              {/* 2. PAN / VAT Number */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  PAN / VAT Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 601928374"
                  value={panVat}
                  onChange={(e) => setPanVat(e.target.value)}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg font-mono text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              {/* 3. Physical Address */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Physical Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Baluwatar Chowk, Ward 4, Kathmandu"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              {/* 4. Landmark / Delivery Notes */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Landmark / Delivery Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Opposite Baluwatar Temple, blue shutter"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer: Status toggle in Edit mode on left, Cancel & Save Retailer on right */}
          <DialogFooter className="mt-4 pt-3.5 flex-row items-center justify-between gap-2">
            <div>
              {initialRetailer && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600">
                    Status:
                  </span>
                  <select
                    aria-label="Account Status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as "active" | "inactive")
                    }
                    className="h-8 px-2.5 text-xs border border-slate-200 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                className="border-slate-200 text-xs h-9 px-3.5"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-9 px-4"
              >
                {initialRetailer ? "Save Changes" : "Save Retailer"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
