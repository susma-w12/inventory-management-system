"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  width?: "md" | "lg" | "xl" | "2xl" | "4xl";
}

export function Sheet({
  isOpen,
  onClose,
  title,
  description,
  action,
  children,
  width = "xl",
}: SheetProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const widthStyles = {
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "4xl": "max-w-4xl",
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden print:static print:inset-auto print:overflow-visible">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity animate-in fade-in print:hidden"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 flex pl-10 max-w-full print:static print:inset-auto print:pl-0 print:block">
        <div
          className={cn(
            "w-screen bg-white border-l border-gray-200 shadow-2xl flex flex-col z-10 transform transition-transform duration-300 ease-in-out animate-in slide-in-from-right print:w-full print:max-w-none print:border-none print:shadow-none print:transform-none",
            widthStyles[width]
          )}
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-200 bg-white flex items-start justify-between gap-4 print:hidden">
            <div className="min-w-0 flex-1">
              <div className="text-base font-bold text-slate-900">{title}</div>
              {description && (
                <p className="text-xs text-slate-500 mt-1">{description}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {action}
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 print:overflow-visible print:p-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
