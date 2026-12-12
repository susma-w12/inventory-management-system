import type { UnitType } from "@/generated/prisma/enums";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { prisma } from "@/lib/prisma";
import type {
  CatalogUnitItem,
  UnitActionResult,
  UnitMutationPayload,
} from "@/lib/company-admin/unit-types";

export type { CatalogUnitItem, UnitActionResult, UnitMutationPayload };

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SYMBOL_REGEX = /^[a-z0-9]{1,10}$/;

const UNIT_TYPES: UnitType[] = ["COUNT", "WEIGHT", "VOLUME", "LENGTH"];

/**
 * Default units copied to every company that has none yet. The symbol is what
 * ProductVariant.baseUnit stores, so these keys stay stable and lowercase.
 */
export const DEFAULT_UNITS: Array<{
  name: string;
  symbol: string;
  type: UnitType;
  description: string;
}> = [
  { name: "Piece", symbol: "piece", type: "COUNT", description: "Single countable item" },
  { name: "Packet", symbol: "packet", type: "COUNT", description: "Sealed packet" },
  { name: "Pouch", symbol: "pouch", type: "COUNT", description: "Soft pouch" },
  { name: "Bottle", symbol: "bottle", type: "COUNT", description: "Bottled item" },
  { name: "Jar", symbol: "jar", type: "COUNT", description: "Glass or plastic jar" },
  { name: "Tin", symbol: "tin", type: "COUNT", description: "Metal tin" },
  { name: "Can", symbol: "can", type: "COUNT", description: "Canned item" },
  { name: "Tube", symbol: "tube", type: "COUNT", description: "Squeeze tube" },
  { name: "Roll", symbol: "roll", type: "COUNT", description: "Rolled item" },
  { name: "Box", symbol: "box", type: "COUNT", description: "Boxed item" },
  { name: "Pack", symbol: "pack", type: "COUNT", description: "Multipack or bundle" },
  { name: "Dozen", symbol: "dozen", type: "COUNT", description: "Set of twelve" },
  { name: "Kilogram", symbol: "kg", type: "WEIGHT", description: "Weight in kilograms" },
  { name: "Gram", symbol: "g", type: "WEIGHT", description: "Weight in grams" },
  { name: "Litre", symbol: "l", type: "VOLUME", description: "Volume in litres" },
  { name: "Millilitre", symbol: "ml", type: "VOLUME", description: "Volume in millilitres" },
];

