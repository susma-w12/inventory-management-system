import { cache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import type { NextRequest } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { getApplicationsBucket } from "@/lib/security/application-storage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  inventorySettingsSchema,
  ordersSettingsSchema,
  profileSettingsSchema,
  regionalSettingsSchema,
  SUPPORTED_UNITS,
  transfersSettingsSchema,
  type SettingsSectionKey,
} from "@/lib/validations/settings";

export const DEFAULT_ALLOWED_UNITS = [...SUPPORTED_UNITS];

export interface CompanyOperationalSettings {
  currency: string;
  timezone: string;
  dateCalendar: "AD" | "BS";
  dateFormat: string;
  numberFormat: "en-NP" | "en-US";
  fiscalYearStartMonth: number;
  defaultBaseUnit: string;
  allowedUnits: string[];
  quantityDecimalPrecision: number;
  lowStockThresholdCases: number;
  expiryWarningDays: number;
  expiryCriticalDays: number;
  allowNegativeStock: boolean;
  transferAgingDays: number;
  transferNumberPrefix: string;
  autoApprovePrimaryOrders: boolean;
  purchaseOrderPrefix: string;
}

export interface CompanySettingsPayload {
  organization: {
    id: string;
    code: string;
    name: string;
    legalName: string;
    panVat: string;
    registrationNumber: string;
    address: string;
    city: string;
    territory: string;
    country: string;
    phone: string;
    email: string;
    website: string;
    logoStoragePath: string | null;
    logoUrl: string | null;
    authorizedContactName: string;
    authorizedContactPhone: string;
    authorizedContactEmail: string;
  };
  settings: CompanyOperationalSettings & {
    id: string;
    organizationId: string;
    panVat: string;
    updatedAt: string;
  };
}

function normalizeAllowedUnits(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    const valid = raw.filter(
      (item): item is string =>
        typeof item === "string" &&
        SUPPORTED_UNITS.includes(item as (typeof SUPPORTED_UNITS)[number])
    );
    if (valid.length > 0) return valid;
  }
  return [...DEFAULT_ALLOWED_UNITS];
}

export async function createSignedLogoUrl(
  storagePath: string | null | undefined
): Promise<string | null> {
  if (!storagePath) return null;
  try {
    const supabase = createSupabaseAdminClient();
    const bucket = getApplicationsBucket();
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, 60 * 60);
    if (error || !data?.signedUrl) {
      return null;
    }
    return data.signedUrl;
  } catch {
    return null;
  }
}

// Settings reads are cached for a short time and shared between the layout,
// the page and the server actions of one request (React cache) and between
// requests (Next.js data cache). Every settings update calls revalidateTag.
export const COMPANY_SETTINGS_CACHE_TAG = "company-settings";

async function loadCompanyOperationalSettings(
  organizationId: string
): Promise<CompanyOperationalSettings> {
  const row = await prisma.organizationSettings.findUnique({
    where: { organizationId },
  });

  if (!row) {
    return {
      currency: "NPR",
      timezone: "Asia/Kathmandu",
      dateCalendar: "AD",
      dateFormat: "YYYY-MM-DD",
      numberFormat: "en-NP",
      fiscalYearStartMonth: 4,
      defaultBaseUnit: "piece",
      allowedUnits: [...DEFAULT_ALLOWED_UNITS],
      quantityDecimalPrecision: 3,
      lowStockThresholdCases: 10,
      expiryWarningDays: 90,
      expiryCriticalDays: 30,
      allowNegativeStock: false,
      transferAgingDays: 3,
      transferNumberPrefix: "TRF",
      autoApprovePrimaryOrders: false,
      purchaseOrderPrefix: "PO",
    };
  }

  return {
    currency: row.currency,
    timezone: row.timezone,
    dateCalendar: row.dateCalendar === "BS" ? "BS" : "AD",
    dateFormat: row.dateFormat,
    numberFormat: row.numberFormat === "en-US" ? "en-US" : "en-NP",
    fiscalYearStartMonth: row.fiscalYearStartMonth,
    defaultBaseUnit: row.defaultBaseUnit,
    allowedUnits: normalizeAllowedUnits(row.allowedUnitsJson),
    quantityDecimalPrecision: row.quantityDecimalPrecision,
    lowStockThresholdCases: row.lowStockThresholdCases,
    expiryWarningDays: row.expiryWarningDays,
    expiryCriticalDays: row.expiryCriticalDays,
    allowNegativeStock: row.allowNegativeStock,
    transferAgingDays: row.transferAgingDays,
    transferNumberPrefix: row.transferNumberPrefix,
    autoApprovePrimaryOrders: row.autoApprovePrimaryOrders,
    purchaseOrderPrefix: row.purchaseOrderPrefix,
  };
}

