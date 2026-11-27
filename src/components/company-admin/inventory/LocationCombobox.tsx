"use client";

import React, { useState, useRef, useEffect } from "react";
import { Building2, ChevronDown, Check, X } from "lucide-react";

export interface LocationItem {
  id: string;
  name: string;
  code: string;
  city?: string;
  type?: string;
}

interface LocationComboboxProps {
  locations: LocationItem[];
  selectedLocation: string; // "all" or location name
  onSelectLocation: (locationName: string) => void;
  className?: string;
}

export function LocationCombobox({
  locations,
  selectedLocation,
  onSelectLocation,
  className = "",
}: LocationComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync input value with selected location prop
  useEffect(() => {
    if (selectedLocation === "all" || !selectedLocation) {
      setInputValue("");
    } else {
      setInputValue(selectedLocation);
    }
  }, [selectedLocation]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        // If input doesn't match selected, restore selected
        if (selectedLocation === "all") {
          setInputValue("");
        } else {
          setInputValue(selectedLocation);
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [selectedLocation]);

  const filteredLocations = locations.filter((loc) => {
    if (!inputValue.trim()) return true;
    const q = inputValue.toLowerCase();
    return (
      loc.name.toLowerCase().includes(q) ||
      loc.code.toLowerCase().includes(q) ||
      (loc.city ? loc.city.toLowerCase().includes(q) : false)
    );
  });

  const handleSelect = (locName: string) => {
    onSelectLocation(locName);
    setInputValue(locName === "all" ? "" : locName);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectLocation("all");
    setInputValue("");
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative w-full sm:w-60 ${className}`}>
      {/* Type-ahead Search Input */}
      <div className="relative flex items-center">
        <Building2 className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
        <input
          type="text"
          value={inputValue}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setInputValue(val);
            setIsOpen(true);
            // If completely cleared, reset filter to "all"
            if (!val.trim()) {
              onSelectLocation("all");
            }
          }}
          placeholder="Filter by location..."
          className="w-full pl-8 pr-14 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
        />

        {/* Clear and Dropdown Toggle icons */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {selectedLocation !== "all" && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
              title="Clear location filter"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="p-0.5 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>

      {/* Floating Suggestions Popover */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 z-40 w-full min-w-[240px] bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 text-xs animate-in fade-in zoom-in-95 duration-100 max-h-60 overflow-y-auto">
          {/* Option: All Locations */}
          <button
            type="button"
            onClick={() => handleSelect("all")}
            className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 transition-colors ${
              selectedLocation === "all" ? "bg-slate-50/80 font-semibold text-slate-900" : "text-slate-700"
            }`}
          >
            <span>All Locations</span>
            {selectedLocation === "all" && <Check className="w-3.5 h-3.5 text-slate-600" />}
          </button>

          <div className="border-t border-slate-100 my-1" />

          {filteredLocations.length === 0 ? (
            <div className="px-3 py-3 text-center text-slate-400 text-xs">
              No matching warehouses
            </div>
          ) : (
            filteredLocations.map((loc) => {
              const isSelected = selectedLocation === loc.name;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleSelect(loc.name)}
                  className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 transition-colors ${
                    isSelected ? "bg-slate-50/80 text-slate-900" : "text-slate-700"
                  }`}
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="font-semibold text-slate-900 truncate">
                      {loc.name}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {loc.code}{loc.city ? ` • ${loc.city}` : ""}
                    </div>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-slate-600 shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
