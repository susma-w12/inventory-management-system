"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
import {
  Check,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  Power,
  Search,
  Store,
  Users,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  createBeatAction,
  listBeatsAction,
  updateBeatAction,
} from "@/app/distributor/beats/actions";
import type { DistributorManagedBeat } from "@/lib/distributor/beats";

interface ManageRoutesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRoutesUpdated?: (beats: DistributorManagedBeat[]) => void;
}

export function ManageRoutesModal({
  isOpen,
  onClose,
  onRoutesUpdated,
}: ManageRoutesModalProps) {
  const [beats, setBeats] = useState<DistributorManagedBeat[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [newRouteName, setNewRouteName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleClose = () => {
    setNewRouteName("");
    setSearchQuery("");
    setEditingId(null);
    setEditingName("");
    setError("");
    setNotice("");
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setIsLoading(true);
          setError("");
        }
        return listBeatsAction();
      })
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setBeats(res.data);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load routes."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const sortBeats = (items: DistributorManagedBeat[]) =>
    [...items].sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === "ACTIVE" ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });

  const filteredBeats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return beats;
    return beats.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        (b.area?.toLowerCase().includes(q) ?? false)
    );
  }, [beats, searchQuery]);

  const activeCount = useMemo(
    () => beats.filter((b) => b.status === "ACTIVE").length,
    [beats]
  );

  const handleAddRoute = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRouteName.trim();
    if (!trimmed) {
      setError("Please enter a route name.");
      return;
    }

    setError("");
    setNotice("");
    startTransition(async () => {
      const res = await createBeatAction({ name: trimmed });
      if (!res.ok) {
        setError(res.error);
        return;
      }

      const nextBeats = sortBeats([...beats, res.data]);
      setBeats(nextBeats);
      setNewRouteName("");
      setNotice(`Added route "${res.data.name}".`);
      onRoutesUpdated?.(nextBeats);
    });
  };

  const handleStartEdit = (beat: DistributorManagedBeat) => {
    setEditingId(beat.id);
    setEditingName(beat.name);
    setError("");
    setNotice("");
  };

  const handleSaveEdit = (beatId: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setError("Route name cannot be empty.");
      return;
    }

    setError("");
    setNotice("");
    startTransition(async () => {
      const res = await updateBeatAction({ beatId, name: trimmed });
      if (!res.ok) {
        setError(res.error);
        return;
      }

      const nextBeats = sortBeats(
        beats.map((b) => (b.id === beatId ? res.data : b))
      );
      setBeats(nextBeats);
      setEditingId(null);
      setEditingName("");
      setNotice(`Renamed route to "${res.data.name}".`);
      onRoutesUpdated?.(nextBeats);
    });
  };

  const handleToggleStatus = (beat: DistributorManagedBeat) => {
    const nextStatus = beat.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setError("");
    setNotice("");
    startTransition(async () => {
      const res = await updateBeatAction({
        beatId: beat.id,
        status: nextStatus,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }

      const nextBeats = sortBeats(
        beats.map((b) => (b.id === beat.id ? res.data : b))
      );
      setBeats(nextBeats);
      setNotice(
        `${nextStatus === "ACTIVE" ? "Activated" : "Deactivated"} route "${res.data.name}".`
      );
      onRoutesUpdated?.(nextBeats);
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-[560px] bg-white border border-slate-200 shadow-xl p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-slate-900">
                Manage Routes / Beats
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                Add, rename, or archive routes shared across Salesmen and Retailers ({activeCount} active).
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {notice}
            </div>
          )}

          <form onSubmit={handleAddRoute} className="flex items-center gap-2">
            <Input
              value={newRouteName}
              onChange={(e) => setNewRouteName(e.target.value)}
              placeholder="Enter new route name (e.g., New Road & Ason)"
              disabled={isPending}
              className="h-9 text-xs bg-white border-slate-200 flex-1"
            />
            <Button
              type="submit"
              size="sm"
              disabled={isPending || !newRouteName.trim()}
              className="h-9 px-3.5 text-xs bg-slate-900 hover:bg-slate-800 text-white shrink-0"
            >
              {isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Add Route
            </Button>
          </form>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter routes..."
              className="h-8 pl-8 text-xs bg-slate-50/70 border-slate-200"
            />
          </div>

          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
            {isLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading routes...
              </div>
            ) : filteredBeats.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                {beats.length === 0
                  ? "No routes configured yet. Add your first route above."
                  : "No routes match your search."}
              </div>
            ) : (
              filteredBeats.map((beat) => {
                const isEditing = editingId === beat.id;
                const isInactive = beat.status === "INACTIVE";

                return (
                  <div
                    key={beat.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors ${
                      isInactive ? "bg-slate-50/70" : "bg-white hover:bg-slate-50/50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <Input
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleSaveEdit(beat.id);
                              } else if (e.key === "Escape") {
                                setEditingId(null);
                              }
                            }}
                            disabled={isPending}
                            autoFocus
                            className="h-7 text-xs bg-white border-slate-300"
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => handleSaveEdit(beat.id)}
                            className="h-7 w-7 p-0 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            title="Save name"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => setEditingId(null)}
                            className="h-7 w-7 p-0 border-slate-200 text-slate-500 hover:bg-slate-100"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`text-xs font-medium truncate ${
                                isInactive ? "text-slate-500 line-through" : "text-slate-900"
                              }`}
                            >
                              {beat.name}
                            </span>
                            <Badge
                              variant="outline"
                              className={
                                isInactive
                                  ? "text-[10px] px-1.5 py-0 border-slate-200 text-slate-500 bg-slate-100"
                                  : "text-[10px] px-1.5 py-0 border-emerald-200 text-emerald-700 bg-emerald-50"
                              }
                            >
                              {isInactive ? "Inactive" : "Active"}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 mt-0.5 text-[11px] text-slate-500">
                            <span className="font-mono text-[10px] text-slate-400">
                              {beat.code}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Store className="w-3 h-3 text-slate-400" />
                              {beat.retailerCount} retailers
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3 h-3 text-slate-400" />
                              {beat.salesmanCount} salesmen
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() => handleStartEdit(beat)}
                          className="h-7 w-7 p-0 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          title="Rename route"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() => handleToggleStatus(beat)}
                          className={`h-7 px-2 text-[11px] font-medium ${
                            isInactive
                              ? "text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50"
                              : "text-slate-500 hover:text-amber-700 hover:bg-amber-50"
                          }`}
                          title={isInactive ? "Reactivate route" : "Deactivate route"}
                        >
                          <Power className="w-3 h-3 mr-1" />
                          {isInactive ? "Activate" : "Deactivate"}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
