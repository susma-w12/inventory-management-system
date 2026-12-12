"use client";

import React, { useMemo, useState } from "react";
import {
  MapPin,
  Store,
  CheckCircle2,
  AlertTriangle,
  Search,
  Route,
  Loader2,
  Users,
  Plus,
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
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type {
  DistributorBeatOption,
  DistributorRetailerOption,
  DistributorSalesmanItem,
  DistributorSalesmenDirectoryData,
} from "@/lib/distributor/salesmen";
import { saveSalesmanRouteAssignmentsAction } from "@/app/distributor/salesmen/actions";
import { createBeatAction } from "@/app/distributor/beats/actions";

interface AssignRouteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  salesmen: DistributorSalesmanItem[];
  beatOptions: DistributorBeatOption[];
  retailerOptions: DistributorRetailerOption[];
  initialSalesmanId?: string | null;
  onBeatCreated?: (beat: DistributorBeatOption) => void;
  onSaved: (
    directory: DistributorSalesmenDirectoryData,
    summary: {
      salesmanName: string;
      assignedBeatCount: number;
      assignedRetailerCount: number;
      reassignedCount: number;
      unassignedCount: number;
    }
  ) => void;
}

export function AssignRouteModal({
  open,
  onOpenChange,
  salesmen,
  beatOptions,
  retailerOptions,
  initialSalesmanId,
  onBeatCreated,
  onSaved,
}: AssignRouteModalProps) {
  const defaultSalesmanId = useMemo(() => {
    if (
      initialSalesmanId &&
      salesmen.some((s) => s.id === initialSalesmanId)
    ) {
      return initialSalesmanId;
    }
    return salesmen[0]?.id ?? "";
  }, [initialSalesmanId, salesmen]);

  const [selectedSalesmanId, setSelectedSalesmanId] =
    useState<string>(defaultSalesmanId);
  const [selectedBeatIds, setSelectedBeatIds] = useState<string[]>(() => {
    const sm = salesmen.find((s) => s.id === defaultSalesmanId);
    return sm?.assignedBeatIds ?? [];
  });
  const [selectedRetailerIds, setSelectedRetailerIds] = useState<string[]>(
    () => {
      const sm = salesmen.find((s) => s.id === defaultSalesmanId);
      return sm?.assignedRetailerIds ?? [];
    }
  );
  const [retailerSearch, setRetailerSearch] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [localCreatedBeats, setLocalCreatedBeats] = useState<
    DistributorBeatOption[]
  >([]);
  const [showAddRoute, setShowAddRoute] = useState(false);
  const [newRouteName, setNewRouteName] = useState("");
  const [isCreatingRoute, setIsCreatingRoute] = useState(false);
  const [createRouteError, setCreateRouteError] = useState<string | null>(null);

  const mergedBeatOptions = useMemo(() => {
    const byId = new Map<string, DistributorBeatOption>();
    for (const b of beatOptions) byId.set(b.id, b);
    for (const b of localCreatedBeats) byId.set(b.id, b);
    return Array.from(byId.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [beatOptions, localCreatedBeats]);

  const handleCreateRoute = async () => {
    const trimmed = newRouteName.trim();
    if (!trimmed) {
      setCreateRouteError("Route name is required.");
      return;
    }

    setCreateRouteError(null);
    setIsCreatingRoute(true);
    try {
      const res = await createBeatAction({ name: trimmed });
      if (!res.ok) {
        setCreateRouteError(res.error);
        return;
      }

      const createdBeat: DistributorBeatOption = {
        id: res.data.id,
        code: res.data.code,
        name: res.data.name,
        area: res.data.area,
      };
      setLocalCreatedBeats((prev) => [...prev, createdBeat]);
      setSelectedBeatIds((prev) =>
        prev.includes(createdBeat.id) ? prev : [...prev, createdBeat.id]
      );
      setNewRouteName("");
      setShowAddRoute(false);
      onBeatCreated?.(createdBeat);
    } catch (err) {
      setCreateRouteError(
        err instanceof Error ? err.message : "Failed to create route."
      );
    } finally {
      setIsCreatingRoute(false);
    }
  };

  const selectedSalesman = useMemo(
    () => salesmen.find((s) => s.id === selectedSalesmanId) ?? null,
    [salesmen, selectedSalesmanId]
  );

  const handleSalesmanChange = (nextSalesmanId: string) => {
    setSelectedSalesmanId(nextSalesmanId);
    const sm = salesmen.find((s) => s.id === nextSalesmanId);
    setSelectedBeatIds(sm?.assignedBeatIds ?? []);
    setSelectedRetailerIds(sm?.assignedRetailerIds ?? []);
    setErrorMessage(null);
  };

  const toggleBeat = (beatId: string) => {
    setSelectedBeatIds((prev) =>
      prev.includes(beatId)
        ? prev.filter((id) => id !== beatId)
        : [...prev, beatId]
    );
  };

  const toggleRetailer = (retailerId: string) => {
    setSelectedRetailerIds((prev) =>
      prev.includes(retailerId)
        ? prev.filter((id) => id !== retailerId)
        : [...prev, retailerId]
    );
  };

  const retailerCountByBeat = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of retailerOptions) {
      if (r.beatId) {
        map.set(r.beatId, (map.get(r.beatId) ?? 0) + 1);
      }
    }
    return map;
  }, [retailerOptions]);

  const selectedBeatSet = useMemo(
    () => new Set(selectedBeatIds),
    [selectedBeatIds]
  );
  const selectedRetailerSet = useMemo(
    () => new Set(selectedRetailerIds),
    [selectedRetailerIds]
  );

  const groupedRetailersByBeat = useMemo(() => {
    const q = retailerSearch.trim().toLowerCase();
    const matchesSearch = (r: DistributorRetailerOption) =>
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.code.toLowerCase().includes(q) ||
      r.area.toLowerCase().includes(q) ||
      (r.beatName?.toLowerCase().includes(q) ?? false);

    const groups: {
      beat: DistributorBeatOption;
      retailers: DistributorRetailerOption[];
    }[] = [];

    for (const beat of beatOptions) {
      if (!selectedBeatSet.has(beat.id)) continue;
      const matching = retailerOptions.filter(
        (r) => r.beatId === beat.id && matchesSearch(r)
      );
      groups.push({ beat, retailers: matching });
    }

    const otherAssignedOrUnlinked = retailerOptions.filter(
      (r) =>
        (!r.beatId || !selectedBeatSet.has(r.beatId)) &&
        (selectedRetailerSet.has(r.id) ||
          r.assignedSalesmanId === selectedSalesmanId) &&
        matchesSearch(r)
    );

    return { groups, otherAssignedOrUnlinked };
  }, [
    beatOptions,
    retailerOptions,
    retailerSearch,
    selectedBeatSet,
    selectedRetailerSet,
    selectedSalesmanId,
  ]);

  const selectAllInBeat = (beatRetailers: DistributorRetailerOption[]) => {
    const ids = beatRetailers.map((r) => r.id);
    setSelectedRetailerIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const clearBeatRetailers = (beatRetailers: DistributorRetailerOption[]) => {
    const removeSet = new Set(beatRetailers.map((r) => r.id));
    setSelectedRetailerIds((prev) => prev.filter((id) => !removeSet.has(id)));
  };

  const reviewSummary = useMemo(() => {
    const previousRetailerIds = new Set(
      selectedSalesman?.assignedRetailerIds ?? []
    );
    const reassignments = retailerOptions.filter(
      (r) =>
        selectedRetailerSet.has(r.id) &&
        r.assignedSalesmanId !== null &&
        r.assignedSalesmanId !== selectedSalesmanId
    );
    const unassignments = retailerOptions.filter(
      (r) => previousRetailerIds.has(r.id) && !selectedRetailerSet.has(r.id)
    );
    const selectedBeatNames = beatOptions
      .filter((b) => selectedBeatSet.has(b.id))
      .map((b) => b.name);

    return {
      selectedBeatNames,
      reassignments,
      unassignments,
    };
  }, [
    beatOptions,
    retailerOptions,
    selectedBeatSet,
    selectedRetailerSet,
    selectedSalesman,
    selectedSalesmanId,
  ]);

  const handleSave = async () => {
    if (!selectedSalesman) {
      setErrorMessage("Please select a salesman.");
      return;
    }

    setErrorMessage(null);
    setIsSaving(true);
    try {
      const res = await saveSalesmanRouteAssignmentsAction({
        salesmanId: selectedSalesman.id,
        beatIds: selectedBeatIds,
        retailerIds: selectedRetailerIds,
      });

      if (!res.ok) {
        setErrorMessage(res.error);
        return;
      }

      onSaved(res.data.directory, {
        salesmanName: selectedSalesman.fullName,
        assignedBeatCount: res.data.summary.assignedBeatCount,
        assignedRetailerCount: res.data.summary.assignedRetailerCount,
        reassignedCount: res.data.summary.reassignedCount,
        unassignedCount: res.data.summary.unassignedCount,
      });
      onOpenChange(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Route className="w-4 h-4 text-slate-700" />
            Assign Route &amp; Retailers
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Select a salesman, assign one or more beats, and choose which
            retailers they manage. Each retailer can belong to one salesman at a
            time.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-5 pr-1 py-1">
          {errorMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {salesmen.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-600">
              No active salesmen found. Invite and activate a salesman first
              before assigning routes.
            </div>
          ) : (
            <>
              {/* Step 1: Select Salesman */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-500" />
                  1. Select Salesman *
                </label>
                <select
                  value={selectedSalesmanId}
                  onChange={(e) => handleSalesmanChange(e.target.value)}
                  className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  {salesmen.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.code}) — {s.assignedBeat} (
                      {s.assignedRetailerCount} retailers)
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 2: Select Multiple Beats */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    2. Select Beats ({selectedBeatIds.length} selected)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddRoute((prev) => !prev);
                        setCreateRouteError(null);
                      }}
                      className="text-[11px] font-medium text-slate-700 hover:text-slate-900 inline-flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      Add Route
                    </button>
                    {mergedBeatOptions.length > 0 && (
                      <>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedBeatIds(mergedBeatOptions.map((b) => b.id))
                          }
                          className="text-[11px] font-medium text-slate-600 hover:text-slate-900"
                        >
                          Select All
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setSelectedBeatIds([])}
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                        >
                          Clear
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {showAddRoute && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <Input
                        value={newRouteName}
                        onChange={(e) => setNewRouteName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleCreateRoute();
                          }
                        }}
                        placeholder="New route name (e.g., New Road & Ason)"
                        disabled={isCreatingRoute}
                        className="h-8 text-xs bg-white border-slate-200 flex-1"
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={isCreatingRoute || !newRouteName.trim()}
                        onClick={handleCreateRoute}
                        className="h-8 px-3 text-xs bg-slate-900 hover:bg-slate-800 text-white shrink-0"
                      >
                        {isCreatingRoute ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          "Save"
                        )}
                      </Button>
                    </div>
                    {createRouteError && (
                      <p className="text-[11px] text-red-600">
                        {createRouteError}
                      </p>
                    )}
                  </div>
                )}

                {mergedBeatOptions.length === 0 ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                    No active beats found in your distributor organization. Click &ldquo;+ Add Route&rdquo; above to create one.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {mergedBeatOptions.map((beat) => {
                      const isChecked = selectedBeatSet.has(beat.id);
                      const count = retailerCountByBeat.get(beat.id) ?? 0;
                      return (
                        <label
                          key={beat.id}
                          className={`flex items-start gap-2.5 rounded-lg border p-2.5 cursor-pointer transition-colors ${
                            isChecked
                              ? "border-slate-900 bg-slate-50/90"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleBeat(beat.id)}
                            className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {beat.name}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center justify-between gap-1 mt-0.5">
                              <span className="font-mono">{beat.code}</span>
                              <span>{count} retailers</span>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Step 3 & 4: Retailers Grouped by Selected Beats */}
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5 text-slate-500" />
                    3. Select Retailers in Selected Beats (
                    {selectedRetailerIds.length} selected)
                  </label>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      value={retailerSearch}
                      onChange={(e) => setRetailerSearch(e.target.value)}
                      placeholder="Filter retailers by name or code..."
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                </div>

                {selectedBeatIds.length === 0 &&
                groupedRetailersByBeat.otherAssignedOrUnlinked.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
                    Select at least one beat above to view and assign retailers
                    in that route.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {groupedRetailersByBeat.groups.map(({ beat, retailers }) => (
                      <div
                        key={beat.id}
                        className="rounded-xl border border-slate-200 overflow-hidden"
                      >
                        <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {beat.name}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                              {beat.code}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              ({retailers.length} retailers)
                            </span>
                          </div>
                          {retailers.length > 0 && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => selectAllInBeat(retailers)}
                                className="text-[11px] font-medium text-slate-700 hover:text-slate-900"
                              >
                                Select All
                              </button>
                              <span className="text-slate-300">|</span>
                              <button
                                type="button"
                                onClick={() => clearBeatRetailers(retailers)}
                                className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                              >
                                Clear
                              </button>
                            </div>
                          )}
                        </div>

                        {retailers.length === 0 ? (
                          <div className="px-3 py-3 text-xs text-slate-500">
                            No active retailers found in this beat.
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                            {retailers.map((retailer) => {
                              const isChecked = selectedRetailerSet.has(
                                retailer.id
                              );
                              const assignedToOther =
                                retailer.assignedSalesmanId !== null &&
                                retailer.assignedSalesmanId !==
                                  selectedSalesmanId;
                              const assignedToCurrent =
                                retailer.assignedSalesmanId ===
                                selectedSalesmanId;

                              return (
                                <label
                                  key={retailer.id}
                                  className={`flex items-center justify-between gap-3 px-3 py-2.5 cursor-pointer hover:bg-slate-50/80 ${
                                    isChecked ? "bg-blue-50/30" : ""
                                  }`}
                                >
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() =>
                                        toggleRetailer(retailer.id)
                                      }
                                      className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                                    />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs font-semibold text-slate-900">
                                          {retailer.name}
                                        </span>
                                        <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                          {retailer.code}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-slate-500 mt-0.5">
                                        {retailer.beatName || retailer.area}
                                        {retailer.proprietorName
                                          ? ` • ${retailer.proprietorName}`
                                          : ""}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="shrink-0">
                                    {assignedToCurrent ? (
                                      <Badge variant="success">
                                        Currently Assigned
                                      </Badge>
                                    ) : assignedToOther ? (
                                      <Badge variant="warning">
                                        {isChecked
                                          ? `Reassign from ${retailer.assignedSalesmanName}`
                                          : `Assigned: ${retailer.assignedSalesmanName}`}
                                      </Badge>
                                    ) : (
                                      <Badge variant="secondary">
                                        Unassigned
                                      </Badge>
                                    )}
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}

                    {groupedRetailersByBeat.otherAssignedOrUnlinked.length >
                      0 && (
                      <div className="rounded-xl border border-amber-200/80 overflow-hidden">
                        <div className="bg-amber-50/70 px-3 py-2 border-b border-amber-200/80">
                          <div className="text-xs font-semibold text-amber-900">
                            Other Assigned Retailers (Outside Currently Selected
                            Beats)
                          </div>
                          <div className="text-[11px] text-amber-800/90 mt-0.5">
                            Removing a beat does not unassign its retailers.
                            Uncheck any retailer below if you want to unassign
                            it.
                          </div>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {groupedRetailersByBeat.otherAssignedOrUnlinked.map(
                            (retailer) => {
                              const isChecked = selectedRetailerSet.has(
                                retailer.id
                              );
                              return (
                                <label
                                  key={retailer.id}
                                  className="flex items-center justify-between gap-3 px-3 py-2.5 cursor-pointer hover:bg-slate-50"
                                >
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() =>
                                        toggleRetailer(retailer.id)
                                      }
                                      className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                                    />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-slate-900">
                                          {retailer.name}
                                        </span>
                                        <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                          {retailer.code}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-slate-500 mt-0.5">
                                        {retailer.beatName || retailer.area}
                                      </div>
                                    </div>
                                  </div>
                                  <Badge variant="success">
                                    Currently Assigned
                                  </Badge>
                                </label>
                              );
                            }
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Step 5: Review Summary */}
              {selectedSalesman && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2 text-xs">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Assignment Summary for {selectedSalesman.fullName}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                    <div>
                      <span className="font-medium text-slate-800">
                        Selected Beats ({reviewSummary.selectedBeatNames.length}
                        ):{" "}
                      </span>
                      {reviewSummary.selectedBeatNames.length > 0
                        ? reviewSummary.selectedBeatNames.join(", ")
                        : "None"}
                    </div>
                    <div>
                      <span className="font-medium text-slate-800">
                        Selected Retailers:{" "}
                      </span>
                      {selectedRetailerIds.length} outlet(s)
                    </div>
                  </div>
                  {(reviewSummary.reassignments.length > 0 ||
                    reviewSummary.unassignments.length > 0) && (
                    <div className="pt-1 border-t border-slate-200/80 space-y-1 text-[11px]">
                      {reviewSummary.reassignments.length > 0 && (
                        <p className="text-amber-800">
                          • {reviewSummary.reassignments.length} retailer(s)
                          will be reassigned from another salesman to{" "}
                          {selectedSalesman.fullName}.
                        </p>
                      )}
                      {reviewSummary.unassignments.length > 0 && (
                        <p className="text-slate-600">
                          • {reviewSummary.unassignments.length} previously
                          assigned retailer(s) will be unassigned.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter className="pt-3 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSaving}
            onClick={() => onOpenChange(false)}
            className="text-xs border-slate-200 text-slate-700 h-9"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSaving || salesmen.length === 0}
            onClick={handleSave}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-9"
          >
            {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Confirm &amp; Save Assignments
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
