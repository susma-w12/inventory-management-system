"use client";

import { cn } from "@/lib/utils";

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  badge?: string;
}

export function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
  disabled = false,
  badge,
}: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <label
            htmlFor={id}
            className="text-xs font-semibold text-slate-800 cursor-pointer"
          >
            {label}
          </label>
          {badge ? (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 border border-amber-200">
              {badge}
            </span>
          ) : null}
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">{description}</p>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#162B4C] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "bg-[#162B4C]" : "bg-slate-300"
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out",
            checked ? "translate-x-5" : "translate-x-0"
          )}
        />
      </button>
    </div>
  );
}
