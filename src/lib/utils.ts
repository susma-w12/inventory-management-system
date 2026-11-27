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
 * Format currency in Nepalese Rupees (NPR)
 */
export function formatNPR(amount: number): string {
  return new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 0,
  }).format(amount).replace("NPR", "Rs.");
}

/**
 * Format ISO date string into readable Nepal business date
 */
export function formatNepalDate(dateStr: string | Date): string {
  const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
