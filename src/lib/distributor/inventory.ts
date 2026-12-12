import type { Prisma } from "@/generated/prisma/client";
import type {
  AddOpeningStockPayload,
  InventoryActionResult,
  OpeningStockSkuOption,
  WritableWarehouseOption,
} from "@/lib/company-admin/inventory";
import {
  creditInventoryBalance,
  ensureDistributorCatalogMapping,
} from "@/lib/inventory/distributor-receipts";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { prisma } from "@/lib/prisma";
import type { DistributorEcosystemContext } from "@/lib/distributor/context";
import type { DistributorGodownStockItem } from "@/types";

export interface DistributorInventoryWarehouseOption {
  id: string;
  code: string;
  name: string;
  city: string | null;
  badge: string;
}

export interface DistributorStockMovementEntry {
  id: string;
  variantId: string;
  warehouseId: string | null;
  warehouseName: string;
  movementType: string;
  quantityBase: number;
  batchCode: string | null;
  referenceNo: string | null;
  notes: string | null;
  movementDate: string;
  createdByName: string;
}

export interface DistributorInventoryPageData {
  distributorOrg: DistributorEcosystemContext["distributorOrg"];
  sponsoringCompany: DistributorEcosystemContext["sponsoringCompany"];
  warehouses: DistributorInventoryWarehouseOption[];
  writableWarehouses: WritableWarehouseOption[];
  skus: OpeningStockSkuOption[];
  stockItems: DistributorGodownStockItem[];
  movementsByVariant: Record<string, DistributorStockMovementEntry[]>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEFAULT_SHELF_LIFE_MS = 365 * 24 * 60 * 60 * 1000;
const DEFAULT_REORDER_LEVEL_CASES = 10;

function parseOptionalDate(value?: string | null): Date | null {
  if (!value || !value.trim()) return null;
  const parsed = new Date(value.trim());
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

async function resolveDistributorBatchId(
  tx: Prisma.TransactionClient,
  params: {
    organizationId: string;
    variantId: string;
    batchCode: string;
    mfgDate: Date;
    expiryDate: Date;
  }
): Promise<string> {
  const existing = await tx.batch.findUnique({
    where: {
      organizationId_variantId_batchCode: {
        organizationId: params.organizationId,
        variantId: params.variantId,
        batchCode: params.batchCode,
      },
    },
    select: { id: true },
  });

  if (existing) return existing.id;

  const created = await tx.batch.create({
    data: {
      organizationId: params.organizationId,
      variantId: params.variantId,
      batchCode: params.batchCode,
      mfgDate: params.mfgDate,
      expiryDate: params.expiryDate,
    },
    select: { id: true },
  });

  return created.id;
}

export async function getDistributorInventoryPageData(
  ctx: DistributorEcosystemContext
): Promise<DistributorInventoryPageData> {
  const [warehouses, balances, movements, catalogVariants] = await Promise.all([
    prisma.warehouse.findMany({
      where: {
        organizationId: ctx.organizationId,
        type: "DISTRIBUTOR_GODOWN",
        status: "ACTIVE",
        isSystem: false,
      },
      select: {
        id: true,
        code: true,
        name: true,
        city: true,
      },
      orderBy: [{ name: "asc" }],
    }),
    prisma.inventoryBalance.findMany({
      where: {
        organizationId: ctx.organizationId,
        warehouse: {
          organizationId: ctx.organizationId,
          type: "DISTRIBUTOR_GODOWN",
          status: "ACTIVE",
          isSystem: false,
        },
      },
      include: {
        warehouse: {
          select: { id: true, code: true, name: true, city: true },
        },
        variant: {
          include: {
            product: {
              include: {
                category: { select: { name: true } },
              },
            },
            units: {
              orderBy: { factorToBase: "desc" },
            },
          },
        },
        batch: {
          select: {
            id: true,
            batchCode: true,
            mfgDate: true,
            expiryDate: true,
          },
        },
      },
      orderBy: [{ updatedAt: "desc" }],
    }),
    prisma.stockMovement.findMany({
      where: {
        organizationId: ctx.organizationId,
      },
      include: {
        toWarehouse: { select: { id: true, name: true } },
        fromWarehouse: { select: { id: true, name: true } },
        batch: { select: { batchCode: true } },
        createdBy: { select: { firstName: true, lastName: true } },
      },
      orderBy: [{ movementDate: "desc" }, { createdAt: "desc" }],
      take: 250,
    }),
    prisma.productVariant.findMany({
      where: {
        organizationId: ctx.sponsoringCompany.id,
        status: "ACTIVE",
        product: {
          organizationId: ctx.sponsoringCompany.id,
          status: "ACTIVE",
        },
      },
      include: {
        product: {
          include: {
            category: { select: { name: true } },
          },
        },
        units: {
          orderBy: { factorToBase: "desc" },
        },
      },
      orderBy: [{ variantName: "asc" }],
    }),
  ]);

  const warehouseOptions: DistributorInventoryWarehouseOption[] = warehouses.map(
    (w, idx) => ({
      id: w.id,
      code: w.code,
      name: w.name,
      city: w.city,
      badge: w.city || (idx === 0 ? "Primary Godown" : "Godown"),
    })
  );

  type GroupedBalance = {
    variantId: string;
    skuCode: string;
    variantName: string;
    brand: string;
    category: string;
    caseUnitName: string;
    caseFactor: number;
    baseUnit: string;
    tracksBatch: boolean;
    tracksExpiry: boolean;
    quantityBase: number;
    reorderLevelCases: number | null;
    ratePerCase: number;
    warehouseId: string;
    warehouseName: string;
    warehouseCode: string;
    batchIds: Set<string>;
    primaryBatchCode: string;
    earliestExpiryMs: number | null;
    earliestExpiryStr: string;
    earliestMfgStr: string;
    latestUpdatedAt: Date;
  };

  const groupedBalances = new Map<string, GroupedBalance>();

  for (const bal of balances) {
    const key = `${bal.warehouseId}:${bal.variantId}`;
    const qty = Number(bal.quantityBase);
    const tracksBatch = Boolean(bal.variant.product.tracksBatch);
    const tracksExpiry = tracksBatch && Boolean(bal.variant.product.tracksExpiry);

    let group = groupedBalances.get(key);
    if (!group) {
      const orderUnit = bal.variant.units[0] || null;
      const caseFactor = orderUnit ? Number(orderUnit.factorToBase) : 1;
      const caseUnitName = orderUnit
        ? orderUnit.unitName
        : bal.variant.baseUnit;
      const ratePerCase = Number(
        (Number(bal.variant.tradePrice ?? 0) * caseFactor).toFixed(2)
      );

      group = {
        variantId: bal.variantId,
        skuCode: bal.variant.skuCode,
        variantName: bal.variant.variantName,
        brand: bal.variant.product.brand,
        category: bal.variant.product.category?.name || "General",
        caseUnitName,
        caseFactor,
        baseUnit: bal.variant.baseUnit,
        tracksBatch,
        tracksExpiry,
        quantityBase: 0,
        reorderLevelCases: bal.reorderLevelCases ?? null,
        ratePerCase,
        warehouseId: bal.warehouseId,
        warehouseName: bal.warehouse.name,
        warehouseCode: bal.warehouse.code,
        batchIds: new Set<string>(),
        primaryBatchCode: "",
        earliestExpiryMs: null,
        earliestExpiryStr: "",
        earliestMfgStr: "",
        latestUpdatedAt: bal.updatedAt,
      };
      groupedBalances.set(key, group);
    }

    group.quantityBase += qty;
    if (group.reorderLevelCases === null && bal.reorderLevelCases !== null) {
      group.reorderLevelCases = bal.reorderLevelCases;
    }
    if (bal.updatedAt > group.latestUpdatedAt) {
      group.latestUpdatedAt = bal.updatedAt;
    }

    if (tracksBatch && bal.batch && qty > 0) {
      group.batchIds.add(bal.batch.id);
      if (!group.primaryBatchCode) {
        group.primaryBatchCode = bal.batch.batchCode;
      }

      if (tracksExpiry && bal.batch.expiryDate) {
        const expMs = bal.batch.expiryDate.getTime();
        if (group.earliestExpiryMs === null || expMs < group.earliestExpiryMs) {
          group.earliestExpiryMs = expMs;
          group.earliestExpiryStr = bal.batch.expiryDate.toISOString().slice(0, 10);
          group.earliestMfgStr = bal.batch.mfgDate
            ? bal.batch.mfgDate.toISOString().slice(0, 10)
            : "";
          group.primaryBatchCode = bal.batch.batchCode;
        }
      } else if (!group.earliestMfgStr && bal.batch.mfgDate) {
        group.earliestMfgStr = bal.batch.mfgDate.toISOString().slice(0, 10);
      }
    }
  }

  const stockItems: DistributorGodownStockItem[] = Array.from(
    groupedBalances.values()
  ).map((group) => {
    const cases = Number((group.quantityBase / group.caseFactor).toFixed(2));
    const reorderLevelCases =
      group.reorderLevelCases ?? DEFAULT_REORDER_LEVEL_CASES;

    const status: DistributorGodownStockItem["status"] =
      group.quantityBase <= 0
        ? "out_of_stock"
        : cases <= reorderLevelCases
        ? "low_stock"
        : "healthy";

    return {
      variantId: group.variantId,
      skuCode: group.skuCode,
      variantName: group.variantName,
      brand: group.brand,
      category: group.category,
      caseUnitName: group.caseUnitName,
      caseFactor: group.caseFactor,
      baseUnit: group.baseUnit,
      cases,
      quantityBase: group.quantityBase,
      batchCode: group.tracksBatch ? group.primaryBatchCode || "UNBATCHED" : "UNBATCHED",
      batchCount: group.tracksBatch ? group.batchIds.size : 0,
      tracksBatch: group.tracksBatch,
      tracksExpiry: group.tracksExpiry,
      mfgDate: group.tracksBatch ? group.earliestMfgStr : "",
      expiryDate: group.tracksExpiry ? group.earliestExpiryStr : "",
      reorderLevelCases,
      status,
      warehouseId: group.warehouseId,
      warehouseName: group.warehouseName,
      warehouseCode: group.warehouseCode,
      ratePerCase: group.ratePerCase,
      lastUpdated: group.latestUpdatedAt.toISOString().slice(0, 10),
    };
  });

  const movementsByVariant: Record<string, DistributorStockMovementEntry[]> = {};
  for (const mv of movements) {
    const entry: DistributorStockMovementEntry = {
      id: mv.id,
      variantId: mv.variantId,
      warehouseId: mv.toWarehouseId || mv.fromWarehouseId,
      warehouseName:
        mv.toWarehouse?.name || mv.fromWarehouse?.name || "System",
      movementType: mv.movementType,
      quantityBase: Number(mv.quantityBase),
      batchCode: mv.batch?.batchCode || null,
      referenceNo: mv.referenceNo,
      notes: mv.notes,
      movementDate: mv.movementDate.toISOString().slice(0, 10),
      createdByName: `${mv.createdBy.firstName} ${mv.createdBy.lastName}`.trim(),
    };
    if (!movementsByVariant[mv.variantId]) {
      movementsByVariant[mv.variantId] = [];
    }
    movementsByVariant[mv.variantId].push(entry);
  }

  const writableWarehouses: WritableWarehouseOption[] = warehouses.map((w) => ({
    id: w.id,
    code: w.code,
    name: w.name,
    type: "DISTRIBUTOR_GODOWN",
    city: w.city || "",
  }));

  const skus: OpeningStockSkuOption[] = catalogVariants.map((v) => {
    const defaultUnit = v.units[0];
    return {
      variantId: v.id,
      skuCode: v.skuCode,
      variantName: v.variantName,
      productName: v.product.name,
      brand: v.product.brand,
      category: v.product.category?.name || "Uncategorized",
      baseUnit: v.baseUnit,
      caseFactor: defaultUnit?.factorToBase || 24,
      caseUnitName: defaultUnit?.unitName || "Case",
      tracksBatch: v.product.tracksBatch,
      tracksExpiry: v.product.tracksExpiry,
    };
  });

  return {
    distributorOrg: ctx.distributorOrg,
    sponsoringCompany: ctx.sponsoringCompany,
    warehouses: warehouseOptions,
    writableWarehouses,
    skus,
    stockItems,
    movementsByVariant,
  };
}

interface PreparedOpeningStock {
  warehouse: { id: string; name: string };
  variant: { id: string; skuCode: string };
  qtyBase: number;
  reorderLevelCases: number | null;
  normalizedBatchCode: string | null;
  parsedMfgDate: Date | null;
  parsedExpiryDate: Date | null;
  referenceNo: string | null;
  remarks: string | null;
}

async function prepareDistributorOpeningStock(
  ctx: DistributorEcosystemContext,
  payload: AddOpeningStockPayload
): Promise<InventoryActionResult<PreparedOpeningStock>> {
  if (!UUID_REGEX.test(payload.variantId) || !UUID_REGEX.test(payload.warehouseId)) {
    return { ok: false, error: "Invalid product variant or warehouse selection." };
  }

  const [warehouse, variant] = await Promise.all([
    prisma.warehouse.findFirst({
      where: {
        id: payload.warehouseId,
        organizationId: ctx.organizationId,
      },
      select: {
        id: true,
        name: true,
        type: true,
        status: true,
        isSystem: true,
      },
    }),
    prisma.productVariant.findFirst({
      where: {
        id: payload.variantId,
        organizationId: ctx.sponsoringCompany.id,
      },
      include: {
        product: {
          select: { status: true, tracksBatch: true, tracksExpiry: true },
        },
        units: {
          orderBy: [{ factorToBase: "desc" }],
          take: 1,
        },
      },
    }),
  ]);

  if (!warehouse) {
    return {
      ok: false,
      error: "Selected warehouse does not belong to your distributor account.",
    };
  }
  if (warehouse.isSystem || warehouse.type !== "DISTRIBUTOR_GODOWN") {
    return {
      ok: false,
      error: "Opening stock can only be added to your distributor warehouses.",
    };
  }
  if (warehouse.status !== "ACTIVE") {
    return {
      ok: false,
      error: "Cannot add opening stock to an inactive warehouse.",
    };
  }

  if (!variant || variant.status !== "ACTIVE" || variant.product.status !== "ACTIVE") {
    return {
      ok: false,
      error: "Selected product variant is not active in the company catalog.",
    };
  }

  const caseFactor = variant.units[0]?.factorToBase || 1;
  const qtyBase =
    payload.quantityBase && payload.quantityBase > 0
      ? Number(payload.quantityBase)
      : payload.cases && payload.cases > 0
      ? Number(payload.cases) * caseFactor
      : 0;

  if (!Number.isFinite(qtyBase) || qtyBase <= 0) {
    return { ok: false, error: "Opening stock quantity must be greater than zero." };
  }

  const parsedReorderLevelCases =
    payload.reorderLevelCases !== undefined && payload.reorderLevelCases !== null
      ? Math.round(Number(payload.reorderLevelCases))
      : null;

  if (
    parsedReorderLevelCases !== null &&
    (!Number.isFinite(parsedReorderLevelCases) || parsedReorderLevelCases < 0)
  ) {
    return { ok: false, error: "Reorder level must be zero or greater." };
  }

  const tracksBatch = variant.product.tracksBatch;
  const tracksExpiry = variant.product.tracksExpiry;
  const normalizedBatchCode = tracksBatch
    ? payload.batchCode?.trim().toUpperCase() || null
    : null;

  if (tracksBatch && !normalizedBatchCode) {
    return {
      ok: false,
      error: "This product tracks batches. Enter a batch or lot code.",
    };
  }

  let parsedMfgDate: Date | null = null;
  let parsedExpiryDate: Date | null = null;

  if (normalizedBatchCode) {
    parsedMfgDate = parseOptionalDate(payload.mfgDate) || new Date();
    parsedExpiryDate = parseOptionalDate(payload.expiryDate);

    if (tracksExpiry && !parsedExpiryDate) {
      return {
        ok: false,
        error: "This product tracks expiry. Enter an expiry date.",
      };
    }

    if (!parsedExpiryDate) {
      parsedExpiryDate = new Date(parsedMfgDate.getTime() + DEFAULT_SHELF_LIFE_MS);
    }

    if (parsedExpiryDate < parsedMfgDate) {
      return {
        ok: false,
        error: "Expiry date cannot be earlier than manufacturing date.",
      };
    }
  }

  return {
    ok: true,
    data: {
      warehouse: { id: warehouse.id, name: warehouse.name },
      variant: { id: variant.id, skuCode: variant.skuCode },
      qtyBase,
      reorderLevelCases: parsedReorderLevelCases,
      normalizedBatchCode,
      parsedMfgDate,
      parsedExpiryDate,
      referenceNo: payload.referenceNo?.trim() || null,
      remarks: payload.remarks?.trim() || null,
    },
  };
}

async function applyDistributorOpeningStockTx(
  tx: Prisma.TransactionClient,
  ctx: DistributorEcosystemContext,
  prepared: PreparedOpeningStock
): Promise<string> {
  const { distVariantId } = await ensureDistributorCatalogMapping(tx, {
    distributorId: ctx.organizationId,
    companyId: ctx.sponsoringCompany.id,
    companyVariantId: prepared.variant.id,
  });

  let batchId: string | null = null;

  if (
    prepared.normalizedBatchCode &&
    prepared.parsedMfgDate &&
    prepared.parsedExpiryDate
  ) {
    batchId = await resolveDistributorBatchId(tx, {
      organizationId: ctx.organizationId,
      variantId: distVariantId,
      batchCode: prepared.normalizedBatchCode,
      mfgDate: prepared.parsedMfgDate,
      expiryDate: prepared.parsedExpiryDate,
    });
  }

  await creditInventoryBalance(tx, {
    organizationId: ctx.organizationId,
    warehouseId: prepared.warehouse.id,
    variantId: distVariantId,
    batchId,
    qtyBase: prepared.qtyBase,
    reorderLevelCases: prepared.reorderLevelCases,
  });

  const createdMovement = await tx.stockMovement.create({
    data: {
      organizationId: ctx.organizationId,
      variantId: distVariantId,
      batchId,
      fromWarehouseId: null,
      toWarehouseId: prepared.warehouse.id,
      movementType: "OPENING_BALANCE",
      quantityBase: prepared.qtyBase,
      movementDate: new Date(),
      referenceNo: prepared.referenceNo,
      reasonCode: "OPENING_BALANCE",
      notes: prepared.remarks,
      createdById: ctx.user.id,
    },
    select: { id: true },
  });

  return createdMovement.id;
}

export async function addDistributorOpeningStock(params: {
  ctx: DistributorEcosystemContext;
  payload: AddOpeningStockPayload;
}): Promise<InventoryActionResult<{ movementId: string }>> {
  const { ctx, payload } = params;
  const preparedResult = await prepareDistributorOpeningStock(ctx, payload);
  if (!preparedResult.ok || !preparedResult.data) {
    return { ok: false, error: preparedResult.error };
  }

  const prepared = preparedResult.data;
  const movementId = await prisma.$transaction(
    (tx) => applyDistributorOpeningStockTx(tx, ctx, prepared),
    { maxWait: 10000, timeout: 20000 }
  );

  await recordPlatformAuditLog({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    entityType: "InventoryBalance",
    entityId: movementId,
    action: "DISTRIBUTOR_OPENING_STOCK_ADDED",
    metadata: {
      warehouseId: prepared.warehouse.id,
      warehouseName: prepared.warehouse.name,
      variantId: prepared.variant.id,
      skuCode: prepared.variant.skuCode,
      quantityBase: prepared.qtyBase,
      batchCode: prepared.normalizedBatchCode,
    },
  });

  return { ok: true, data: { movementId } };
}

export async function importDistributorOpeningStock(params: {
  ctx: DistributorEcosystemContext;
  rows: AddOpeningStockPayload[];
}): Promise<InventoryActionResult<{ importedCount: number }>> {
  const { ctx, rows } = params;
  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, error: "No valid opening stock rows to import." };
  }

  const preparedRows: PreparedOpeningStock[] = [];
  for (let i = 0; i < rows.length; i++) {
    const res = await prepareDistributorOpeningStock(ctx, rows[i]);
    if (!res.ok || !res.data) {
      return {
        ok: false,
        error: `Row ${i + 1}: ${res.error || "Invalid opening stock row."}`,
      };
    }
    preparedRows.push(res.data);
  }

  const movementIds = await prisma.$transaction(
    async (tx) => {
      const ids: string[] = [];
      for (const prepared of preparedRows) {
        ids.push(await applyDistributorOpeningStockTx(tx, ctx, prepared));
      }
      return ids;
    },
    { maxWait: 10000, timeout: 45000 }
  );

  await recordPlatformAuditLog({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    entityType: "InventoryBalance",
    entityId: movementIds[0] || ctx.organizationId,
    action: "DISTRIBUTOR_OPENING_STOCK_IMPORTED",
    metadata: {
      importedCount: preparedRows.length,
    },
  });

  return { ok: true, data: { importedCount: preparedRows.length } };
}