const readCompanyOperationalSettings = unstable_cache(
  loadCompanyOperationalSettings,
  ["company-operational-settings"],
  { revalidate: 300, tags: [COMPANY_SETTINGS_CACHE_TAG] }
);

export const getCompanyOperationalSettings = cache(
  (organizationId: string): Promise<CompanyOperationalSettings> =>
    readCompanyOperationalSettings(organizationId)
);

export async function getCompanySettingsForOrg(
  organizationId: string
): Promise<CompanySettingsPayload> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: { settings: true },
  });

  if (!organization) {
    throw new Error("Company organization not found.");
  }

  const settings =
    organization.settings ??
    (await prisma.organizationSettings.create({
      data: {
        organizationId,
        panVat: organization.panVat,
        allowedUnitsJson: DEFAULT_ALLOWED_UNITS,
      },
    }));

  const logoUrl = await createSignedLogoUrl(organization.logoStoragePath);

  return {
    organization: {
      id: organization.id,
      code: organization.code,
      name: organization.name,
      legalName: organization.legalName ?? "",
      panVat: organization.panVat ?? settings.panVat ?? "",
      registrationNumber: organization.registrationNumber ?? "",
      address: organization.address ?? "",
      city: organization.city ?? "",
      territory: organization.territory ?? "",
      country: organization.country ?? "Nepal",
      phone: organization.phone ?? "",
      email: organization.email ?? "",
      website: organization.website ?? "",
      logoStoragePath: organization.logoStoragePath ?? null,
      logoUrl,
      authorizedContactName: organization.authorizedContactName ?? "",
      authorizedContactPhone: organization.authorizedContactPhone ?? "",
      authorizedContactEmail: organization.authorizedContactEmail ?? "",
    },
    settings: {
      id: settings.id,
      organizationId: settings.organizationId,
      currency: settings.currency,
      timezone: settings.timezone,
      dateCalendar: settings.dateCalendar === "BS" ? "BS" : "AD",
      dateFormat: settings.dateFormat,
      numberFormat: settings.numberFormat === "en-US" ? "en-US" : "en-NP",
      panVat: settings.panVat ?? organization.panVat ?? "",
      fiscalYearStartMonth: settings.fiscalYearStartMonth,
      defaultBaseUnit: settings.defaultBaseUnit,
      allowedUnits: normalizeAllowedUnits(settings.allowedUnitsJson),
      quantityDecimalPrecision: settings.quantityDecimalPrecision,
      lowStockThresholdCases: settings.lowStockThresholdCases,
      expiryWarningDays: settings.expiryWarningDays,
      expiryCriticalDays: settings.expiryCriticalDays,
      allowNegativeStock: settings.allowNegativeStock,
      transferAgingDays: settings.transferAgingDays,
      transferNumberPrefix: settings.transferNumberPrefix,
      autoApprovePrimaryOrders: settings.autoApprovePrimaryOrders,
      purchaseOrderPrefix: settings.purchaseOrderPrefix,
      updatedAt: settings.updatedAt.toISOString(),
    },
  };
}

