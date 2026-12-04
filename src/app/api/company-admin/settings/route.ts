import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { prisma } from "@/lib/prisma";

const ORG_SELECT = {
  id: true,
  code: true,
  name: true,
  legalName: true,
  panVat: true,
  email: true,
  phone: true,
  address: true,
  city: true,
  territory: true,
  status: true,
} as const;

const SETTINGS_SELECT = {
  id: true,
  organizationId: true,
  currency: true,
  timezone: true,
  panVat: true,
  fiscalYearStartMonth: true,
  lowStockThresholdCases: true,
  expiryWarningDays: true,
  expiryCriticalDays: true,
  allowNegativeStock: true,
  autoApprovePrimaryOrders: true,
  updatedAt: true,
} as const;

function parseOptionalNullableString(
  value: unknown,
  field: string,
  maxLength: number
): { ok: true; value: string | null | undefined } | { ok: false; error: string } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null) return { ok: true, value: null };
  if (typeof value !== "string") {
    return { ok: false, error: `${field} must be a string.` };
  }
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > maxLength) {
    return { ok: false, error: `${field} must be at most ${maxLength} characters.` };
  }
  return { ok: true, value: trimmed };
}

function parseOptionalInt(
  value: unknown,
  field: string,
  min: number,
  max: number
): { ok: true; value: number | undefined } | { ok: false; error: string } {
  if (value === undefined) return { ok: true, value: undefined };
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    return { ok: false, error: `${field} must be an integer between ${min} and ${max}.` };
  }
  return { ok: true, value };
}

function parseOptionalBoolean(
  value: unknown,
  field: string
): { ok: true; value: boolean | undefined } | { ok: false; error: string } {
  if (value === undefined) return { ok: true, value: undefined };
  if (typeof value !== "boolean") {
    return { ok: false, error: `${field} must be a boolean.` };
  }
  return { ok: true, value };
}

