"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

export type DateFormat = "YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY";

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Format an ISO date (YYYY-MM-DD) for display in the chosen date format. */
export function formatDateValue(
  iso: string,
  dateFormat: DateFormat = "YYYY-MM-DD",
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return "";
  const [, year, month, day] = match;
  if (dateFormat === "DD/MM/YYYY") return `${day}/${month}/${year}`;
  if (dateFormat === "MM/DD/YYYY") return `${month}/${day}/${year}`;
  return `${year}-${month}-${day}`;
}

/** Read a typed date in several common formats and return YYYY-MM-DD. */
export function parseDateValue(
  text: string,
  dateFormat: DateFormat = "YYYY-MM-DD",
): string | null {
  const value = text.trim();
  if (!value) return null;

  let year = "";
  let month = "";
  let day = "";

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (iso) {
    [, year, month, day] = iso;
  } else {
    const numeric = /^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{4})$/.exec(value);
    if (numeric) {
      const [, first, second, y] = numeric;
      year = y;
      const firstNum = Number(first);
      const secondNum = Number(second);
      if (dateFormat === "MM/DD/YYYY" && firstNum <= 12) {
        month = first;
        day = second;
      } else if (firstNum > 12 && secondNum <= 12) {
        month = second;
        day = first;
      } else if (dateFormat === "DD/MM/YYYY") {
        day = first;
        month = second;
      } else if (secondNum > 12) {
        month = first;
        day = second;
      } else {
        day = first;
        month = second;
      }
    } else {
      const named = /^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/.exec(value);
      if (!named) return null;
      const [, d, monthName, y] = named;
      const monthIndex = MONTHS.indexOf(monthName.slice(0, 3).toLowerCase());
      if (monthIndex < 0) return null;
      year = y;
      month = pad(monthIndex + 1);
      day = d;
    }
  }

  const monthNum = Number(month);
  const dayNum = Number(day);
  if (!year || monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) {
    return null;
  }

  const candidate = new Date(
    Date.UTC(Number(year), monthNum - 1, dayNum),
  );
  if (
    candidate.getUTCFullYear() !== Number(year) ||
    candidate.getUTCMonth() !== monthNum - 1 ||
    candidate.getUTCDate() !== dayNum
  ) {
    return null;
  }

  return `${year}-${pad(monthNum)}-${pad(dayNum)}`;
}

interface DateFieldProps {
  value: string;
  onChange: (isoValue: string) => void;
  id?: string;
  name?: string;
  required?: boolean;
  className?: string;
  dateFormat?: DateFormat;
  ariaLabel?: string;
}

/**
 * Date input that always shows the date in the app date format instead of
 * the browser's own mm/dd/yyyy order. Keeps the native calendar picker.
 */
export function DateField({
  value,
  onChange,
  id,
  name,
  required,
  className,
  dateFormat = "YYYY-MM-DD",
  ariaLabel,
}: DateFieldProps) {
  const [text, setText] = useState(() => formatDateValue(value, dateFormat));
  const nativeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setText(formatDateValue(value, dateFormat));
  }, [value, dateFormat]);

  function handleTextChange(next: string) {
    setText(next);
    const parsed = parseDateValue(next, dateFormat);
    if (parsed) onChange(parsed);
  }

  function handleBlur() {
    // Show the stored value again when the typed text is not a valid date.
    setText(formatDateValue(value, dateFormat));
  }

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="numeric"
        id={id}
        name={name}
        required={required}
        aria-label={ariaLabel}
        placeholder={dateFormat.toLowerCase()}
        value={text}
        onChange={(e) => handleTextChange(e.target.value)}
        onBlur={handleBlur}
        className={cn(
          "w-full h-9 px-3 pr-8 text-xs border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900",
          className,
        )}
      />
      <button
        type="button"
        aria-label="Open calendar"
        tabIndex={-1}
        onClick={() => {
          const el = nativeRef.current;
          if (!el) return;
          if (typeof el.showPicker === "function") el.showPicker();
          else el.click();
        }}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
      >
        <CalendarDays className="h-3.5 w-3.5" />
      </button>
      <input
        ref={nativeRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pointer-events-none absolute right-0 bottom-0 h-0 w-0 opacity-0"
      />
    </div>
  );
}
