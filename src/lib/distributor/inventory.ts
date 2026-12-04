import { prisma } from "@/lib/prisma";
import type { DistributorEcosystemContext } from "@/lib/distributor/context";
import type { DistributorGodownStockItem } from "@/lib/mockData";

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
  stockItems: DistributorGodownStockItem[];
  movementsByVariant: Record<string, DistributorStockMovementEntry[]>;
}

const DEFAULT_REORDER_LEVEL_CASES = 10;

export async function getDistributorInventoryPageData(
  ctx: DistributorEcosystemContext
): Promise<DistributorInventoryPageData> {
  const [warehouses, balances, movements] = await Promise.all([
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

  const stockItems: DistributorGodownStockItem[] = balances.map((bal) => {
    const orderUnit = bal.variant.units[0] || null;
    const caseFactor = orderUnit ? Number(orderUnit.factorToBase) : 1;
    const caseUnitName = orderUnit
      ? orderUnit.unitName
      : bal.variant.baseUnit;

    const quantityBase = Number(bal.quantityBase);
    const cases = Number((quantityBase / caseFactor).toFixed(2));
    const ratePerCase = Number(
      (Number(bal.variant.tradePrice ?? 0) * caseFactor).toFixed(2)
    );
    const reorderLevelCases = DEFAULT_REORDER_LEVEL_CASES;

    const status: DistributorGodownStockItem["status"] =
      quantityBase <= 0
        ? "out_of_stock"
        : cases <= reorderLevelCases
        ? "low_stock"
        : "healthy";

    return {
      variantId: bal.variantId,
      skuCode: bal.variant.skuCode,
      variantName: bal.variant.variantName,
      brand: bal.variant.product.brand,
      category: bal.variant.product.category?.name || "General",
      caseUnitName,
      caseFactor,
      baseUnit: bal.variant.baseUnit,
      cases,
      quantityBase,
      batchCode: bal.batch?.batchCode || "UNBATCHED",
      mfgDate: bal.batch?.mfgDate
        ? bal.batch.mfgDate.toISOString().slice(0, 10)
        : "",
      expiryDate: bal.batch?.expiryDate
        ? bal.batch.expiryDate.toISOString().slice(0, 10)
        : "2099-12-31",
      reorderLevelCases,
      status,
      warehouseId: bal.warehouseId,
      warehouseName: bal.warehouse.name,
      warehouseCode: bal.warehouse.code,
      ratePerCase,
      lastUpdated: bal.updatedAt.toISOString().slice(0, 10),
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

  return {
    distributorOrg: ctx.distributorOrg,
    sponsoringCompany: ctx.sponsoringCompany,
    warehouses: warehouseOptions,
    stockItems,
    movementsByVariant,
  };
}