export async function GET() {
  const auth = await requireApiAuth(["COMPANY_ADMIN"]);
  if (!auth.ok) return auth.response;

  const organizationId = auth.user.organizationId;
  if (!organizationId) {
    return NextResponse.json(
      { error: "No organization associated with this account." },
      { status: 403 }
    );
  }

  try {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: {
        ...ORG_SELECT,
        settings: {
          select: SETTINGS_SELECT,
        },
      },
    });

    if (!organization) {
      return NextResponse.json({ error: "Organization not found." }, { status: 404 });
    }

    const settings =
      organization.settings ??
      (await prisma.organizationSettings.create({
        data: {
          organizationId,
          panVat: organization.panVat,
        },
        select: SETTINGS_SELECT,
      }));

    const { settings: _ignored, ...orgData } = organization;

    return NextResponse.json({
      organization: orgData,
      settings,
    });
  } catch (err) {
    console.error("[CompanyAdminSettings][GET] Error:", err);
    return NextResponse.json(
      { error: "Failed to load organization settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiAuth(["COMPANY_ADMIN"]);
  if (!auth.ok) return auth.response;

  const organizationId = auth.user.organizationId;
  if (!organizationId) {
    return NextResponse.json(
      { error: "No organization associated with this account." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;

  // Validate Organization fields
  let nameValue: string | undefined;
  if (payload.name !== undefined) {
    if (typeof payload.name !== "string" || payload.name.trim().length < 2 || payload.name.trim().length > 150) {
      return NextResponse.json(
        { error: "Company name must be between 2 and 150 characters." },
        { status: 400 }
      );
    }
    nameValue = payload.name.trim();
  }

  const legalNameRes = parseOptionalNullableString(payload.legalName, "Legal name", 150);
  if (!legalNameRes.ok) return NextResponse.json({ error: legalNameRes.error }, { status: 400 });

  const panVatRes = parseOptionalNullableString(payload.panVat, "PAN / VAT", 50);
  if (!panVatRes.ok) return NextResponse.json({ error: panVatRes.error }, { status: 400 });

  const emailRes = parseOptionalNullableString(payload.email, "Contact email", 150);
  if (!emailRes.ok) return NextResponse.json({ error: emailRes.error }, { status: 400 });
  if (emailRes.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRes.value)) {
    return NextResponse.json({ error: "Contact email is invalid." }, { status: 400 });
  }

  const phoneRes = parseOptionalNullableString(payload.phone, "Phone", 30);
  if (!phoneRes.ok) return NextResponse.json({ error: phoneRes.error }, { status: 400 });

  const addressRes = parseOptionalNullableString(payload.address, "Address", 250);
  if (!addressRes.ok) return NextResponse.json({ error: addressRes.error }, { status: 400 });

  const cityRes = parseOptionalNullableString(payload.city, "City", 100);
  if (!cityRes.ok) return NextResponse.json({ error: cityRes.error }, { status: 400 });

  const territoryRes = parseOptionalNullableString(payload.territory, "Territory", 100);
  if (!territoryRes.ok) return NextResponse.json({ error: territoryRes.error }, { status: 400 });

  // Validate OrganizationSettings fields
  let currencyValue: string | undefined;
  if (payload.currency !== undefined) {
    if (typeof payload.currency !== "string" || !/^[A-Za-z]{3,5}$/.test(payload.currency.trim())) {
      return NextResponse.json(
        { error: "Currency must be a 3 to 5 letter code (e.g. NPR)." },
        { status: 400 }
      );
    }
    currencyValue = payload.currency.trim().toUpperCase();
  }

  let timezoneValue: string | undefined;
  if (payload.timezone !== undefined) {
    if (typeof payload.timezone !== "string" || payload.timezone.trim().length < 2 || payload.timezone.trim().length > 100) {
      return NextResponse.json(
        { error: "Timezone must be between 2 and 100 characters." },
        { status: 400 }
      );
    }
    timezoneValue = payload.timezone.trim();
  }

  const fiscalMonthRes = parseOptionalInt(payload.fiscalYearStartMonth, "Fiscal year start month", 1, 12);
  if (!fiscalMonthRes.ok) return NextResponse.json({ error: fiscalMonthRes.error }, { status: 400 });

  const lowStockRes = parseOptionalInt(payload.lowStockThresholdCases, "Low stock threshold (cases)", 0, 100000);
  if (!lowStockRes.ok) return NextResponse.json({ error: lowStockRes.error }, { status: 400 });

  const expiryWarnRes = parseOptionalInt(payload.expiryWarningDays, "Expiry warning days", 1, 3650);
  if (!expiryWarnRes.ok) return NextResponse.json({ error: expiryWarnRes.error }, { status: 400 });

  const expiryCritRes = parseOptionalInt(payload.expiryCriticalDays, "Expiry critical days", 1, 3650);
  if (!expiryCritRes.ok) return NextResponse.json({ error: expiryCritRes.error }, { status: 400 });

  const allowNegativeRes = parseOptionalBoolean(payload.allowNegativeStock, "Allow negative stock");
  if (!allowNegativeRes.ok) return NextResponse.json({ error: allowNegativeRes.error }, { status: 400 });

  const autoApproveRes = parseOptionalBoolean(payload.autoApprovePrimaryOrders, "Auto-approve primary orders");
  if (!autoApproveRes.ok) return NextResponse.json({ error: autoApproveRes.error }, { status: 400 });

  try {
    const existing = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: {
        id: true,
        panVat: true,
        settings: {
          select: {
            expiryWarningDays: true,
            expiryCriticalDays: true,
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Organization not found." }, { status: 404 });
    }

    const effectiveWarningDays = expiryWarnRes.value ?? existing.settings?.expiryWarningDays ?? 90;
    const effectiveCriticalDays = expiryCritRes.value ?? existing.settings?.expiryCriticalDays ?? 30;
    if (effectiveCriticalDays > effectiveWarningDays) {
      return NextResponse.json(
        { error: "Expiry critical days cannot exceed expiry warning days." },
        { status: 400 }
      );
    }

    const orgUpdateData = {
      ...(nameValue !== undefined ? { name: nameValue } : {}),
      ...(legalNameRes.value !== undefined ? { legalName: legalNameRes.value } : {}),
      ...(panVatRes.value !== undefined ? { panVat: panVatRes.value } : {}),
      ...(emailRes.value !== undefined ? { email: emailRes.value } : {}),
      ...(phoneRes.value !== undefined ? { phone: phoneRes.value } : {}),
      ...(addressRes.value !== undefined ? { address: addressRes.value } : {}),
      ...(cityRes.value !== undefined ? { city: cityRes.value } : {}),
      ...(territoryRes.value !== undefined ? { territory: territoryRes.value } : {}),
    };

    const settingsUpdateData = {
      ...(currencyValue !== undefined ? { currency: currencyValue } : {}),
      ...(timezoneValue !== undefined ? { timezone: timezoneValue } : {}),
      ...(panVatRes.value !== undefined ? { panVat: panVatRes.value } : {}),
      ...(fiscalMonthRes.value !== undefined ? { fiscalYearStartMonth: fiscalMonthRes.value } : {}),
      ...(lowStockRes.value !== undefined ? { lowStockThresholdCases: lowStockRes.value } : {}),
      ...(expiryWarnRes.value !== undefined ? { expiryWarningDays: expiryWarnRes.value } : {}),
      ...(expiryCritRes.value !== undefined ? { expiryCriticalDays: expiryCritRes.value } : {}),
      ...(allowNegativeRes.value !== undefined ? { allowNegativeStock: allowNegativeRes.value } : {}),
      ...(autoApproveRes.value !== undefined ? { autoApprovePrimaryOrders: autoApproveRes.value } : {}),
    };

    const result = await prisma.$transaction(async (tx) => {
      const organization =
        Object.keys(orgUpdateData).length > 0
          ? await tx.organization.update({
              where: { id: organizationId },
              data: orgUpdateData,
              select: ORG_SELECT,
            })
          : await tx.organization.findUniqueOrThrow({
              where: { id: organizationId },
              select: ORG_SELECT,
            });

      const settings = await tx.organizationSettings.upsert({
        where: { organizationId },
        create: {
          organizationId,
          panVat: organization.panVat,
          ...settingsUpdateData,
        },
        update: settingsUpdateData,
        select: SETTINGS_SELECT,
      });

      return { organization, settings };
    });

    const updatedFields = [
      ...Object.keys(orgUpdateData),
      ...Object.keys(settingsUpdateData),
    ];

    await recordPlatformAuditLog({
      actorUserId: auth.user.id,
      organizationId,
      action: "COMPANY_SETTINGS_UPDATED",
      entityType: "OrganizationSettings",
      entityId: result.settings.id,
      metadata: {
        updatedFields,
      },
      req: request,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[CompanyAdminSettings][PATCH] Error:", err);
    return NextResponse.json(
      { error: "Failed to update organization settings." },
      { status: 500 }
    );
  }
}
