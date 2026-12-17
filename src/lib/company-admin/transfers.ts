import { Prisma } from "@/generated/prisma/client";
import { getCompanyOperationalSettings } from "@/lib/company-admin/settings";
import { prisma } from "@/lib/prisma";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { notifyOrganizationRoles } from "@/lib/notifications";
import {
  generateDocumentNumber,
  ensureInTransitWarehouse,
  debitInventoryBalance,
  creditInventoryBalance,
  confirmDistributorDispatchReceipt,
  type ConfirmDistributorDispatchReceiptInput,
} from "@/lib/inventory/distributor-receipts";
import type { Transfer, TransferLine } from "@/types";

export {
  ensureInTransitWarehouse,
  debitInventoryBalance,
  creditInventoryBalance,
  confirmDistributorDispatchReceipt,
  type ConfirmDistributorDispatchReceiptInput,
};

export interface CompanyActorContext {
  userId: string;
  organizationId: string;
  role: string;
}

export interface CompanyTransferListItem extends Transfer {
  transferKind: "internal" | "dispatch";
  fromWarehouseName: string;
  fromWarehouseCode: string;
  toWarehouseName: string;
  toWarehouseCode: string;
  distributorName?: string | null;
  poNumber?: string | null;
  vehicleNo?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  notes?: string | null;
}

export interface CompanyTransferLineItem extends TransferLine {
  skuCode: string;
  variantName: string;
  baseUnit: string;
  caseUnit: string;
  factorToBase: number;
  batchCode: string;
  expiryDate?: string | null;
  discrepancyNotes?: string | null;
}

export interface TransferWarehouseOption {
  id: string;
  code: string;
  name: string;
  type: string;
  address: string;
  city: string;
  organizationId: string;
  organizationName: string;
  organizationPhone: string;
  isDistributorGodown: boolean;
}

export interface WarehouseBatchStockOption {
  batchId: string | null;
  batchCode: string;
  expiryDate: string | null;
  availableBaseQty: number;
  availableCases: number;
}

export interface TransferVariantOption {
  variantId: string;
  skuCode: string;
  variantName: string;
  baseUnit: string;
  caseUnit: string;
  factorToBase: number;
}

export interface CompanyChallanHeaderInfo {
  name: string;
  panVat: string;
  address: string;
}

export interface TransfersPageData {
  transfers: CompanyTransferListItem[];
  transferLines: CompanyTransferLineItem[];
  warehouses: TransferWarehouseOption[];
  companyInfo: CompanyChallanHeaderInfo;
}

export interface NewTransferPageData {
  sourceWarehouses: TransferWarehouseOption[];
  destinationWarehouses: TransferWarehouseOption[];
  variants: TransferVariantOption[];
  batchesByWarehouseVariant: Record<string, WarehouseBatchStockOption[]>;
  companyInfo: CompanyChallanHeaderInfo;
  suggestedChallanNo: string;
}

export interface CreateTransferLineInput {
  variantId: string;
  batchId?: string | null;
  caseQty: number;
}

export interface CreateInternalTransferInput {
  transferNumber?: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  transferDate: string;
  notes?: string;
  lines: CreateTransferLineInput[];
}

export interface CreateDistributorDispatchInput {
  challanNumber?: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  purchaseOrderId?: string | null;
  dispatchDate: string;
  vehicleNo?: string;
  driverName?: string;
  driverPhone?: string;
  notes?: string;
  lines: Array<
    CreateTransferLineInput & {
      purchaseOrderLineId?: string | null;
    }
  >;
}

export interface ConfirmInternalTransferReceiptInput {
  transferId: string;
  isException: boolean;
  reason?: string;
  exceptionQtyCases?: number;
  notes?: string;
}

function mapDispatchStatusToUi(status: string): Transfer["Status"] {
  switch (status) {
    case "IN_TRANSIT":
    case "PARTIALLY_RECEIVED":
      return "pending";
    case "COMPLETED":
      return "completed";
    case "COMPLETED_WITH_DISCREPANCY":
      return "completed_with_exception";
    case "CANCELLED":
      return "cancelled";
    default:
      return "pending";
  }
}

function mapStockTransferStatusToUi(status: string): Transfer["Status"] {
  switch (status) {
    case "PENDING":
    case "IN_TRANSIT":
      return "pending";
    case "COMPLETED":
      return "completed";
    case "COMPLETED_WITH_DISCREPANCY":
      return "completed_with_exception";
    case "CANCELLED":
      return "cancelled";
    default:
      return "pending";
  }
}