function buildFieldDiff(
  before: Record<string, unknown>,
  after: Record<string, unknown>
): { oldValues: Record<string, unknown>; newValues: Record<string, unknown> } {
  const oldValues: Record<string, unknown> = {};
  const newValues: Record<string, unknown> = {};

  for (const key of Object.keys(after)) {
    const prevVal = before[key] ?? null;
    const nextVal = after[key] ?? null;
    if (JSON.stringify(prevVal) !== JSON.stringify(nextVal)) {
      oldValues[key] = prevVal;
      newValues[key] = nextVal;
    }
  }

  return { oldValues, newValues };
}

function nullableText(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

export async function updateCompanySettingsSection(params: {
  actorUserId: string;
  organizationId: string;
  section: SettingsSectionKey;
  payload: unknown;
  req?: NextRequest;
}): Promise<{
  data: CompanySettingsPayload;
  changedFields: string[];
}> {
  const { actorUserId, organizationId, section, payload, req } = params;

  const diffResult = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.findUnique({
      where: { id: organizationId },
      include: { settings: true },
    });

    if (!org) {
      throw new Error("Company organization not found.");
    }

    const currentSettings =
      org.settings ??
      (await tx.organizationSettings.create({
        data: {
          organizationId,
          panVat: org.panVat,
          allowedUnitsJson: DEFAULT_ALLOWED_UNITS,
        },
      }));

    if (section === "profile") {
      const parsed = profileSettingsSchema.parse(payload);
      const before = {
        name: org.name,
        legalName: org.legalName,
        panVat: org.panVat,
        registrationNumber: org.registrationNumber,
        address: org.address,
        city: org.city,
        territory: org.territory,
        country: org.country,
        phone: org.phone,
        email: org.email,
        website: org.website,
        authorizedContactName: org.authorizedContactName,
        authorizedContactPhone: org.authorizedContactPhone,
        authorizedContactEmail: org.authorizedContactEmail,
      };
      const after = {
        name: parsed.name.trim(),
        legalName: nullableText(parsed.legalName),
        panVat: nullableText(parsed.panVat),
        registrationNumber: nullableText(parsed.registrationNumber),
        address: nullableText(parsed.address),
        city: nullableText(parsed.city),
        territory: nullableText(parsed.territory),
        country: nullableText(parsed.country) ?? "Nepal",
        phone: nullableText(parsed.phone),
        email: nullableText(parsed.email),
        website: nullableText(parsed.website),
        authorizedContactName: nullableText(parsed.authorizedContactName),
        authorizedContactPhone: nullableText(parsed.authorizedContactPhone),
        authorizedContactEmail: nullableText(parsed.authorizedContactEmail),
      };

      const diff = buildFieldDiff(before, after);
      if (Object.keys(diff.newValues).length > 0) {
        await tx.organization.update({
          where: { id: organizationId },
          data: after,
        });
        if (diff.newValues.panVat !== undefined) {
          await tx.organizationSettings.update({
            where: { organizationId },
            data: { panVat: after.panVat },
          });
        }
      }
      return diff;
    }

    if (section === "regional") {
      const parsed = regionalSettingsSchema.parse(payload);
      const before = {
        currency: currentSettings.currency,
        timezone: currentSettings.timezone,
        dateCalendar: currentSettings.dateCalendar,
        dateFormat: currentSettings.dateFormat,
        numberFormat: currentSettings.numberFormat,
        fiscalYearStartMonth: currentSettings.fiscalYearStartMonth,
      };
      const after = {
        currency: parsed.currency,
        timezone: parsed.timezone,
        dateCalendar: parsed.dateCalendar,
        dateFormat: parsed.dateFormat,
        numberFormat: parsed.numberFormat,
        fiscalYearStartMonth: parsed.fiscalYearStartMonth,
      };
      const diff = buildFieldDiff(before, after);
      if (Object.keys(diff.newValues).length > 0) {
        await tx.organizationSettings.update({
          where: { organizationId },
          data: after,
        });
      }
      return diff;
    }

    if (section === "inventory") {
      const parsed = inventorySettingsSchema.parse(payload);
      const before = {
        defaultBaseUnit: currentSettings.defaultBaseUnit,
        allowedUnits: normalizeAllowedUnits(currentSettings.allowedUnitsJson),
        quantityDecimalPrecision: currentSettings.quantityDecimalPrecision,
        lowStockThresholdCases: currentSettings.lowStockThresholdCases,
        expiryWarningDays: currentSettings.expiryWarningDays,
        expiryCriticalDays: currentSettings.expiryCriticalDays,
        allowNegativeStock: currentSettings.allowNegativeStock,
      };
      const after = {
        defaultBaseUnit: parsed.defaultBaseUnit,
        allowedUnits: parsed.allowedUnits,
        quantityDecimalPrecision: parsed.quantityDecimalPrecision,
        lowStockThresholdCases: parsed.lowStockThresholdCases,
        expiryWarningDays: parsed.expiryWarningDays,
        expiryCriticalDays: parsed.expiryCriticalDays,
        allowNegativeStock: parsed.allowNegativeStock,
      };
      const diff = buildFieldDiff(before, after);
      if (Object.keys(diff.newValues).length > 0) {
        await tx.organizationSettings.update({
          where: { organizationId },
          data: {
            defaultBaseUnit: parsed.defaultBaseUnit,
            allowedUnitsJson: parsed.allowedUnits,
            quantityDecimalPrecision: parsed.quantityDecimalPrecision,
            lowStockThresholdCases: parsed.lowStockThresholdCases,
            expiryWarningDays: parsed.expiryWarningDays,
            expiryCriticalDays: parsed.expiryCriticalDays,
            allowNegativeStock: parsed.allowNegativeStock,
          },
        });
      }
      return diff;
    }

    if (section === "transfers") {
      const parsed = transfersSettingsSchema.parse(payload);
      const before = {
        transferAgingDays: currentSettings.transferAgingDays,
        transferNumberPrefix: currentSettings.transferNumberPrefix,
      };
      const after = {
        transferAgingDays: parsed.transferAgingDays,
        transferNumberPrefix: parsed.transferNumberPrefix,
      };
      const diff = buildFieldDiff(before, after);
      if (Object.keys(diff.newValues).length > 0) {
        await tx.organizationSettings.update({
          where: { organizationId },
          data: after,
        });
      }
      return diff;
    }

    const parsed = ordersSettingsSchema.parse(payload);
    const before = {
      autoApprovePrimaryOrders: currentSettings.autoApprovePrimaryOrders,
      purchaseOrderPrefix: currentSettings.purchaseOrderPrefix,
    };
    const after = {
      autoApprovePrimaryOrders: parsed.autoApprovePrimaryOrders,
      purchaseOrderPrefix: parsed.purchaseOrderPrefix,
    };
    const diff = buildFieldDiff(before, after);
    if (Object.keys(diff.newValues).length > 0) {
      await tx.organizationSettings.update({
        where: { organizationId },
        data: after,
      });
    }
    return diff;
  });

  const changedFields = Object.keys(diffResult.newValues);

  if (changedFields.length > 0) {
    await recordPlatformAuditLog({
      actorUserId,
      organizationId,
      action: "COMPANY_SETTINGS_UPDATED",
      entityType: "ORGANIZATION_SETTINGS",
      entityId: organizationId,
      metadata: {
        section,
        changedFields,
        oldValues: diffResult.oldValues as Prisma.InputJsonValue,
        newValues: diffResult.newValues as Prisma.InputJsonValue,
        updatedAt: new Date().toISOString(),
      },
      req,
    });
  }

  if (changedFields.length > 0) {
    revalidateTag(COMPANY_SETTINGS_CACHE_TAG, "max");
  }

  const data = await getCompanySettingsForOrg(organizationId);
  return { data, changedFields };
}
