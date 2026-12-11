import { z } from "zod";

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters.`)
    .optional()
    .or(z.literal(""));

const optionalEmail = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    "Please enter a valid email address."
  )
  .optional()
  .or(z.literal(""));

const optionalUrl = z
  .string()
  .trim()
  .refine((val) => {
    if (val === "") return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Please enter a valid URL starting with http:// or https://.")
  .optional()
  .or(z.literal(""));

const optionalPanVat = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^\d{9}$/.test(val),
    "Nepal PAN/VAT number must be exactly 9 digits."
  )
  .optional()
  .or(z.literal(""));

export const SUPPORTED_UNITS = [
  "piece",
  "case",
  "carton",
  "kg",
  "litre",
] as const;

export const SUPPORTED_CURRENCIES = ["NPR", "INR", "USD"] as const;
export const SUPPORTED_TIMEZONES = [
  "Asia/Kathmandu",
  "Asia/Kolkata",
  "UTC",
] as const;
export const SUPPORTED_DATE_CALENDARS = ["AD", "BS"] as const;
export const SUPPORTED_DATE_FORMATS = [
  "YYYY-MM-DD",
  "DD/MM/YYYY",
  "MM/DD/YYYY",
  "DD MMM YYYY",
] as const;
export const SUPPORTED_NUMBER_FORMATS = ["en-NP", "en-US"] as const;

export const profileSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(120, "Display name must be at most 120 characters."),
  legalName: optionalTrimmedString(160),
  panVat: optionalPanVat,
  registrationNumber: optionalTrimmedString(80),
  address: optionalTrimmedString(200),
  city: optionalTrimmedString(100),
  territory: optionalTrimmedString(100),
  country: optionalTrimmedString(80),
  phone: optionalTrimmedString(40),
  email: optionalEmail,
  website: optionalUrl,
  authorizedContactName: optionalTrimmedString(120),
  authorizedContactPhone: optionalTrimmedString(40),
  authorizedContactEmail: optionalEmail,
});

export const regionalSettingsSchema = z.object({
  currency: z.enum(SUPPORTED_CURRENCIES),
  timezone: z
    .string()
    .trim()
    .min(2, "Timezone is required.")
    .max(80, "Timezone must be at most 80 characters."),
  dateCalendar: z.enum(SUPPORTED_DATE_CALENDARS),
  dateFormat: z.enum(SUPPORTED_DATE_FORMATS),
  numberFormat: z.enum(SUPPORTED_NUMBER_FORMATS),
  fiscalYearStartMonth: z
    .number({ message: "Must be a whole month." })
    .int("Must be a whole month.")
    .min(1, "Month must be between 1 and 12.")
    .max(12, "Month must be between 1 and 12."),
});

export const inventorySettingsSchema = z
  .object({
    defaultBaseUnit: z.enum(SUPPORTED_UNITS),
    allowedUnits: z
      .array(z.enum(SUPPORTED_UNITS))
      .min(1, "Select at least one allowed unit."),
    quantityDecimalPrecision: z
      .number({ message: "Must be a whole number." })
      .int("Must be a whole number.")
      .min(0, "Minimum precision is 0.")
      .max(3, "Maximum precision is 3 decimal places."),
    lowStockThresholdCases: z
      .number({ message: "Must be a whole number of cases." })
      .int("Must be a whole number of cases.")
      .min(1, "Must be at least 1 case.")
      .max(100000, "Must be at most 100,000 cases."),
    expiryWarningDays: z
      .number({ message: "Must be a whole number of days." })
      .int("Must be a whole number of days.")
      .min(7, "Must be at least 7 days.")
      .max(730, "Must be at most 730 days."),
    expiryCriticalDays: z
      .number({ message: "Must be a whole number of days." })
      .int("Must be a whole number of days.")
      .min(1, "Must be at least 1 day.")
      .max(365, "Must be at most 365 days."),
    allowNegativeStock: z.boolean(),
  })
  .refine((data) => data.expiryCriticalDays < data.expiryWarningDays, {
    message:
      "Critical expiry alert days must be strictly less than warning days.",
    path: ["expiryCriticalDays"],
  })
  .refine((data) => data.allowedUnits.includes(data.defaultBaseUnit), {
    message: "Default base unit must be included in allowed units.",
    path: ["defaultBaseUnit"],
  });

export const transfersSettingsSchema = z.object({
  transferAgingDays: z
    .number({ message: "Must be a whole number of days." })
    .int("Must be a whole number of days.")
    .min(1, "Must be at least 1 day.")
    .max(90, "Must be at most 90 days."),
  transferNumberPrefix: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Prefix must be 2–10 characters.")
    .max(10, "Prefix must be 2–10 characters.")
    .regex(
      /^[A-Z0-9-]+$/,
      "Prefix may only contain uppercase letters, numbers, and hyphens."
    ),
});

export const ordersSettingsSchema = z.object({
  autoApprovePrimaryOrders: z.boolean(),
  purchaseOrderPrefix: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Prefix must be 2–10 characters.")
    .max(10, "Prefix must be 2–10 characters.")
    .regex(
      /^[A-Z0-9-]+$/,
      "Prefix may only contain uppercase letters, numbers, and hyphens."
    ),
});

export type ProfileSettingsInput = z.infer<typeof profileSettingsSchema>;
export type RegionalSettingsInput = z.infer<typeof regionalSettingsSchema>;
export type InventorySettingsInput = z.infer<typeof inventorySettingsSchema>;
export type TransfersSettingsInput = z.infer<typeof transfersSettingsSchema>;
export type OrdersSettingsInput = z.infer<typeof ordersSettingsSchema>;

export const SETTINGS_SECTIONS = [
  "profile",
  "regional",
  "inventory",
  "transfers",
  "orders",
] as const;

export type SettingsSectionKey = (typeof SETTINGS_SECTIONS)[number];
