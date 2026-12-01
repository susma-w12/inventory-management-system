"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Check, ChevronsUpDown, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RouteOption {
  value: string;
  count: number;
}

interface RouteComboboxProps {
  routes: RouteOption[];
  selectedRoute: string;
  onSelectRoute: (route: string) => void;
  totalCount: number;
  placeholder?: string;
  selectedPrefix?: string;
  allLabel?: string;
  searchPlaceholder?: string;
  emptyText?: string;
}

export function RouteCombobox({
  routes,
  selectedRoute,
  onSelectRoute,
  totalCount,
  placeholder = "Filter by Route",
  selectedPrefix = "Route:",
  allLabel = "All Routes",
  searchPlaceholder = "Type beat / route name...",
  emptyText = "No matching route found.",
}: RouteComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 30);
      return () => clearTimeout(timer);
    } else {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const filteredRoutes = useMemo(() => {
    if (!query.trim()) return routes;
    const q = query.toLowerCase();
    return routes.filter((r) => r.value.toLowerCase().includes(q));
  }, [routes, query]);

  const isFiltered = selectedRoute !== "all";

  return (
    <div ref={containerRef} className="relative w-full sm:w-72">
      {/* Trigger Button */}
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-label={placeholder}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-9 w-full items-center justify-between rounded-lg border bg-white px-3 py-1.5 text-xs shadow-2xs transition-colors focus:outline-none focus:ring-1 focus:ring-slate-900",
          open ? "border-slate-400" : "border-slate-200 hover:border-slate-300"
        )}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {isFiltered ? (
            <span className="truncate text-slate-900 font-medium">
              <span className="text-slate-400 font-normal mr-1">{selectedPrefix}</span>
              {selectedRoute}
            </span>
          ) : (
            <span className="text-slate-600 font-medium">{placeholder}</span>
          )}
        </span>

        <span className="flex items-center gap-1 shrink-0 ml-2">
          {isFiltered && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear route filter"
              onClick={(e) => {
                e.stopPropagation();
                onSelectRoute("all");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  onSelectRoute("all");
                }
              }}
              className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400" />
        </span>
      </button>

      {/* Dropdown Popover */}
      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-40 w-full rounded-lg border border-slate-200 bg-white shadow-lg overflow-hidden animate-in fade-in duration-100">
          {/* Search Input */}
          <div className="p-2 border-b border-slate-100 bg-slate-50/60">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-8 pl-8 pr-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-64 overflow-y-auto py-1 divide-y divide-slate-50">
            {/* All option (always visible unless query doesn't match allLabel) */}
            {(!query.trim() || allLabel.toLowerCase().includes(query.toLowerCase())) && (
              <button
                type="button"
                onClick={() => {
                  onSelectRoute("all");
                  setOpen(false);
                }}
                className={cn(
                  "w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 transition-colors",
                  selectedRoute === "all" && "bg-slate-50 font-semibold text-slate-900"
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Check
                    className={cn(
                      "w-3.5 h-3.5 shrink-0",
                      selectedRoute === "all" ? "text-slate-900 opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="truncate">{allLabel}</span>
                </span>
                <span className="text-[11px] text-slate-400 font-mono shrink-0">
                  {totalCount}
                </span>
              </button>
            )}

            {filteredRoutes.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                {emptyText}
              </div>
            ) : (
              filteredRoutes.map((route) => {
                const isSelected = selectedRoute === route.value;
                return (
                  <button
                    key={route.value}
                    type="button"
                    onClick={() => {
                      onSelectRoute(route.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 transition-colors",
                      isSelected && "bg-slate-50 font-semibold text-slate-900"
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Check
                        className={cn(
                          "w-3.5 h-3.5 shrink-0",
                          isSelected ? "text-slate-900 opacity-100" : "opacity-0"
                        )}
                      />
                      <span className="truncate text-slate-800">{route.value}</span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono shrink-0">
                      {route.count}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
