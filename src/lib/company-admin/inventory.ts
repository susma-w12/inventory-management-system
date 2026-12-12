import type { Prisma, StockMovementType } from "@/generated/prisma/client";
import type { WarehouseType } from "@/generated/prisma/enums";
import { getCompanyOperationalSettings } from "@/lib/company-admin/settings";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { prisma } from "@/lib/prisma";
import type { InventoryLedgerRow, NodeStockBreakdown } from "@/types";
import type { LocationItem } from "@/components/company-admin/inventory/LocationCombobox";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CompanyAdjustmentType =
  | "ADJUSTMENT_ADD"
  | "ADJUSTMENT_REMOVE"
  | "DAMAGE_WRITE_OFF";

export interface OpeningStockSkuOption {
  variantId: string;
  skuCode: string;
  variantName: string;
  productName: string;
  brand: string;
  category: string;
  baseUnit: string;
  caseFactor: number;
  caseUnitName: string;
  tracksBatch: boolean;
  tracksExpiry: boolean;
}

export interface WritableWarehouseOption {
  id: string;
  code: string;
  name: string;
  type: "CENTRAL_WAREHOUSE" | "DEPOT" | "DISTRIBUTOR_GODOWN";
  city: string;
}

export interface CompanyInventoryPageData {
  ledgerRows: InventoryLedgerRow[];
  locations: LocationItem[];
  skus: OpeningStockSkuOption[];
  writableWarehouses: WritableWarehouseOption[];
}

export interface MovementHistoryItem {
  id: string;
  variantId: string;
  batchId: string | null;
  batchCode: string | null;
  fromWarehouseId: string | null;
  fromWarehouseName: string | null;
  toWarehouseId: string | null;
  toWarehouseName: string | null;
  movementType: StockMovementType;
  quantityBase: number;
  movementDate: string;
  referenceNo: string | null;
  reasonCode: string | null;
  notes: string | null;
  createdById: string;
  createdByName: string;
  createdAt: string;
}

export interface WarehouseStockItem {
  variantId: string;
  skuCode: string;
  variantName: string;
  baseUnit: string;
  caseFactor: number;
  caseUnitName: string;
  quantityBase: number;
  reservedBase: number;
  availableBase: number;
  cases: number;
  remainderUnits: number;
}

export interface WarehouseStockDetailData {
  warehouseId: string;
  items: WarehouseStockItem[];
  totalCasesHeld: number;
}

export interface AddOpeningStockPayload {
  variantId: string;
  warehouseId: string;
  quantityBase?: number;
  cases?: number;
  reorderLevelCases?: number | null;
  batchCode?: string | null;
  mfgDate?: string | null;
  expiryDate?: string | null;
  referenceNo?: string | null;
  remarks?: string | null;
}

export interface AdjustCompanyStockPayload {
  variantId: string;
  warehouseId: string;
  adjustmentType: CompanyAdjustmentType;
  quantityBase: number;
  reasonCode: string;
  notes?: string | null;
  referenceNo?: string | null;
  batchId?: string | null;
  batchCode?: string | null;
  mfgDate?: string | null;
  expiryDate?: string | null;
}

export interface InventoryActionResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

function toNumber(val: Prisma.Decimal | number | null | undefined): number {
  if (val === null || val === undefined) return 0;
  return typeof val === "number" ? val : Number(val);
}

function mapWarehouseTypeToNodeType(
  type: WarehouseType
): NodeStockBreakdown["locationType"] {
  switch (type) {
    case "CENTRAL_WAREHOUSE":
      return "central_warehouse";
    case "DEPOT":
      return "depot";
    case "DISTRIBUTOR_GODOWN":
      return "distributor_warehouse";
    case "IN_TRANSIT":
      return "in_transit";
    default:
      return "depot";
  }
}

function computeNodeStatus(
  quantityBase: number,
  caseFactor: number,
  reorderCases: number,
  isInTransit: boolean
): NodeStockBreakdown["status"] {
  if (isInTransit) return "in_transit";
  if (quantityBase <= 0) return "out_of_stock";
  const cases = Math.floor(quantityBase / Math.max(1, caseFactor));
  if (cases <= reorderCases) return "low_stock";
  return "available";
}

