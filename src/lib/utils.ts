import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Standard Tailwind class merger for Shadcn UI components
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * FMCG Formatting Rule:
 * Whenever a quantity is displayed, format it nicely into Case and Base Units
 * e.g. 132 Pieces with factor 24 => "5 Cases + 12 Pieces"
 * e.g. 24 Pieces with factor 24 => "1 Case"
 * e.g. 15 Pieces with factor 24 => "15 Pieces"
 * e.g. 0 Pieces => "0 Pieces"
 */
export function formatFMCGQuantity(
  quantityInBaseUnits: number,
  factorToBase: number = 24,
  caseUnit: string = "Case",
  baseUnit: string = "Piece"
): string {
  if (quantityInBaseUnits === 0) {
    return `0 ${pluralize(baseUnit, 0)}`;
  }

  const isNegative = quantityInBaseUnits < 0;
  const absQty = Math.abs(quantityInBaseUnits);

  // If no case packaging factor defined or factor is 1, display base units
  if (!factorToBase || factorToBase <= 1) {
    const formatted = `${absQty} ${pluralize(baseUnit, absQty)}`;
    return isNegative ? `-${formatted}` : formatted;
  }

  const cases = Math.floor(absQty / factorToBase);
  const remainder = Math.round((absQty % factorToBase) * 1000) / 1000;

  const caseStr = `${cases} ${pluralize(caseUnit, cases)}`;
  const remainderStr = `${remainder} ${pluralize(baseUnit, remainder)}`;

  let result = "";
  if (cases > 0 && remainder > 0) {
    result = `${caseStr} + ${remainderStr}`;
  } else if (cases > 0) {
    result = caseStr;
  } else {
    result = remainderStr;
  }

  return isNegative ? `-${result}` : result;
}

/**
 * Helper to pluralize units in FMCG context
 */
export function pluralize(unit: string, count: number): string {
  if (count === 1) return unit;
  // Handle already plural or standard -s / -es
  const lower = unit.toLowerCase();
  if (lower.endsWith("s") || lower.endsWith("ch") || lower.endsWith("sh")) {
    return `${unit}es`;
  }
  return `${unit}s`;
}

/**
 * Format currency in Nepalese Rupees (NPR) or configured tenant currency/number format.
 */
export function formatNPR(
  amount: number,
  options?: {
    currency?: string;
    numberFormat?: "en-NP" | "en-US";
    maximumFractionDigits?: number;
  }
): string {
  const currency = options?.currency || "NPR";
  const locale = options?.numberFormat || "en-NP";
  const formatted = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: options?.maximumFractionDigits ?? 0,
  }).format(amount);

  return currency === "NPR" ? formatted.replace("NPR", "Rs.") : formatted;
}

/**
 * Format quantity using tenant decimal precision.
 */
export function formatTenantQuantity(
  quantity: number,
  options?: {
    precision?: number;
    numberFormat?: "en-NP" | "en-US";
  }
): string {
  const precision = Math.min(3, Math.max(0, options?.precision ?? 3));
  const locale = options?.numberFormat || "en-NP";
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: precision,
  }).format(quantity);
}

/**
 * Date-only helpers.
 * Business dates (invoice date, order date, dispatch date) are stored without
 * a time of day. Build them from the Nepal calendar day, so an entry made
 * early in the morning is not saved as the previous day (UTC shift).
 */
export function nepalTodayDate(): Date {
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Parse a YYYY-MM-DD string into a UTC-midnight date. Returns null if invalid. */
export function parseIsoDateOnly(value: string): Date | null {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const date = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10) === trimmed ? date : null;
}

/**
 * Format ISO date string into readable Nepal business date
 */
export function formatNepalDate(
  dateStr: string | Date,
  options?: {
    timezone?: string;
    dateFormat?: "YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY" | "DD MMM YYYY";
  }
): string {
  const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  const tz = options?.timezone || "Asia/Kathmandu";
  const fmt = options?.dateFormat;

  if (fmt === "YYYY-MM-DD") {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  }
  if (fmt === "DD/MM/YYYY") {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  }
  if (fmt === "MM/DD/YYYY") {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  }

  return d.toLocaleDateString("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