function serializeUnit(
  row: {
    id: string;
    organizationId: string;
    name: string;
    symbol: string;
    type: UnitType;
    description: string | null;
    isActive: boolean;
    isSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
  },
  variantCount = 0
): CatalogUnitItem {
  return {
    id: row.id,
    organizationId: row.organizationId,
    name: row.name,
    symbol: row.symbol,
    type: row.type,
    description: row.description,
    isActive: row.isActive,
    isSystem: row.isSystem,
    variantCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function countVariantsByUnit(
  organizationId: string
): Promise<Map<string, number>> {
  const groups = await prisma.productVariant.groupBy({
    by: ["baseUnit"],
    where: { organizationId },
    _count: { _all: true },
  });

  return new Map(groups.map((g) => [g.baseUnit, g._count._all]));
}

export async function ensureCompanyUnits(organizationId: string): Promise<void> {
  const existing = await prisma.unitOfMeasurement.count({
    where: { organizationId },
  });
  if (existing > 0) return;

  await prisma.unitOfMeasurement.createMany({
    data: DEFAULT_UNITS.map((unit) => ({
      organizationId,
      name: unit.name,
      symbol: unit.symbol,
      type: unit.type,
      description: unit.description,
      isSystem: true,
    })),
    skipDuplicates: true,
  });
}

export async function getCompanyUnits(
  organizationId: string
): Promise<CatalogUnitItem[]> {
  await ensureCompanyUnits(organizationId);

  const [rows, counts] = await Promise.all([
    prisma.unitOfMeasurement.findMany({
      where: { organizationId },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    countVariantsByUnit(organizationId),
  ]);

  return rows.map((row) => serializeUnit(row, counts.get(row.symbol) ?? 0));
}

function validateUnitInput(payload: UnitMutationPayload):
  | {
      ok: true;
      data: {
        name: string;
        symbol: string;
        type: UnitType;
        description: string | null;
        isActive: boolean;
      };
    }
  | { ok: false; error: string } {
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (name.length < 1 || name.length > 40) {
    return { ok: false, error: "Unit Name must be 1–40 characters." };
  }

  const symbol =
    typeof payload.symbol === "string"
      ? payload.symbol.trim().toLowerCase()
      : "";
  if (!SYMBOL_REGEX.test(symbol)) {
    return {
      ok: false,
      error:
        "Symbol must be 1–10 characters using lowercase letters or numbers (for example kg, ml, piece).",
    };
  }

  if (!UNIT_TYPES.includes(payload.type)) {
    return { ok: false, error: "Invalid unit type." };
  }

  const description =
    typeof payload.description === "string" ? payload.description.trim() : "";
  if (description.length > 200) {
    return { ok: false, error: "Description must be 200 characters or fewer." };
  }

  return {
    ok: true,
    data: {
      name,
      symbol,
      type: payload.type,
      description: description || null,
      isActive: payload.isActive !== false,
    },
  };
}

export async function createCompanyUnit(params: {
  actorUserId: string;
  organizationId: string;
  payload: UnitMutationPayload;
}): Promise<UnitActionResult<CatalogUnitItem>> {
  const validated = validateUnitInput(params.payload);
  if (!validated.ok) return { ok: false, error: validated.error };

  const duplicate = await prisma.unitOfMeasurement.findFirst({
    where: {
      organizationId: params.organizationId,
      OR: [
        { symbol: validated.data.symbol },
        { name: { equals: validated.data.name, mode: "insensitive" } },
      ],
    },
    select: { symbol: true, name: true },
  });

  if (duplicate) {
    return {
      ok: false,
      error: `A unit with this ${
        duplicate.symbol === validated.data.symbol ? "symbol" : "name"
      } already exists.`,
    };
  }

  const created = await prisma.unitOfMeasurement.create({
    data: {
      organizationId: params.organizationId,
      name: validated.data.name,
      symbol: validated.data.symbol,
      type: validated.data.type,
      description: validated.data.description,
      isActive: validated.data.isActive,
    },
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "UNIT_CREATED",
    entityType: "UnitOfMeasurement",
    entityId: created.id,
    metadata: { name: created.name, symbol: created.symbol },
  });

  return { ok: true, data: serializeUnit(created) };
}

export async function updateCompanyUnit(params: {
  actorUserId: string;
  organizationId: string;
  unitId: string;
  payload: UnitMutationPayload;
}): Promise<UnitActionResult<CatalogUnitItem>> {
  if (!UUID_REGEX.test(params.unitId)) {
    return { ok: false, error: "Invalid unit ID." };
  }

  const existing = await prisma.unitOfMeasurement.findFirst({
    where: { id: params.unitId, organizationId: params.organizationId },
  });

  if (!existing) {
    return { ok: false, error: "Unit not found." };
  }

  const validated = validateUnitInput(params.payload);
  if (!validated.ok) return { ok: false, error: validated.error };

  const duplicate = await prisma.unitOfMeasurement.findFirst({
    where: {
      organizationId: params.organizationId,
      id: { not: existing.id },
      OR: [
        { symbol: validated.data.symbol },
        { name: { equals: validated.data.name, mode: "insensitive" } },
      ],
    },
    select: { id: true },
  });

  if (duplicate) {
    return {
      ok: false,
      error: "Another unit already uses this name or symbol.",
    };
  }

  const usedVariants =
    validated.data.symbol !== existing.symbol
      ? await prisma.productVariant.count({
          where: {
            organizationId: params.organizationId,
            baseUnit: existing.symbol,
          },
        })
      : 0;

  const updated = await prisma.$transaction(async (tx) => {
    const unit = await tx.unitOfMeasurement.update({
      where: { id: existing.id },
      data: {
        name: validated.data.name,
        symbol: validated.data.symbol,
        type: validated.data.type,
        description: validated.data.description,
        isActive: validated.data.isActive,
      },
    });

    if (usedVariants > 0) {
      await tx.productVariant.updateMany({
        where: {
          organizationId: params.organizationId,
          baseUnit: existing.symbol,
        },
        data: { baseUnit: validated.data.symbol },
      });
    }

    return unit;
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "UNIT_UPDATED",
    entityType: "UnitOfMeasurement",
    entityId: updated.id,
    metadata: {
      name: updated.name,
      symbol: updated.symbol,
      previousSymbol: existing.symbol,
      variantsRelabeled: usedVariants,
    },
  });

  const counts = await countVariantsByUnit(params.organizationId);
  return { ok: true, data: serializeUnit(updated, counts.get(updated.symbol) ?? 0) };
}

export async function setCompanyUnitStatus(params: {
  actorUserId: string;
  organizationId: string;
  unitId: string;
  isActive: boolean;
}): Promise<UnitActionResult<CatalogUnitItem>> {
  if (!UUID_REGEX.test(params.unitId)) {
    return { ok: false, error: "Invalid unit ID." };
  }

  const existing = await prisma.unitOfMeasurement.findFirst({
    where: { id: params.unitId, organizationId: params.organizationId },
  });

  if (!existing) {
    return { ok: false, error: "Unit not found." };
  }

  if (!params.isActive) {
    const usedBy = await prisma.productVariant.count({
      where: {
        organizationId: params.organizationId,
        baseUnit: existing.symbol,
        status: { not: "ARCHIVED" },
      },
    });
    if (usedBy > 0) {
      return {
        ok: false,
        error: `This unit is used by ${usedBy} variant${
          usedBy === 1 ? "" : "s"
        }. Change those variants before you deactivate it.`,
      };
    }
  }

  const updated = await prisma.unitOfMeasurement.update({
    where: { id: existing.id },
    data: { isActive: params.isActive },
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: params.isActive ? "UNIT_ACTIVATED" : "UNIT_DEACTIVATED",
    entityType: "UnitOfMeasurement",
    entityId: updated.id,
    metadata: { name: updated.name, symbol: updated.symbol },
  });

  const counts = await countVariantsByUnit(params.organizationId);
  return { ok: true, data: serializeUnit(updated, counts.get(updated.symbol) ?? 0) };
}