function parseOptionalDate(value?: string | null): Date | null {
  if (!value || !value.trim()) return null;
  const parsed = new Date(value.trim());
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

// Batch.expiryDate is NOT NULL. When a product does not track expiry we keep a
// placeholder date (mfg + 365 days) so the batch row stays valid.
const DEFAULT_SHELF_LIFE_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Returns the batch id for a batch code, creating the batch when it is new.
 * Must run inside a transaction.
 */
async function resolveBatchId(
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

/**
 * Fetches the full inventory ledger for the authenticated Company Admin's organization,
 * including zero-stock variants, warehouse breakdowns, and read-only connected distributor
 * stock when ACTIVE & `allowCompanyViewOwnProductStock` is enabled.
 */
export async function getCompanyInventoryPageData(
  companyOrgId: string
): Promise<CompanyInventoryPageData> {
  const [variants, companyWarehouses, activeConnections] = await Promise.all([
    prisma.productVariant.findMany({
      where: {
        organizationId: companyOrgId,
        status: "ACTIVE",
        product: {
          status: "ACTIVE",
        },
      },
      include: {
        product: {
          include: {
            category: true,
          },
        },
        units: {
          orderBy: [{ factorToBase: "desc" }],
        },
      },
      orderBy: [{ skuCode: "asc" }],
    }),
    prisma.warehouse.findMany({
      where: {
        organizationId: companyOrgId,
        status: "ACTIVE",
      },
      orderBy: [{ isSystem: "asc" }, { type: "asc" }, { name: "asc" }],
    }),
    prisma.companyDistributorConnection.findMany({
      where: {
        companyId: companyOrgId,
        status: "ACTIVE",
        distributor: {
          status: "ACTIVE",
          type: "DISTRIBUTOR",
        },
      },
      include: {
        distributor: {
          select: {
            id: true,
            name: true,
            warehouses: {
              where: {
                status: "ACTIVE",
                type: "DISTRIBUTOR_GODOWN",
                isSystem: false,
              },
              orderBy: { name: "asc" },
            },
          },
        },
      },
    }),
  ]);

  const variantIds = variants.map((v) => v.id);
  const companyWarehouseIds = companyWarehouses.map((w) => w.id);

  const allowedDistributorIds = activeConnections.map((c) => c.distributorId);
  const distributorWarehouseIds = activeConnections.flatMap((c) =>
    c.distributor.warehouses.map((w) => w.id)
  );

  // Fetch company inventory balances
  const companyBalances =
    variantIds.length > 0 && companyWarehouseIds.length > 0
      ? await prisma.inventoryBalance.findMany({
          where: {
            organizationId: companyOrgId,
            variantId: { in: variantIds },
            warehouseId: { in: companyWarehouseIds },
          },
          select: {
            warehouseId: true,
            variantId: true,
            quantityBase: true,
            reservedBase: true,
            reorderLevelCases: true,
          },
        })
      : [];

  // Map distributor variants back to companyVariantId for allowed connections only
  const distributorBalancesByCompanyVariantAndWarehouse = new Map<
    string,
    Map<string, { qty: number; reserved: number; reorderCases: number | null }>
  >();

  if (
    variantIds.length > 0 &&
    allowedDistributorIds.length > 0 &&
    distributorWarehouseIds.length > 0
  ) {
    const [links, derivedVariants] = await Promise.all([
      prisma.distributorProductLink.findMany({
        where: {
          companyId: companyOrgId,
          distributorId: { in: allowedDistributorIds },
          companyVariantId: { in: variantIds },
          isActive: true,
        },
        select: {
          distributorId: true,
          distributorVariantId: true,
          companyVariantId: true,
        },
      }),
      prisma.productVariant.findMany({
        where: {
          organizationId: { in: allowedDistributorIds },
          sourceVariantId: { in: variantIds },
          status: "ACTIVE",
        },
        select: {
          id: true,
          organizationId: true,
          sourceVariantId: true,
        },
      }),
    ]);

    const distVariantToCompanyVariant = new Map<string, string>();
    for (const l of links) {
      distVariantToCompanyVariant.set(
        `${l.distributorId}:${l.distributorVariantId}`,
        l.companyVariantId
      );
    }
    for (const dv of derivedVariants) {
      if (dv.sourceVariantId) {
        distVariantToCompanyVariant.set(
          `${dv.organizationId}:${dv.id}`,
          dv.sourceVariantId
        );
      }
    }

    if (distVariantToCompanyVariant.size > 0) {
      const distBalances = await prisma.inventoryBalance.findMany({
        where: {
          organizationId: { in: allowedDistributorIds },
          warehouseId: { in: distributorWarehouseIds },
        },
        select: {
          organizationId: true,
          warehouseId: true,
          variantId: true,
          quantityBase: true,
          reservedBase: true,
          reorderLevelCases: true,
        },
      });

      for (const b of distBalances) {
        const companyVarId = distVariantToCompanyVariant.get(
          `${b.organizationId}:${b.variantId}`
        );
        if (!companyVarId) continue;

        let byWh = distributorBalancesByCompanyVariantAndWarehouse.get(companyVarId);
        if (!byWh) {
          byWh = new Map();
          distributorBalancesByCompanyVariantAndWarehouse.set(companyVarId, byWh);
        }
        const prev = byWh.get(b.warehouseId) || {
          qty: 0,
          reserved: 0,
          reorderCases: null,
        };
        byWh.set(b.warehouseId, {
          qty: prev.qty + toNumber(b.quantityBase),
          reserved: prev.reserved + toNumber(b.reservedBase),
          reorderCases: prev.reorderCases ?? b.reorderLevelCases,
        });
      }
    }
  }

  // Aggregate company balances by (variantId, warehouseId)
  const companyBalanceMap = new Map<
    string,
    Map<string, { qty: number; reserved: number; reorderCases: number | null }>
  >();
  for (const b of companyBalances) {
    let byWh = companyBalanceMap.get(b.variantId);
    if (!byWh) {
      byWh = new Map();
      companyBalanceMap.set(b.variantId, byWh);
    }
    const prev = byWh.get(b.warehouseId) || {
      qty: 0,
      reserved: 0,
      reorderCases: null,
    };
    byWh.set(b.warehouseId, {
      qty: prev.qty + toNumber(b.quantityBase),
      reserved: prev.reserved + toNumber(b.reservedBase),
      reorderCases: prev.reorderCases ?? b.reorderLevelCases,
    });
  }

  // Build ordered list of nodes for breakdown
  const distributorNodes = activeConnections.flatMap((conn) =>
    conn.distributor.warehouses.map((w) => ({
      warehouse: w,
      distributorId: conn.distributorId,
      operatingEntity: conn.distributor.name,
    }))
  );

  // Only display variants that have at least one inventory balance record
  // (newly created catalog variants without stock should not appear as 0-stock rows).
  const stockedVariants = variants.filter(
    (v) =>
      companyBalanceMap.has(v.id) ||
      distributorBalancesByCompanyVariantAndWarehouse.has(v.id)
  );

  const ledgerRows: InventoryLedgerRow[] = stockedVariants.map((v) => {
    const defaultUnit = v.units[0];
    const caseFactor = defaultUnit?.factorToBase || 24;
    const caseUnitName = defaultUnit?.unitName || "Case";
    const byCompanyWh = companyBalanceMap.get(v.id);
    const byDistWh = distributorBalancesByCompanyVariantAndWarehouse.get(v.id);

    let centralQty = 0;
    let depotQty = 0;
    let inTransitQty = 0;
    let totalReservedQty = 0;
    const distributorQuantities: Record<string, number> = {};
    const nodeStocks: NodeStockBreakdown[] = [];

    for (const wh of companyWarehouses) {
      const agg = byCompanyWh?.get(wh.id);
      const qty = agg?.qty || 0;
      const reserved = agg?.reserved || 0;
      const available = Math.max(0, qty - reserved);
      const reorderCases = agg?.reorderCases ?? 10;

      if (wh.type === "CENTRAL_WAREHOUSE") centralQty += qty;
      else if (wh.type === "DEPOT") depotQty += qty;
      else if (wh.type === "IN_TRANSIT") inTransitQty += qty;
      totalReservedQty += reserved;

      const nodeType = mapWarehouseTypeToNodeType(wh.type);
      nodeStocks.push({
        locationId: wh.id,
        locationName: wh.name,
        locationCode: wh.code,
        locationType: nodeType,
        operatingEntity: "Company-Owned",
        city: wh.city || "",
        quantity: qty,
        reservedQuantity: reserved,
        availableQuantity: available,
        cases: Math.floor(qty / Math.max(1, caseFactor)),
        reorderCases,
        status: computeNodeStatus(
          qty,
          caseFactor,
          reorderCases,
          wh.type === "IN_TRANSIT"
        ),
      });
    }

    for (const dn of distributorNodes) {
      const agg = byDistWh?.get(dn.warehouse.id);
      const qty = agg?.qty || 0;
      const reserved = agg?.reserved || 0;
      const available = Math.max(0, qty - reserved);
      const reorderCases = agg?.reorderCases ?? 10;
      distributorQuantities[dn.distributorId] =
        (distributorQuantities[dn.distributorId] || 0) + qty;
      totalReservedQty += reserved;

      nodeStocks.push({
        locationId: dn.warehouse.id,
        locationName: dn.warehouse.name,
        locationCode: dn.warehouse.code,
        locationType: "distributor_warehouse",
        operatingEntity: dn.operatingEntity,
        city: dn.warehouse.city || "",
        quantity: qty,
        reservedQuantity: reserved,
        availableQuantity: available,
        cases: Math.floor(qty / Math.max(1, caseFactor)),
        reorderCases,
        status: computeNodeStatus(qty, caseFactor, reorderCases, false),
      });
    }

    const totalDistributorQty = Object.values(distributorQuantities).reduce(
      (s, q) => s + q,
      0
    );
    const totalQty = centralQty + depotQty + inTransitQty + totalDistributorQty;
    const availableQty = Math.max(0, totalQty - totalReservedQty);
    const totalCases = Math.floor(totalQty / Math.max(1, caseFactor));
    const reorderPointCases = 20;

    const physicalNodes = nodeStocks.filter(
      (n) => n.locationType !== "in_transit"
    );
    const stockedNodeCount = physicalNodes.filter((n) => n.quantity > 0).length;
    const hasLocalizedStockout =
      physicalNodes.length > 0 && physicalNodes.some((n) => n.quantity <= 0);
    const hasLocalizedLowStock = physicalNodes.some(
      (n) => n.status === "low_stock" || n.status === "out_of_stock"
    );

    const primaryNode =
      physicalNodes.find((n) => n.quantity > 0) || physicalNodes[0];

    return {
      variantId: v.id,
      skuCode: v.skuCode,
      productName: v.product.name,
      variantName: v.variantName,
      brand: v.product.brand,
      category: v.product.category?.name || "Uncategorized",
      baseUnit: v.baseUnit,
      caseFactor,
      caseUnitName,
      centralQty,
      depotQty,
      inTransitQty,
      distributorQuantities,
      totalQty,
      reservedQty: totalReservedQty,
      availableQty,
      unitCost: v.tradePrice !== null ? toNumber(v.tradePrice) : null,
      mrp: v.mrp !== null ? toNumber(v.mrp) : null,
      reorderPointCases,
      primaryLocation: primaryNode?.locationName || "No Warehouse",
      status:
        totalQty <= 0
          ? "out_of_stock"
          : totalCases <= reorderPointCases
          ? "low_stock"
          : "available",
      nodeStocks,
      stockedNodeCount,
      totalNodeCount: physicalNodes.length,
      hasLocalizedStockout,
      hasLocalizedLowStock,
      tracksBatch: v.product.tracksBatch,
      tracksExpiry: v.product.tracksExpiry,
    };
  });

  const locations: LocationItem[] = [
    ...companyWarehouses
      .filter((w) => !w.isSystem)
      .map((w) => ({
        id: w.id,
        name: w.name,
        code: w.code,
        city: w.city || "",
        type: mapWarehouseTypeToNodeType(w.type),
      })),
    ...distributorNodes.map((dn) => ({
      id: dn.warehouse.id,
      name: dn.warehouse.name,
      code: dn.warehouse.code,
      city: dn.warehouse.city || "",
      type: "distributor_warehouse",
    })),
  ];

  const skus: OpeningStockSkuOption[] = variants.map((v) => {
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

  const writableWarehouses: WritableWarehouseOption[] = companyWarehouses
    .filter(
      (w) =>
        !w.isSystem &&
        (w.type === "CENTRAL_WAREHOUSE" || w.type === "DEPOT")
    )
    .map((w) => ({
      id: w.id,
      code: w.code,
      name: w.name,
      type: w.type as "CENTRAL_WAREHOUSE" | "DEPOT",
      city: w.city || "",
    }));

  return {
    ledgerRows,
    locations,
    skus,
    writableWarehouses,
  };
}

/**
 * Fetches real immutable StockMovement history for a variant owned by the Company Admin.
 */
export async function listCompanyVariantMovements(
  companyOrgId: string,
  variantId: string
): Promise<InventoryActionResult<MovementHistoryItem[]>> {
  if (!UUID_REGEX.test(variantId)) {
    return { ok: false, error: "Invalid variant identifier." };
  }

  // Both reads run together: the movement query is already scoped to the
  // company, so the variant lookup is only a guard for the error message.
  const [variant, movements] = await Promise.all([
    prisma.productVariant.findFirst({
      where: {
        id: variantId,
        organizationId: companyOrgId,
      },
      select: { id: true },
    }),
    prisma.stockMovement.findMany({
      where: {
        organizationId: companyOrgId,
        variantId,
      },
    include: {
      batch: {
        select: { batchCode: true },
      },
      fromWarehouse: {
        select: { id: true, name: true },
      },
      toWarehouse: {
        select: { id: true, name: true },
      },
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
      orderBy: [{ movementDate: "desc" }, { createdAt: "desc" }],
      take: 200,
    }),
  ]);

  if (!variant) {
    return { ok: false, error: "Product variant not found for your company." };
  }

  const items: MovementHistoryItem[] = movements.map((m) => {
    const fullName = `${m.createdBy.firstName} ${m.createdBy.lastName}`.trim();
    return {
      id: m.id,
      variantId: m.variantId,
      batchId: m.batchId,
      batchCode: m.batch?.batchCode || null,
      fromWarehouseId: m.fromWarehouseId,
      fromWarehouseName: m.fromWarehouse?.name || null,
      toWarehouseId: m.toWarehouseId,
      toWarehouseName: m.toWarehouse?.name || null,
      movementType: m.movementType,
      quantityBase: toNumber(m.quantityBase),
      movementDate: m.movementDate.toISOString().slice(0, 10),
      referenceNo: m.referenceNo,
      reasonCode: m.reasonCode,
      notes: m.notes,
      createdById: m.createdById,
      createdByName: fullName || m.createdBy.email,
      createdAt: m.createdAt.toISOString(),
    };
  });

  return { ok: true, data: items };
}

/**
 * Adds opening stock to a Company-owned ACTIVE CENTRAL_WAREHOUSE or DEPOT.
 * Supports both batched and unbatched (batchId = null) entries safely.
 */
export async function addCompanyOpeningStock(params: {
  actorUserId: string;
  organizationId: string;
  payload: AddOpeningStockPayload;
}): Promise<InventoryActionResult<{ movementId: string }>> {
  const { actorUserId, organizationId, payload } = params;

  if (!UUID_REGEX.test(payload.variantId) || !UUID_REGEX.test(payload.warehouseId)) {
    return { ok: false, error: "Invalid product variant or warehouse selection." };
  }

  const [warehouse, variant] = await Promise.all([
    prisma.warehouse.findFirst({
      where: {
        id: payload.warehouseId,
        organizationId,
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
        organizationId,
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
      error: "Selected warehouse does not belong to your company.",
    };
  }
  if (
    warehouse.isSystem ||
    (warehouse.type !== "CENTRAL_WAREHOUSE" && warehouse.type !== "DEPOT")
  ) {
    return {
      ok: false,
      error: "Opening stock can only be added to company Central Warehouses or Depots.",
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
      error: "Selected product variant is not active in your company catalog.",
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
      parsedExpiryDate = new Date(
        parsedMfgDate.getTime() + DEFAULT_SHELF_LIFE_MS
      );
    }

    if (parsedExpiryDate < parsedMfgDate) {
      return {
        ok: false,
        error: "Expiry date cannot be earlier than manufacturing date.",
      };
    }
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

  const movement = await prisma.$transaction(
    async (tx) => {
      let batchId: string | null = null;

      if (normalizedBatchCode && parsedMfgDate && parsedExpiryDate) {
        batchId = await resolveBatchId(tx, {
          organizationId,
          variantId: variant.id,
          batchCode: normalizedBatchCode,
          mfgDate: parsedMfgDate,
          expiryDate: parsedExpiryDate,
        });
      }

      // Safe lookup for both batched and unbatched (batchId IS NULL) rows
      const existingBalance = await tx.inventoryBalance.findFirst({
        where: {
          organizationId,
          warehouseId: warehouse.id,
          variantId: variant.id,
          batchId,
        },
        select: { id: true },
      });

      if (existingBalance) {
        await tx.inventoryBalance.update({
          where: { id: existingBalance.id },
          data: {
            quantityBase: { increment: qtyBase },
            ...(parsedReorderLevelCases !== null
              ? { reorderLevelCases: parsedReorderLevelCases }
              : {}),
          },
        });
      } else {
        await tx.inventoryBalance.create({
          data: {
            organizationId,
            warehouseId: warehouse.id,
            variantId: variant.id,
            batchId,
            quantityBase: qtyBase,
            reservedBase: 0,
            ...(parsedReorderLevelCases !== null
              ? { reorderLevelCases: parsedReorderLevelCases }
              : {}),
          },
        });
      }

      const createdMovement = await tx.stockMovement.create({
        data: {
          organizationId,
          variantId: variant.id,
          batchId,
          fromWarehouseId: null,
          toWarehouseId: warehouse.id,
          movementType: "OPENING_BALANCE",
          quantityBase: qtyBase,
          movementDate: new Date(),
          referenceNo: payload.referenceNo?.trim() || null,
          reasonCode: "OPENING_BALANCE",
          notes: payload.remarks?.trim() || null,
          createdById: actorUserId,
        },
        select: { id: true },
      });

      return createdMovement;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    entityType: "InventoryBalance",
    entityId: movement.id,
    action: "COMPANY_OPENING_STOCK_ADDED",
    metadata: {
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      variantId: variant.id,
      skuCode: variant.skuCode,
      quantityBase: qtyBase,
      batchCode: normalizedBatchCode,
    },
  });

  return { ok: true, data: { movementId: movement.id } };
}

/**
 * Applies a direct stock adjustment (ADJUSTMENT_ADD, ADJUSTMENT_REMOVE, DAMAGE_WRITE_OFF)
 * to a Company-owned ACTIVE CENTRAL_WAREHOUSE or DEPOT without an approval workflow.
 */
export async function adjustCompanyStock(params: {
  actorUserId: string;
  organizationId: string;
  payload: AdjustCompanyStockPayload;
}): Promise<InventoryActionResult<{ movementId: string }>> {
  const { actorUserId, organizationId, payload } = params;

  if (!UUID_REGEX.test(payload.variantId) || !UUID_REGEX.test(payload.warehouseId)) {
    return { ok: false, error: "Invalid product variant or warehouse selection." };
  }

  if (
    payload.adjustmentType !== "ADJUSTMENT_ADD" &&
    payload.adjustmentType !== "ADJUSTMENT_REMOVE" &&
    payload.adjustmentType !== "DAMAGE_WRITE_OFF"
  ) {
    return { ok: false, error: "Unsupported adjustment type." };
  }

  const qtyBase = Number(payload.quantityBase);
  if (!Number.isFinite(qtyBase) || qtyBase <= 0) {
    return { ok: false, error: "Adjustment quantity must be greater than zero." };
  }

  const reasonCode = payload.reasonCode?.trim();
  if (!reasonCode) {
    return { ok: false, error: "Reason code is required for stock adjustments." };
  }

  const [warehouse, variant] = await Promise.all([
    prisma.warehouse.findFirst({
      where: {
        id: payload.warehouseId,
        organizationId,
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
        organizationId,
      },
      select: {
        id: true,
        skuCode: true,
        status: true,
        product: {
          select: { status: true, tracksBatch: true, tracksExpiry: true },
        },
      },
    }),
  ]);

  if (!warehouse) {
    return {
      ok: false,
      error: "Selected warehouse does not belong to your company.",
    };
  }
  if (
    warehouse.isSystem ||
    (warehouse.type !== "CENTRAL_WAREHOUSE" && warehouse.type !== "DEPOT")
  ) {
    return {
      ok: false,
      error: "Stock adjustments are only allowed on company Central Warehouses or Depots.",
    };
  }
  if (warehouse.status !== "ACTIVE") {
    return { ok: false, error: "Cannot adjust stock in an inactive warehouse." };
  }

  if (!variant || variant.status !== "ACTIVE" || variant.product.status !== "ACTIVE") {
    return { ok: false, error: "Selected product variant is not active." };
  }

  const requestedBatchId =
    payload.batchId && UUID_REGEX.test(payload.batchId) ? payload.batchId : null;

  // Batch rules come from the product master: batch required only when the
  // product tracks batches, expiry required only when it tracks expiry.
  let newBatch: {
    batchCode: string;
    mfgDate: Date;
    expiryDate: Date;
  } | null = null;

  if (payload.adjustmentType === "ADJUSTMENT_ADD" && variant.product.tracksBatch) {
    const batchCode = payload.batchCode?.trim().toUpperCase() || null;

    if (!batchCode && !requestedBatchId) {
      return {
        ok: false,
        error: "This product tracks batches. Enter a batch or lot code.",
      };
    }

    if (batchCode) {
      const mfgDate = parseOptionalDate(payload.mfgDate) || new Date();
      const expiryDate = parseOptionalDate(payload.expiryDate);

      if (variant.product.tracksExpiry && !expiryDate) {
        return {
          ok: false,
          error: "This product tracks expiry. Enter an expiry date.",
        };
      }

      if (expiryDate && expiryDate < mfgDate) {
        return {
          ok: false,
          error: "Expiry date cannot be earlier than manufacturing date.",
        };
      }

      newBatch = {
        batchCode,
        mfgDate,
        expiryDate:
          expiryDate ?? new Date(mfgDate.getTime() + DEFAULT_SHELF_LIFE_MS),
      };
    }
  }

  try {
    const movement = await prisma.$transaction(async (tx) => {
      if (payload.adjustmentType === "ADJUSTMENT_ADD") {
        const batchId = variant.product.tracksBatch
          ? requestedBatchId ??
            (newBatch
              ? await resolveBatchId(tx, {
                  organizationId,
                  variantId: variant.id,
                  ...newBatch,
                })
              : null)
          : null;

        const existingBalance = await tx.inventoryBalance.findFirst({
          where: {
            organizationId,
            warehouseId: warehouse.id,
            variantId: variant.id,
            batchId,
          },
          select: { id: true },
        });

        if (existingBalance) {
          await tx.inventoryBalance.update({
            where: { id: existingBalance.id },
            data: { quantityBase: { increment: qtyBase } },
          });
        } else {
          await tx.inventoryBalance.create({
            data: {
              organizationId,
              warehouseId: warehouse.id,
              variantId: variant.id,
              batchId,
              quantityBase: qtyBase,
              reservedBase: 0,
            },
          });
        }

        return tx.stockMovement.create({
          data: {
            organizationId,
            variantId: variant.id,
            batchId,
            fromWarehouseId: null,
            toWarehouseId: warehouse.id,
            movementType: "ADJUSTMENT_ADD",
            quantityBase: qtyBase,
            movementDate: new Date(),
            referenceNo: payload.referenceNo?.trim() || null,
            reasonCode,
            notes: payload.notes?.trim() || null,
            createdById: actorUserId,
          },
          select: { id: true },
        });
      }

      // ADJUSTMENT_REMOVE or DAMAGE_WRITE_OFF
      const balances = await tx.inventoryBalance.findMany({
        where: {
          organizationId,
          warehouseId: warehouse.id,
          variantId: variant.id,
          ...(requestedBatchId ? { batchId: requestedBatchId } : {}),
        },
        include: {
          batch: {
            select: { expiryDate: true },
          },
        },
        orderBy: [{ updatedAt: "asc" }],
      });

      // Sort unbatched first or earliest expiry first for deterministic deduction
      balances.sort((a, b) => {
        if (!a.batch && !b.batch) return 0;
        if (!a.batch) return 1;
        if (!b.batch) return -1;
        return a.batch.expiryDate.getTime() - b.batch.expiryDate.getTime();
      });

      const opSettings = await getCompanyOperationalSettings(organizationId);
      const totalAvailable = balances.reduce(
        (sum, b) => sum + Math.max(0, toNumber(b.quantityBase) - toNumber(b.reservedBase)),
        0
      );

      if (!opSettings.allowNegativeStock && qtyBase > totalAvailable) {
        throw new Error(
          `Insufficient available stock at ${warehouse.name}. Available: ${totalAvailable}, requested removal: ${qtyBase}.`
        );
      }

      let remaining = qtyBase;
      const movementRows: { batchId: string | null; qty: number }[] = [];

      for (const bal of balances) {
        if (remaining <= 0) break;
        const available = Math.max(
          0,
          toNumber(bal.quantityBase) - toNumber(bal.reservedBase)
        );
        if (available <= 0) continue;

        const deduct = Math.min(remaining, available);
        await tx.inventoryBalance.update({
          where: { id: bal.id },
          data: {
            quantityBase: { decrement: deduct },
          },
        });

        movementRows.push({ batchId: bal.batchId, qty: deduct });
        remaining -= deduct;
      }

      if (remaining > 0 && opSettings.allowNegativeStock) {
        const targetBalance = balances[0] ?? null;
        if (targetBalance) {
          await tx.inventoryBalance.update({
            where: { id: targetBalance.id },
            data: {
              quantityBase: { decrement: remaining },
            },
          });
          movementRows.push({ batchId: targetBalance.batchId, qty: remaining });
        } else {
          await tx.inventoryBalance.create({
            data: {
              organizationId,
              warehouseId: warehouse.id,
              variantId: variant.id,
              batchId: requestedBatchId ?? null,
              quantityBase: -remaining,
              reservedBase: 0,
            },
          });
          movementRows.push({
            batchId: requestedBatchId ?? null,
            qty: remaining,
          });
        }
        remaining = 0;
      }

      if (remaining > 0) {
        throw new Error("Insufficient available stock to complete adjustment.");
      }

      let lastMovementId = "";
      for (const m of movementRows) {
        const created = await tx.stockMovement.create({
          data: {
            organizationId,
            variantId: variant.id,
            batchId: m.batchId,
            fromWarehouseId: warehouse.id,
            toWarehouseId: null,
            movementType: payload.adjustmentType,
            quantityBase: m.qty,
            movementDate: new Date(),
            referenceNo: payload.referenceNo?.trim() || null,
            reasonCode,
            notes: payload.notes?.trim() || null,
            createdById: actorUserId,
          },
          select: { id: true },
        });
        lastMovementId = created.id;
      }

      return { id: lastMovementId };
    });

    await recordPlatformAuditLog({
      actorUserId,
      organizationId,
      entityType: "InventoryBalance",
      entityId: movement.id,
      action: `COMPANY_STOCK_${payload.adjustmentType}`,
      metadata: {
        warehouseId: warehouse.id,
        warehouseName: warehouse.name,
        variantId: variant.id,
        skuCode: variant.skuCode,
        quantityBase: qtyBase,
        reasonCode,
      },
    });

    return { ok: true, data: { movementId: movement.id } };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to apply stock adjustment.";
    return { ok: false, error: message };
  }
}

/**
 * Fetches live stock balances for a single warehouse (Company-owned or
 * authorized read-only Distributor Godown) for WarehouseStockDrawer.
 */
export async function getWarehouseStockDetails(
  companyOrgId: string,
  warehouseId: string
): Promise<InventoryActionResult<WarehouseStockDetailData>> {
  if (!UUID_REGEX.test(warehouseId)) {
    return { ok: false, error: "Invalid warehouse identifier." };
  }

  // Check if it's a company-owned warehouse first
  const companyWh = await prisma.warehouse.findFirst({
    where: {
      id: warehouseId,
      organizationId: companyOrgId,
    },
    select: { id: true },
  });

  if (companyWh) {
    const ledger = await getCompanyInventoryPageData(companyOrgId);
    const items: WarehouseStockItem[] = ledger.ledgerRows.map((row) => {
      const node = row.nodeStocks?.find((n) => n.locationId === warehouseId);
      const baseUnits = node?.quantity || 0;
      const reservedBase = node?.reservedQuantity || 0;
      const availableBase = node?.availableQuantity ?? Math.max(0, baseUnits - reservedBase);
      const factor = row.caseFactor || 1;
      return {
        variantId: row.variantId,
        skuCode: row.skuCode,
        variantName: row.variantName,
        baseUnit: row.baseUnit,
        caseFactor: factor,
        caseUnitName: row.caseUnitName,
        quantityBase: baseUnits,
        reservedBase,
        availableBase,
        cases: Math.floor(baseUnits / factor),
        remainderUnits: baseUnits % factor,
      };
    });

    const totalCasesHeld = items.reduce(
      (sum, item) => sum + Math.max(0, item.cases),
      0
    );

    return {
      ok: true,
      data: {
        warehouseId,
        items,
        totalCasesHeld,
      },
    };
  }

  // Otherwise check if it's an authorized active distributor godown
  const distWh = await prisma.warehouse.findFirst({
    where: {
      id: warehouseId,
      type: "DISTRIBUTOR_GODOWN",
      status: "ACTIVE",
      isSystem: false,
      organization: {
        status: "ACTIVE",
        type: "DISTRIBUTOR",
        distributorConnections: {
          some: {
            companyId: companyOrgId,
            status: "ACTIVE",
          },
        },
      },
    },
    select: { id: true },
  });

  if (!distWh) {
    return {
      ok: false,
      error: "Warehouse not found or access is not permitted.",
    };
  }

  const ledger = await getCompanyInventoryPageData(companyOrgId);
  const items: WarehouseStockItem[] = ledger.ledgerRows.map((row) => {
    const node = row.nodeStocks?.find((n) => n.locationId === warehouseId);
    const baseUnits = node?.quantity || 0;
    const reservedBase = node?.reservedQuantity || 0;
    const availableBase = node?.availableQuantity ?? Math.max(0, baseUnits - reservedBase);
    const factor = row.caseFactor || 1;
    return {
      variantId: row.variantId,
      skuCode: row.skuCode,
      variantName: row.variantName,
      baseUnit: row.baseUnit,
      caseFactor: factor,
      caseUnitName: row.caseUnitName,
      quantityBase: baseUnits,
      reservedBase,
      availableBase,
      cases: Math.floor(baseUnits / factor),
      remainderUnits: baseUnits % factor,
    };
  });

  const totalCasesHeld = items.reduce(
    (sum, item) => sum + Math.max(0, item.cases),
    0
  );

  return {
    ok: true,
    data: {
      warehouseId,
      items,
      totalCasesHeld,
    },
  };
}

export { requireCompanyAdminContext };