export async function getCompanyTransfersPageData(
  organizationId: string
): Promise<TransfersPageData> {
  const [companyOrg, companyWarehouses, activeConnections, dispatches, stockTransfers] =
    await Promise.all([
      prisma.organization.findUnique({
        where: { id: organizationId },
        select: { id: true, name: true, panVat: true, address: true },
      }),
      prisma.warehouse.findMany({
        where: {
          organizationId,
          type: { in: ["CENTRAL_WAREHOUSE", "DEPOT"] },
        },
        select: {
          id: true,
          code: true,
          name: true,
          type: true,
          address: true,
          city: true,
          organizationId: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.companyDistributorConnection.findMany({
        where: {
          companyId: organizationId,
          status: "ACTIVE",
          distributor: {
            status: "ACTIVE",
            type: "DISTRIBUTOR",
          },
        },
        select: {
          distributorId: true,
          distributor: {
            select: {
              id: true,
              name: true,
              phone: true,
              warehouses: {
                where: { type: "DISTRIBUTOR_GODOWN" },
                select: {
                  id: true,
                  code: true,
                  name: true,
                  type: true,
                  address: true,
                  city: true,
                  organizationId: true,
                },
              },
            },
          },
        },
      }),
      prisma.dispatch.findMany({
        where: { senderOrganizationId: organizationId },
        include: {
          fromWarehouse: { select: { id: true, code: true, name: true } },
          toWarehouse: { select: { id: true, code: true, name: true } },
          receiverOrganization: { select: { id: true, name: true } },
          purchaseOrder: { select: { id: true, poNumber: true } },
          lines: {
            include: {
              variant: {
                include: {
                  units: { orderBy: { factorToBase: "desc" } },
                },
              },
              batch: { select: { id: true, batchCode: true, expiryDate: true } },
              goodsReceiptLines: {
                select: {
                  discrepancyBaseQty: true,
                  discrepancyReason: true,
                  discrepancyNotes: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.stockTransfer.findMany({
        where: { organizationId },
        include: {
          fromWarehouse: { select: { id: true, code: true, name: true } },
          toWarehouse: { select: { id: true, code: true, name: true } },
          lines: {
            include: {
              variant: {
                include: {
                  units: { orderBy: { factorToBase: "desc" } },
                },
              },
              batch: { select: { id: true, batchCode: true, expiryDate: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

  const warehouses: TransferWarehouseOption[] = [
    ...companyWarehouses.map((w) => ({
      id: w.id,
      code: w.code,
      name: w.name,
      type: w.type,
      address: w.address || "",
      city: w.city || "",
      organizationId: w.organizationId,
      organizationName: companyOrg?.name || "Company",
      organizationPhone: "",
      isDistributorGodown: false,
    })),
    ...activeConnections.flatMap((conn) =>
      conn.distributor.warehouses.map((w) => ({
        id: w.id,
        code: w.code,
        name: w.name,
        type: w.type,
        address: w.address || "",
        city: w.city || "",
        organizationId: w.organizationId,
        organizationName: conn.distributor.name,
        organizationPhone: conn.distributor.phone || "",
        isDistributorGodown: true,
      }))
    ),
  ];

  const mappedDispatches: CompanyTransferListItem[] = dispatches.map((d) => ({
    Transfer_ID: d.id,
    Business_ID: d.senderOrganizationId,
    From_Location_ID: d.fromWarehouseId,
    To_Location_ID: d.toWarehouseId,
    Distributor_Order_ID: d.purchaseOrderId,
    Reference_No: d.challanNumber,
    Status: mapDispatchStatusToUi(d.status),
    Dispatched_At: d.dispatchedAt.toISOString(),
    Completed_At: d.completedAt ? d.completedAt.toISOString() : null,
    Created_By: d.createdById,
    transferKind: "dispatch",
    fromWarehouseName: d.fromWarehouse.name,
    fromWarehouseCode: d.fromWarehouse.code,
    toWarehouseName: d.toWarehouse.name,
    toWarehouseCode: d.toWarehouse.code,
    distributorName: d.receiverOrganization.name,
    poNumber: d.purchaseOrder?.poNumber || null,
    vehicleNo: d.vehicleNo,
    driverName: d.driverName,
    driverPhone: d.driverPhone,
    notes: d.notes,
  }));

  const mappedInternalTransfers: CompanyTransferListItem[] = stockTransfers.map((t) => ({
    Transfer_ID: t.id,
    Business_ID: t.organizationId,
    From_Location_ID: t.fromWarehouseId,
    To_Location_ID: t.toWarehouseId,
    Distributor_Order_ID: null,
    Reference_No: t.transferNumber,
    Status: mapStockTransferStatusToUi(t.status),
    Dispatched_At: t.createdAt.toISOString(),
    Completed_At: t.completedAt ? t.completedAt.toISOString() : null,
    Created_By: t.createdById,
    transferKind: "internal",
    fromWarehouseName: t.fromWarehouse.name,
    fromWarehouseCode: t.fromWarehouse.code,
    toWarehouseName: t.toWarehouse.name,
    toWarehouseCode: t.toWarehouse.code,
    distributorName: null,
    poNumber: null,
    vehicleNo: null,
    driverName: null,
    driverPhone: null,
    notes: t.notes,
  }));

  const transfers = [...mappedDispatches, ...mappedInternalTransfers].sort(
    (a, b) =>
      new Date(b.Dispatched_At).getTime() - new Date(a.Dispatched_At).getTime()
  );

  const transferLines: CompanyTransferLineItem[] = [
    ...dispatches.flatMap((d) =>
      d.lines.map((line) => {
        const defaultUnit = line.variant.units[0];
        const factor = defaultUnit ? Number(defaultUnit.factorToBase) : 24;
        const firstGrnLine = line.goodsReceiptLines[0];
        const discrepancyQty = Number(line.discrepancyBaseQty);
        return {
          Transfer_Line_ID: line.id,
          Transfer_ID: d.id,
          Variant_ID: line.variantId,
          Batch_ID: line.batchId,
          Dispatched_Qty: Number(line.dispatchedBaseQty),
          Received_Qty:
            Number(line.receivedBaseQty) > 0 || d.completedAt
              ? Number(line.receivedBaseQty)
              : null,
          Exception_Qty: discrepancyQty > 0 ? discrepancyQty : null,
          Exception_Reason: firstGrnLine?.discrepancyReason?.toLowerCase() || null,
          skuCode: line.variant.skuCode,
          variantName: line.variant.variantName,
          baseUnit: line.variant.baseUnit,
          caseUnit: defaultUnit?.unitName || "Case",
          factorToBase: factor,
          batchCode: line.batch?.batchCode || "UNBATCHED",
          expiryDate: line.batch?.expiryDate
            ? line.batch.expiryDate.toISOString().slice(0, 10)
            : null,
          discrepancyNotes: firstGrnLine?.discrepancyNotes || null,
        };
      })
    ),
    ...stockTransfers.flatMap((t) =>
      t.lines.map((line) => {
        const defaultUnit = line.variant.units[0];
        const factor = defaultUnit ? Number(defaultUnit.factorToBase) : 24;
        const sentQty = Number(line.sentBaseQty);
        const receivedQty =
          line.receivedBaseQty !== null ? Number(line.receivedBaseQty) : null;
        const exceptionQty =
          receivedQty !== null && sentQty > receivedQty ? sentQty - receivedQty : null;

        return {
          Transfer_Line_ID: line.id,
          Transfer_ID: t.id,
          Variant_ID: line.variantId,
          Batch_ID: line.batchId,
          Dispatched_Qty: sentQty,
          Received_Qty: receivedQty,
          Exception_Qty: exceptionQty,
          Exception_Reason: exceptionQty ? "short_received" : null,
          skuCode: line.variant.skuCode,
          variantName: line.variant.variantName,
          baseUnit: line.variant.baseUnit,
          caseUnit: defaultUnit?.unitName || "Case",
          factorToBase: factor,
          batchCode: line.batch?.batchCode || "UNBATCHED",
          expiryDate: line.batch?.expiryDate
            ? line.batch.expiryDate.toISOString().slice(0, 10)
            : null,
          discrepancyNotes: t.notes,
        };
      })
    ),
  ];

  return {
    transfers,
    transferLines,
    warehouses,
    companyInfo: {
      name: companyOrg?.name || "Himalayan FMCG",
      panVat: companyOrg?.panVat || "â€”",
      address: companyOrg?.address || "Kathmandu, Nepal",
    },
  };
}

export async function getNewTransferWorkbenchData(
  organizationId: string
): Promise<NewTransferPageData> {
  const [companyOrg, companyWarehouses, activeConnections, variants, balances] =
    await Promise.all([
      prisma.organization.findUnique({
        where: { id: organizationId },
        select: { id: true, name: true, panVat: true, address: true },
      }),
      prisma.warehouse.findMany({
        where: {
          organizationId,
          status: "ACTIVE",
          type: { in: ["CENTRAL_WAREHOUSE", "DEPOT"] },
        },
        select: {
          id: true,
          code: true,
          name: true,
          type: true,
          address: true,
          city: true,
          organizationId: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.companyDistributorConnection.findMany({
        where: {
          companyId: organizationId,
          status: "ACTIVE",
          distributor: {
            status: "ACTIVE",
            type: "DISTRIBUTOR",
          },
        },
        select: {
          distributor: {
            select: {
              id: true,
              name: true,
              phone: true,
              warehouses: {
                where: {
                  status: "ACTIVE",
                  type: "DISTRIBUTOR_GODOWN",
                },
                select: {
                  id: true,
                  code: true,
                  name: true,
                  type: true,
                  address: true,
                  city: true,
                  organizationId: true,
                },
                orderBy: { name: "asc" },
              },
            },
          },
        },
      }),
      prisma.productVariant.findMany({
        where: {
          organizationId,
          status: "ACTIVE",
        },
        include: {
          units: { orderBy: { factorToBase: "desc" } },
        },
        orderBy: { skuCode: "asc" },
      }),
      prisma.inventoryBalance.findMany({
        where: {
          organizationId,
          warehouse: {
            organizationId,
            status: "ACTIVE",
            type: { in: ["CENTRAL_WAREHOUSE", "DEPOT"] },
          },
        },
        include: {
          batch: {
            select: { id: true, batchCode: true, expiryDate: true },
          },
        },
      }),
    ]);

  const sourceWarehouses: TransferWarehouseOption[] = companyWarehouses.map((w) => ({
    id: w.id,
    code: w.code,
    name: w.name,
    type: w.type,
    address: w.address || "",
    city: w.city || "",
    organizationId: w.organizationId,
    organizationName: companyOrg?.name || "Company",
    organizationPhone: "",
    isDistributorGodown: false,
  }));

  const distributorGodowns: TransferWarehouseOption[] = activeConnections.flatMap(
    (conn) =>
      conn.distributor.warehouses.map((w) => ({
        id: w.id,
        code: w.code,
        name: w.name,
        type: w.type,
        address: w.address || "",
        city: w.city || "",
        organizationId: w.organizationId,
        organizationName: conn.distributor.name,
        organizationPhone: conn.distributor.phone || "",
        isDistributorGodown: true,
      }))
  );

  const destinationWarehouses: TransferWarehouseOption[] = [
    ...distributorGodowns,
    ...sourceWarehouses,
  ];

  const variantFactorMap = new Map<string, number>();
  const variantOptions: TransferVariantOption[] = variants.map((v) => {
    const defaultUnit = v.units[0];
    const factor = defaultUnit ? Number(defaultUnit.factorToBase) : 24;
    variantFactorMap.set(v.id, factor);
    return {
      variantId: v.id,
      skuCode: v.skuCode,
      variantName: v.variantName,
      baseUnit: v.baseUnit,
      caseUnit: defaultUnit?.unitName || "Case",
      factorToBase: factor,
    };
  });

  const batchesByWarehouseVariant: Record<string, WarehouseBatchStockOption[]> = {};
  for (const bal of balances) {
    const availableBaseQty = Math.max(
      0,
      Number(bal.quantityBase) - Number(bal.reservedBase)
    );
    if (availableBaseQty <= 0) continue;

    const key = `${bal.warehouseId}::${bal.variantId}`;
    const factor = variantFactorMap.get(bal.variantId) || 24;
    const availableCases = Math.floor(availableBaseQty / factor);
    if (!batchesByWarehouseVariant[key]) {
      batchesByWarehouseVariant[key] = [];
    }
    batchesByWarehouseVariant[key].push({
      batchId: bal.batchId,
      batchCode: bal.batch?.batchCode || "UNBATCHED",
      expiryDate: bal.batch?.expiryDate
        ? bal.batch.expiryDate.toISOString().slice(0, 10)
        : null,
      availableBaseQty,
      availableCases,
    });
  }

  for (const list of Object.values(batchesByWarehouseVariant)) {
    list.sort((a, b) => {
      if (!a.expiryDate && !b.expiryDate) return 0;
      if (!a.expiryDate) return 1;
      if (!b.expiryDate) return -1;
      return a.expiryDate.localeCompare(b.expiryDate);
    });
  }

  return {
    sourceWarehouses,
    destinationWarehouses,
    variants: variantOptions,
    batchesByWarehouseVariant,
    companyInfo: {
      name: companyOrg?.name || "Himalayan FMCG",
      panVat: companyOrg?.panVat || "â€”",
      address: companyOrg?.address || "Kathmandu, Nepal",
    },
    suggestedChallanNo: generateDocumentNumber("DC"),
  };
}

/**
 * Allocates stock from `fromWarehouseId` to `inTransitWarehouseId` either for
 * a specific batch or via FEFO (earliest expiry first, unbatched last).
 */
async function allocateTransferBatches(
  tx: Prisma.TransactionClient,
  params: {
    organizationId: string;
    fromWarehouseId: string;
    inTransitWarehouseId: string;
    variantId: string;
    requestedBatchId: string | null | undefined;
    qtyBase: number;
    skuCode: string;
  }
): Promise<Array<{ batchId: string | null; qtyBase: number }>> {
  const {
    organizationId,
    fromWarehouseId,
    inTransitWarehouseId,
    variantId,
    requestedBatchId,
    qtyBase,
    skuCode,
  } = params;

  const explicitBatchId =
    requestedBatchId && requestedBatchId !== "FEFO" ? requestedBatchId : null;

  if (explicitBatchId) {
    const batch = await tx.batch.findFirst({
      where: {
        id: explicitBatchId,
        organizationId,
        variantId,
      },
      select: { id: true },
    });
    if (!batch) {
      throw new Error(`Invalid batch selected for ${skuCode}.`);
    }

    await debitInventoryBalance(tx, {
      organizationId,
      warehouseId: fromWarehouseId,
      variantId,
      batchId: explicitBatchId,
      qtyBase,
      contextLabel: skuCode,
    });

    await creditInventoryBalance(tx, {
      organizationId,
      warehouseId: inTransitWarehouseId,
      variantId,
      batchId: explicitBatchId,
      qtyBase,
    });

    return [{ batchId: explicitBatchId, qtyBase }];
  }

  // FEFO auto-allocation across available balances (earliest expiry first, unbatched last)
  const balances = await tx.inventoryBalance.findMany({
    where: {
      organizationId,
      warehouseId: fromWarehouseId,
      variantId,
      quantityBase: { gt: 0 },
    },
    include: {
      batch: { select: { expiryDate: true } },
    },
  });

  balances.sort((a, b) => {
    const expA = a.batch?.expiryDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const expB = b.batch?.expiryDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
    return expA - expB;
  });

  const allocated: Array<{ batchId: string | null; qtyBase: number }> = [];
  let remaining = qtyBase;

  for (const bal of balances) {
    if (remaining <= 0.0001) break;
    const available = Math.max(
      0,
      Number(bal.quantityBase) - Number(bal.reservedBase)
    );
    if (available <= 0) continue;

    const takeBase = Math.min(available, remaining);
    await debitInventoryBalance(tx, {
      organizationId,
      warehouseId: fromWarehouseId,
      variantId,
      batchId: bal.batchId,
      qtyBase: takeBase,
      contextLabel: skuCode,
    });

    await creditInventoryBalance(tx, {
      organizationId,
      warehouseId: inTransitWarehouseId,
      variantId,
      batchId: bal.batchId,
      qtyBase: takeBase,
    });

    allocated.push({ batchId: bal.batchId, qtyBase: takeBase });
    remaining -= takeBase;
  }

  if (remaining > 0.0001) {
    throw new Error(`Insufficient available stock for ${skuCode}.`);
  }

  return allocated;
}

export async function createInternalStockTransfer(
  ctx: CompanyActorContext,
  input: CreateInternalTransferInput
) {
  if (input.fromWarehouseId === input.toWarehouseId) {
    throw new Error("Source and destination warehouses must be different.");
  }
  if (!input.lines.length) {
    throw new Error("At least one product line item is required.");
  }

  const transfer = await prisma.$transaction(async (tx) => {
    const [fromWh, toWh] = await Promise.all([
      tx.warehouse.findFirst({
        where: {
          id: input.fromWarehouseId,
          organizationId: ctx.organizationId,
          status: "ACTIVE",
          type: { in: ["CENTRAL_WAREHOUSE", "DEPOT"] },
        },
        select: { id: true, name: true, code: true },
      }),
      tx.warehouse.findFirst({
        where: {
          id: input.toWarehouseId,
          organizationId: ctx.organizationId,
          status: "ACTIVE",
          type: { in: ["CENTRAL_WAREHOUSE", "DEPOT"] },
        },
        select: { id: true, name: true, code: true },
      }),
    ]);

    if (!fromWh) {
      throw new Error(
        "Selected source warehouse is invalid or not owned by your company."
      );
    }
    if (!toWh) {
      throw new Error(
        "Selected destination warehouse is invalid or not owned by your company."
      );
    }

    const [inTransitWh, opSettings] = await Promise.all([
      ensureInTransitWarehouse(tx, ctx.organizationId),
      getCompanyOperationalSettings(ctx.organizationId),
    ]);
    const transferNumber =
      input.transferNumber?.trim() ||
      generateDocumentNumber(opSettings.transferNumberPrefix || "TRF");
    const movementDate = new Date(
      input.transferDate || new Date().toISOString().slice(0, 10)
    );

    const preparedLines: Array<{
      variantId: string;
      batchId: string | null;
      sentBaseQty: number;
      skuCode: string;
    }> = [];

    for (const line of input.lines) {
      if (!Number.isFinite(line.caseQty) || line.caseQty <= 0) {
        throw new Error("Line quantity must be greater than zero.");
      }

      const variant = await tx.productVariant.findFirst({
        where: {
          id: line.variantId,
          organizationId: ctx.organizationId,
        },
        include: {
          units: { orderBy: { factorToBase: "desc" } },
        },
      });
      if (!variant) {
        throw new Error(
          "One or more selected product variants do not belong to your company."
        );
      }

      const factor = variant.units[0] ? Number(variant.units[0].factorToBase) : 24;
      const sentBaseQty = line.caseQty * factor;

      const allocations = await allocateTransferBatches(tx, {
        organizationId: ctx.organizationId,
        fromWarehouseId: fromWh.id,
        inTransitWarehouseId: inTransitWh.id,
        variantId: variant.id,
        requestedBatchId: line.batchId,
        qtyBase: sentBaseQty,
        skuCode: variant.skuCode,
      });

      for (const alloc of allocations) {
        preparedLines.push({
          variantId: variant.id,
          batchId: alloc.batchId,
          sentBaseQty: alloc.qtyBase,
          skuCode: variant.skuCode,
        });
      }
    }

    const created = await tx.stockTransfer.create({
      data: {
        organizationId: ctx.organizationId,
        transferNumber,
        fromWarehouseId: fromWh.id,
        toWarehouseId: toWh.id,
        status: "IN_TRANSIT",
        transferDate: movementDate,
        notes: input.notes?.trim() || null,
        createdById: ctx.userId,
      },
    });

    const createdLines = [];
    for (const l of preparedLines) {
      createdLines.push(
        await tx.stockTransferLine.create({
          data: {
            stockTransferId: created.id,
            organizationId: ctx.organizationId,
            variantId: l.variantId,
            batchId: l.batchId,
            sentBaseQty: l.sentBaseQty,
          },
        })
      );
    }

    for (const line of preparedLines) {
      await tx.stockMovement.create({
        data: {
          organizationId: ctx.organizationId,
          variantId: line.variantId,
          batchId: line.batchId,
          fromWarehouseId: fromWh.id,
          toWarehouseId: inTransitWh.id,
          movementType: "STOCK_TRANSFER_OUT",
          quantityBase: line.sentBaseQty,
          movementDate,
          referenceNo: transferNumber,
          notes: input.notes?.trim() || `Internal transfer to ${toWh.name}`,
          stockTransferId: created.id,
          createdById: ctx.userId,
        },
      });
    }

    return { ...created, lines: createdLines };
  }, { timeout: 20000, maxWait: 10000 });

  await recordPlatformAuditLog({
    actorUserId: ctx.userId,
    organizationId: ctx.organizationId,
    action: "CREATE_INTERNAL_STOCK_TRANSFER",
    entityType: "StockTransfer",
    entityId: transfer.id,
    metadata: {
      transferNumber: transfer.transferNumber,
      fromWarehouseId: transfer.fromWarehouseId,
      toWarehouseId: transfer.toWarehouseId,
      lineCount: transfer.lines.length,
    },
  });

  return transfer;
}

export async function confirmInternalStockTransferReceipt(
  ctx: CompanyActorContext,
  input: ConfirmInternalTransferReceiptInput
) {
  const updated = await prisma.$transaction(async (tx) => {
    const transfer = await tx.stockTransfer.findFirst({
      where: {
        id: input.transferId,
        organizationId: ctx.organizationId,
      },
      include: {
        toWarehouse: { select: { id: true, name: true, status: true, type: true } },
        lines: {
          include: {
            variant: {
              include: { units: { orderBy: { factorToBase: "desc" } } },
            },
          },
        },
      },
    });

    if (!transfer) {
      throw new Error("Stock transfer not found.");
    }
    if (transfer.status !== "IN_TRANSIT" && transfer.status !== "PENDING") {
      throw new Error("Only in-transit stock transfers can be confirmed for receipt.");
    }
    if (
      transfer.toWarehouse.status !== "ACTIVE" ||
      !["CENTRAL_WAREHOUSE", "DEPOT"].includes(transfer.toWarehouse.type)
    ) {
      throw new Error("Destination warehouse is not an active company warehouse.");
    }

    const inTransitWh = await ensureInTransitWarehouse(tx, ctx.organizationId);
    const movementDate = new Date(new Date().toISOString().slice(0, 10));

    let remainingExceptionBase = 0;
    if (input.isException && (input.exceptionQtyCases ?? 0) > 0) {
      const firstLineFactor = transfer.lines[0]?.variant.units[0]
        ? Number(transfer.lines[0].variant.units[0].factorToBase)
        : 24;
      remainingExceptionBase = (input.exceptionQtyCases ?? 0) * firstLineFactor;
    }

    let hasDiscrepancy = false;

    for (const line of transfer.lines) {
      const sentQty = Number(line.sentBaseQty);
      const deduction = Math.min(sentQty, remainingExceptionBase);
      remainingExceptionBase = Math.max(0, remainingExceptionBase - deduction);
      const receivedQty = Math.max(0, sentQty - deduction);
      const discrepancyQty = sentQty - receivedQty;

      if (discrepancyQty > 0) {
        hasDiscrepancy = true;
      }

      await debitInventoryBalance(tx, {
        organizationId: ctx.organizationId,
        warehouseId: inTransitWh.id,
        variantId: line.variantId,
        batchId: line.batchId,
        qtyBase: sentQty,
        contextLabel: `${line.variant.skuCode} (In-Transit)`,
      });

      if (receivedQty > 0) {
        await creditInventoryBalance(tx, {
          organizationId: ctx.organizationId,
          warehouseId: transfer.toWarehouseId,
          variantId: line.variantId,
          batchId: line.batchId,
          qtyBase: receivedQty,
        });

        await tx.stockMovement.create({
          data: {
            organizationId: ctx.organizationId,
            variantId: line.variantId,
            batchId: line.batchId,
            fromWarehouseId: inTransitWh.id,
            toWarehouseId: transfer.toWarehouseId,
            movementType: "STOCK_TRANSFER_IN",
            quantityBase: receivedQty,
            movementDate,
            referenceNo: transfer.transferNumber,
            notes: input.notes?.trim() || `Received at ${transfer.toWarehouse.name}`,
            stockTransferId: transfer.id,
            createdById: ctx.userId,
          },
        });
      }

      if (discrepancyQty > 0) {
        await tx.stockMovement.create({
          data: {
            organizationId: ctx.organizationId,
            variantId: line.variantId,
            batchId: line.batchId,
            fromWarehouseId: inTransitWh.id,
            toWarehouseId: null,
            movementType: "DAMAGE_WRITE_OFF",
            quantityBase: discrepancyQty,
            movementDate,
            referenceNo: transfer.transferNumber,
            reasonCode: input.reason || "short_received",
            notes:
              input.notes?.trim() ||
              "Transit discrepancy on internal transfer receipt",
            stockTransferId: transfer.id,
            createdById: ctx.userId,
          },
        });
      }

      await tx.stockTransferLine.update({
        where: { id: line.id },
        data: { receivedBaseQty: receivedQty },
      });
    }

    return tx.stockTransfer.update({
      where: { id: transfer.id },
      data: {
        status: hasDiscrepancy ? "COMPLETED_WITH_DISCREPANCY" : "COMPLETED",
        completedAt: new Date(),
      },
    });
  }, { timeout: 20000, maxWait: 10000 });

  await recordPlatformAuditLog({
    actorUserId: ctx.userId,
    organizationId: ctx.organizationId,
    action: "CONFIRM_INTERNAL_STOCK_TRANSFER_RECEIPT",
    entityType: "StockTransfer",
    entityId: updated.id,
    metadata: {
      transferNumber: updated.transferNumber,
      status: updated.status,
    },
  });

  return updated;
}

export async function createDistributorDispatch(
  ctx: CompanyActorContext,
  input: CreateDistributorDispatchInput
) {
  if (!input.fromWarehouseId) {
    throw new Error("Please select a source warehouse.");
  }
  if (!input.toWarehouseId) {
    throw new Error("Please select a destination distributor godown.");
  }
  if (!input.lines.length) {
    throw new Error("At least one product line item is required.");
  }

  const dispatchDate = new Date(
    input.dispatchDate || new Date().toISOString().slice(0, 10)
  );
  if (Number.isNaN(dispatchDate.getTime())) {
    throw new Error("Please provide a valid dispatch date.");
  }

  const dispatch = await prisma.$transaction(async (tx) => {
    const [fromWh, toWh] = await Promise.all([
      tx.warehouse.findFirst({
        where: {
          id: input.fromWarehouseId,
          organizationId: ctx.organizationId,
          status: "ACTIVE",
          type: { in: ["CENTRAL_WAREHOUSE", "DEPOT"] },
        },
        select: { id: true, name: true, code: true },
      }),
      tx.warehouse.findFirst({
        where: {
          id: input.toWarehouseId,
          status: "ACTIVE",
          type: "DISTRIBUTOR_GODOWN",
        },
        select: {
          id: true,
          name: true,
          code: true,
          organizationId: true,
          organization: {
            select: { id: true, name: true, status: true, type: true },
          },
        },
      }),
    ]);

    if (!fromWh) {
      throw new Error(
        "Selected source warehouse is invalid or not owned by your company."
      );
    }
    if (
      !toWh ||
      toWh.organization.status !== "ACTIVE" ||
      toWh.organization.type !== "DISTRIBUTOR"
    ) {
      throw new Error(
        "Selected destination godown is invalid or belongs to an inactive distributor."
      );
    }

    const connection = await tx.companyDistributorConnection.findFirst({
      where: {
        companyId: ctx.organizationId,
        distributorId: toWh.organizationId,
        status: "ACTIVE",
      },
      select: { id: true },
    });

    if (!connection) {
      throw new Error("No active connection exists with this distributor.");
    }

    let linkedPo: {
      id: string;
      poNumber: string;
      status: string;
      buyerOrganizationId: string;
      lines: Array<{
        id: string;
        variantId: string;
        orderedBaseQty: Prisma.Decimal;
        dispatchedBaseQty: Prisma.Decimal;
      }>;
    } | null = null;

    if (input.purchaseOrderId) {
      linkedPo = await tx.purchaseOrder.findFirst({
        where: {
          id: input.purchaseOrderId,
          sellerOrganizationId: ctx.organizationId,
          buyerOrganizationId: toWh.organizationId,
        },
        select: {
          id: true,
          poNumber: true,
          status: true,
          buyerOrganizationId: true,
          lines: {
            select: {
              id: true,
              variantId: true,
              orderedBaseQty: true,
              dispatchedBaseQty: true,
            },
          },
        },
      });

      if (!linkedPo) {
        throw new Error(
          "Linked distributor order was not found for this distributor."
        );
      }
      if (!["APPROVED", "PARTLY_DISPATCHED"].includes(linkedPo.status)) {
        throw new Error(
          `Order ${linkedPo.poNumber} must be Approved or Partly Dispatched before creating a dispatch.`
        );
      }
    }

    const inTransitWh = await ensureInTransitWarehouse(tx, ctx.organizationId);
    const challanNumber =
      input.challanNumber?.trim() || generateDocumentNumber("DC");

    const existingChallan = await tx.dispatch.findFirst({
      where: {
        senderOrganizationId: ctx.organizationId,
        challanNumber,
      },
      select: { id: true },
    });
    if (existingChallan) {
      throw new Error(
        `Dispatch challan number "${challanNumber}" already exists. Please use a unique challan number.`
      );
    }

    const preparedLines: Array<{
      variantId: string;
      batchId: string | null;
      purchaseOrderLineId: string | null;
      dispatchedCases: number;
      dispatchedBaseQty: number;
      skuCode: string;
    }> = [];

    for (const line of input.lines) {
      if (!Number.isFinite(line.caseQty) || line.caseQty <= 0) {
        throw new Error("Dispatch quantity must be greater than zero.");
      }

      const variant = await tx.productVariant.findFirst({
        where: {
          id: line.variantId,
          organizationId: ctx.organizationId,
        },
        include: {
          units: { orderBy: { factorToBase: "desc" } },
        },
      });
      if (!variant) {
        throw new Error(
          "One or more selected variants do not belong to your company."
        );
      }

      const factor = variant.units[0] ? Number(variant.units[0].factorToBase) : 24;
      const dispatchedBaseQty = line.caseQty * factor;

      let matchedPoLineId: string | null = null;
      if (linkedPo) {
        const poLine = linkedPo.lines.find((pl) =>
          line.purchaseOrderLineId
            ? pl.id === line.purchaseOrderLineId
            : pl.variantId === variant.id
        );
        if (!poLine) {
          throw new Error(
            `Variant ${variant.skuCode} is not part of order ${linkedPo.poNumber}.`
          );
        }
        const alreadyDispatched = Number(poLine.dispatchedBaseQty);
        const orderedQty = Number(poLine.orderedBaseQty);
        if (alreadyDispatched + dispatchedBaseQty > orderedQty + 0.0001) {
          throw new Error(
            `Cannot dispatch more than remaining ordered quantity for ${variant.skuCode}.`
          );
        }
        matchedPoLineId = poLine.id;
        poLine.dispatchedBaseQty = new Prisma.Decimal(
          alreadyDispatched + dispatchedBaseQty
        );
      }

      const allocations = await allocateTransferBatches(tx, {
        organizationId: ctx.organizationId,
        fromWarehouseId: fromWh.id,
        inTransitWarehouseId: inTransitWh.id,
        variantId: variant.id,
        requestedBatchId: line.batchId,
        qtyBase: dispatchedBaseQty,
        skuCode: variant.skuCode,
      });

      for (const alloc of allocations) {
        preparedLines.push({
          variantId: variant.id,
          batchId: alloc.batchId,
          purchaseOrderLineId: matchedPoLineId,
          dispatchedCases: Number((alloc.qtyBase / factor).toFixed(2)),
          dispatchedBaseQty: alloc.qtyBase,
          skuCode: variant.skuCode,
        });
      }
    }

    const created = await tx.dispatch.create({
      data: {
        challanNumber,
        senderOrganizationId: ctx.organizationId,
        receiverOrganizationId: toWh.organizationId,
        connectionId: connection.id,
        purchaseOrderId: linkedPo?.id || null,
        fromWarehouseId: fromWh.id,
        toWarehouseId: toWh.id,
        inTransitWarehouseId: inTransitWh.id,
        status: "IN_TRANSIT",
        dispatchDate,
        vehicleNo: input.vehicleNo?.trim() || null,
        driverName: input.driverName?.trim() || null,
        driverPhone: input.driverPhone?.trim() || null,
        notes: input.notes?.trim() || null,
        createdById: ctx.userId,
      },
    });

    const createdLines = [];
    for (const l of preparedLines) {
      createdLines.push(
        await tx.dispatchLine.create({
          data: {
            dispatchId: created.id,
            senderOrganizationId: ctx.organizationId,
            purchaseOrderId: linkedPo?.id || null,
            purchaseOrderLineId: l.purchaseOrderLineId,
            variantId: l.variantId,
            batchId: l.batchId,
            dispatchedCases: l.dispatchedCases,
            dispatchedBaseQty: l.dispatchedBaseQty,
          },
        })
      );
    }

    for (const line of preparedLines) {
      await tx.stockMovement.create({
        data: {
          organizationId: ctx.organizationId,
          variantId: line.variantId,
          batchId: line.batchId,
          fromWarehouseId: fromWh.id,
          toWarehouseId: inTransitWh.id,
          movementType: "DISPATCH_OUT",
          quantityBase: line.dispatchedBaseQty,
          movementDate: dispatchDate,
          referenceNo: challanNumber,
          notes:
            input.notes?.trim() ||
            `Dispatched to ${toWh.organization.name} (${toWh.name})`,
          purchaseOrderId: linkedPo?.id || null,
          dispatchId: created.id,
          createdById: ctx.userId,
        },
      });
    }

    if (linkedPo) {
      for (const poLine of linkedPo.lines) {
        await tx.purchaseOrderLine.update({
          where: { id: poLine.id },
          data: { dispatchedBaseQty: poLine.dispatchedBaseQty },
        });
      }

      const allFullyDispatched = linkedPo.lines.every(
        (pl) => Number(pl.dispatchedBaseQty) >= Number(pl.orderedBaseQty) - 0.0001
      );

      await tx.purchaseOrder.update({
        where: { id: linkedPo.id },
        data: {
          status: allFullyDispatched ? "DISPATCHED" : "PARTLY_DISPATCHED",
        },
      });
    }

    return { ...created, lines: createdLines };
  }, { timeout: 20000, maxWait: 10000 });

  await recordPlatformAuditLog({
    actorUserId: ctx.userId,
    organizationId: ctx.organizationId,
    action: "CREATE_DISTRIBUTOR_DISPATCH",
    entityType: "Dispatch",
    entityId: dispatch.id,
    metadata: {
      challanNumber: dispatch.challanNumber,
      fromWarehouseId: dispatch.fromWarehouseId,
      toWarehouseId: dispatch.toWarehouseId,
      distributorId: dispatch.receiverOrganizationId,
      purchaseOrderId: dispatch.purchaseOrderId,
      lineCount: dispatch.lines.length,
    },
  });

  await notifyOrganizationRoles({
    organizationId: dispatch.receiverOrganizationId,
    roles: ["DISTRIBUTOR_ADMIN"],
    type: "DISPATCH_ALERT",
    title: "Dispatch on the way",
    message: `Challan ${dispatch.challanNumber} is on the way to your godown. Confirm the receipt when the stock arrives.`,
    entityType: "Dispatch",
    entityId: dispatch.id,
  });

  return dispatch;
}
