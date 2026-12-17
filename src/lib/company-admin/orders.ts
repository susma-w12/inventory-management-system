import { prisma } from "@/lib/prisma";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { notifyOrganizationRoles } from "@/lib/notifications";
import type {
  Distributor,
  DistributorOrderStatus,
  ProductVariant,
  Transfer,
  TransferLine,
} from "@/types";
import {
  type CompanyActorContext,
  type TransferWarehouseOption,
  type WarehouseBatchStockOption,
  createDistributorDispatch,
} from "./transfers";

export interface CompanyOrderLineWithFulfillment {
  Order_Line_ID: string;
  Distributor_Order_ID: string;
  Variant_ID: string;
  Ordered_Qty: number;
  variant?: ProductVariant;
  unitFactor?: number;
  caseUnit?: string;
  baseUnit?: string;
  orderedCases: number;
  dispatchedQty: number;
  dispatchedCases: number;
  remainingQty: number;
  remainingCases: number;
  receivedQty: number;
  receivedCases: number;
  unitTradePriceNpr?: number;
  lineTotalNpr?: number;
}

export interface CompanyOrderLinkedTransfer extends Transfer {
  fromWarehouseName?: string;
  toWarehouseName?: string;
}

export interface CompanyOrderWithDetails {
  Distributor_Order_ID: string;
  poNumber?: string;
  Business_ID: string;
  Distributor_ID: string;
  destinationWarehouseId?: string | null;
  destinationWarehouseName?: string | null;
  Status: DistributorOrderStatus;
  Requested_Date: string;
  Expected_Date?: string | null;
  Rejection_Reason?: string | null;
  Linked_Transfer_ID?: string | null;
  Notes?: string | null;
  Total_Amount_Npr?: number;
  Created_By: string;
  Created_At: string;
  distributor?: Distributor;
  lines: CompanyOrderLineWithFulfillment[];
  linkedTransfers: CompanyOrderLinkedTransfer[];
  linkedTransferLines?: Array<
    TransferLine & {
      skuCode: string;
      variantName: string;
      batchCode: string;
    }
  >;
  derivedStatus: DistributorOrderStatus;
  totalOrderedCases: number;
  totalDispatchedCases: number;
  totalRemainingCases: number;
}

export interface OrdersPageData {
  orders: CompanyOrderWithDetails[];
  distributors: Array<{ id: string; name: string; code: string }>;
  sourceWarehouses: TransferWarehouseOption[];
  distributorGodowns: TransferWarehouseOption[];
  batchesByWarehouseVariant: Record<string, WarehouseBatchStockOption[]>;
}

function mapPurchaseOrderStatusToUi(status: string): DistributorOrderStatus {
  switch (status) {
    case "SUBMITTED":
    case "DRAFT":
      return "submitted";
    case "APPROVED":
      return "approved";
    case "PARTLY_DISPATCHED":
      return "partly_dispatched";
    case "DISPATCHED":
      return "dispatched";
    case "COMPLETED":
      return "completed";
    case "REJECTED":
      return "rejected";
    case "CANCELLED":
      return "cancelled";
    default:
      return "submitted";
  }
}

function mapDispatchStatusToTransferStatus(status: string): Transfer["Status"] {
  switch (status) {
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

export async function getCompanyOrdersPageData(
  organizationId: string
): Promise<OrdersPageData> {
  const [
    purchaseOrders,
    companyOrg,
    sourceWhRows,
    activeConnections,
    balances,
    companyVariants,
  ] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where: { sellerOrganizationId: organizationId },
      include: {
        buyerOrganization: {
          select: {
            id: true,
            code: true,
            name: true,
            phone: true,
            email: true,
            address: true,
            city: true,
            panVat: true,
            status: true,
          },
        },
        destinationWarehouse: {
          select: { id: true, code: true, name: true },
        },
        lines: {
          include: {
            variant: {
              include: {
                units: { orderBy: { factorToBase: "desc" } },
              },
            },
          },
        },
        dispatches: {
          include: {
            fromWarehouse: { select: { id: true, name: true, code: true } },
            toWarehouse: { select: { id: true, name: true, code: true } },
            lines: {
              include: {
                variant: {
                  select: { id: true, skuCode: true, variantName: true },
                },
                batch: { select: { id: true, batchCode: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true },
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
        distributor: { status: "ACTIVE", type: "DISTRIBUTOR" },
      },
      select: {
        distributor: {
          select: {
            id: true,
            name: true,
            phone: true,
            warehouses: {
              where: { status: "ACTIVE", type: "DISTRIBUTOR_GODOWN" },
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
        batch: { select: { id: true, batchCode: true, expiryDate: true } },
      },
    }),
    prisma.productVariant.findMany({
      where: { organizationId },
      include: { units: { orderBy: { factorToBase: "desc" } } },
    }),
  ]);

  const variantFactorMap = new Map<string, number>();
  for (const v of companyVariants) {
    variantFactorMap.set(v.id, v.units[0] ? Number(v.units[0].factorToBase) : 24);
  }

  const batchesByWarehouseVariant: Record<string, WarehouseBatchStockOption[]> = {};
  for (const bal of balances) {
    const availableBaseQty = Math.max(
      0,
      Number(bal.quantityBase) - Number(bal.reservedBase)
    );
    if (availableBaseQty <= 0) continue;
    const key = `${bal.warehouseId}::${bal.variantId}`;
    const factor = variantFactorMap.get(bal.variantId) || 24;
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
      availableCases: Math.floor(availableBaseQty / factor),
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

  const sourceWarehouses: TransferWarehouseOption[] = sourceWhRows.map((w) => ({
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

  const distributorMap = new Map<string, { id: string; name: string; code: string }>();

  const orders: CompanyOrderWithDetails[] = purchaseOrders.map((po) => {
    const dist = po.buyerOrganization;
    distributorMap.set(dist.id, {
      id: dist.id,
      name: dist.name,
      code: dist.code,
    });

    let totalOrderedCases = 0;
    let totalDispatchedCases = 0;
    let totalRemainingCases = 0;

    const mappedLines: CompanyOrderLineWithFulfillment[] = po.lines.map((line) => {
      const unit = line.variant.units[0];
      const factor = unit ? Number(unit.factorToBase) : 24;
      const orderedQty = Number(line.orderedBaseQty);
      const dispatchedQty = Number(line.dispatchedBaseQty);
      const receivedQty = Number(line.receivedBaseQty);
      const remainingQty = Math.max(0, orderedQty - dispatchedQty);

      const orderedCases = Math.floor(orderedQty / factor);
      const dispatchedCases = Math.floor(dispatchedQty / factor);
      const remainingCases = Math.ceil(remainingQty / factor);
      const receivedCases = Math.floor(receivedQty / factor);

      totalOrderedCases += orderedCases;
      totalDispatchedCases += dispatchedCases;
      totalRemainingCases += remainingCases;

      const packSize =
        line.variant.sizeValue && line.variant.sizeUnit
          ? `${Number(line.variant.sizeValue)} ${line.variant.sizeUnit}`
          : "";

      return {
        Order_Line_ID: line.id,
        Distributor_Order_ID: po.id,
        Variant_ID: line.variantId,
        Ordered_Qty: orderedQty,
        variant: {
          Variant_ID: line.variant.id,
          Business_ID: organizationId,
          Product_ID: line.variant.productId,
          SKU_Code: line.variant.skuCode,
          Variant_Name: line.variant.variantName,
          Pack_Size: packSize,
          Base_Unit: line.variant.baseUnit,
          Purchase_Price: Number(line.variant.tradePrice ?? 0),
          Selling_Price: Number(line.variant.mrp ?? 0),
          Status: line.variant.status.toLowerCase(),
          Created_At: line.variant.createdAt.toISOString(),
        },
        unitFactor: factor,
        caseUnit: unit?.unitName || "Case",
        baseUnit: line.variant.baseUnit,
        orderedCases,
        dispatchedQty,
        dispatchedCases,
        remainingQty,
        remainingCases,
        receivedQty,
        receivedCases,
        unitTradePriceNpr: Number(line.unitTradePriceNpr),
        lineTotalNpr: Number(line.lineTotalNpr),
      };
    });

    const linkedTransfers: CompanyOrderLinkedTransfer[] = po.dispatches.map((d) => ({
      Transfer_ID: d.id,
      Business_ID: d.senderOrganizationId,
      From_Location_ID: d.fromWarehouseId,
      To_Location_ID: d.toWarehouseId,
      Distributor_Order_ID: d.purchaseOrderId,
      Reference_No: d.challanNumber,
      Status: mapDispatchStatusToTransferStatus(d.status),
      Dispatched_At: d.dispatchedAt.toISOString(),
      Completed_At: d.completedAt ? d.completedAt.toISOString() : null,
      Created_By: d.createdById,
      fromWarehouseName: d.fromWarehouse.name,
      toWarehouseName: d.toWarehouse.name,
    }));

    const linkedTransferLines = po.dispatches.flatMap((d) =>
      d.lines.map((dl) => ({
        Transfer_Line_ID: dl.id,
        Transfer_ID: d.id,
        Variant_ID: dl.variantId,
        Batch_ID: dl.batchId,
        Dispatched_Qty: Number(dl.dispatchedBaseQty),
        Received_Qty:
          Number(dl.receivedBaseQty) > 0 || d.completedAt
            ? Number(dl.receivedBaseQty)
            : null,
        Exception_Qty:
          Number(dl.discrepancyBaseQty) > 0 ? Number(dl.discrepancyBaseQty) : null,
        Exception_Reason: null,
        skuCode: dl.variant.skuCode,
        variantName: dl.variant.variantName,
        batchCode: dl.batch?.batchCode || "UNBATCHED",
      }))
    );

    const derivedStatus = mapPurchaseOrderStatusToUi(po.status);

    return {
      Distributor_Order_ID: po.id,
      poNumber: po.poNumber,
      Business_ID: po.sellerOrganizationId || organizationId,
      Distributor_ID: po.buyerOrganizationId,
      destinationWarehouseId: po.destinationWarehouseId,
      destinationWarehouseName: po.destinationWarehouse?.name || null,
      Status: derivedStatus,
      Requested_Date: po.requestedDate.toISOString().slice(0, 10),
      Expected_Date: po.expectedDate
        ? po.expectedDate.toISOString().slice(0, 10)
        : null,
      Rejection_Reason: po.rejectionReason,
      Linked_Transfer_ID: linkedTransfers[0]?.Transfer_ID || null,
      Notes: po.notes,
      Total_Amount_Npr: Number(po.totalAmountNpr),
      Created_By: po.createdById,
      Created_At: po.createdAt.toISOString(),
      distributor: {
        Distributor_ID: dist.id,
        Business_ID: organizationId,
        Code: dist.code,
        Name: dist.name,
        Contact: dist.phone || "",
        Phone: dist.phone || "",
        Email: dist.email || "",
        Address: dist.address || dist.city || "",
        Area: dist.city || "",
        PAN_VAT: dist.panVat || "",
        Status: dist.status.toLowerCase(),
      },
      lines: mappedLines,
      linkedTransfers,
      linkedTransferLines,
      derivedStatus,
      totalOrderedCases,
      totalDispatchedCases,
      totalRemainingCases,
    };
  });

  return {
    orders,
    distributors: Array.from(distributorMap.values()),
    sourceWarehouses,
    distributorGodowns,
    batchesByWarehouseVariant,
  };
}

export async function approveCompanyPurchaseOrder(
  ctx: CompanyActorContext,
  orderId: string
) {
  const updated = await prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findFirst({
      where: {
        id: orderId,
        sellerOrganizationId: ctx.organizationId,
      },
      include: {
        buyerOrganization: { select: { id: true, status: true } },
      },
    });

    if (!po) {
      throw new Error("Order not found for your company.");
    }
    if (po.status !== "SUBMITTED") {
      throw new Error("Only pending (submitted) orders can be approved.");
    }
    if (po.buyerOrganization.status !== "ACTIVE") {
      throw new Error("Distributor organization is not active.");
    }

    const activeConnection = await tx.companyDistributorConnection.findFirst({
      where: {
        companyId: ctx.organizationId,
        distributorId: po.buyerOrganizationId,
        status: "ACTIVE",
      },
      select: { id: true },
    });

    if (!activeConnection) {
      throw new Error("No active connection exists with this distributor.");
    }

    return tx.purchaseOrder.update({
      where: { id: po.id },
      data: {
        status: "APPROVED",
        approvedById: ctx.userId,
        approvedAt: new Date(),
      },
    });
  });

  await recordPlatformAuditLog({
    actorUserId: ctx.userId,
    organizationId: ctx.organizationId,
    action: "APPROVE_PURCHASE_ORDER",
    entityType: "PurchaseOrder",
    entityId: updated.id,
    metadata: {
      poNumber: updated.poNumber,
      distributorId: updated.buyerOrganizationId,
    },
  });

  await notifyOrganizationRoles({
    organizationId: updated.buyerOrganizationId,
    roles: ["DISTRIBUTOR_ADMIN"],
    type: "ORDER_STATUS",
    title: "Purchase order approved",
    message: `Order ${updated.poNumber} was approved. You can now receive a dispatch against it.`,
    entityType: "PurchaseOrder",
    entityId: updated.id,
  });

  return updated;
}

export async function rejectCompanyPurchaseOrder(
  ctx: CompanyActorContext,
  orderId: string,
  reason: string
) {
  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    throw new Error("A rejection reason is required.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findFirst({
      where: {
        id: orderId,
        sellerOrganizationId: ctx.organizationId,
      },
      include: {
        dispatches: { select: { id: true } },
      },
    });

    if (!po) {
      throw new Error("Order not found for your company.");
    }
    if (!["SUBMITTED", "APPROVED"].includes(po.status)) {
      throw new Error(
        "Only submitted or approved orders without dispatches can be rejected."
      );
    }
    if (po.dispatches.length > 0) {
      throw new Error(
        "Cannot reject an order that already has linked dispatches."
      );
    }

    return tx.purchaseOrder.update({
      where: { id: po.id },
      data: {
        status: "REJECTED",
        rejectionReason: trimmedReason,
      },
    });
  });

  await recordPlatformAuditLog({
    actorUserId: ctx.userId,
    organizationId: ctx.organizationId,
    action: "REJECT_PURCHASE_ORDER",
    entityType: "PurchaseOrder",
    entityId: updated.id,
    metadata: {
      poNumber: updated.poNumber,
      reason: trimmedReason,
    },
  });

  await notifyOrganizationRoles({
    organizationId: updated.buyerOrganizationId,
    roles: ["DISTRIBUTOR_ADMIN"],
    type: "ORDER_STATUS",
    title: "Purchase order rejected",
    message: `Order ${updated.poNumber} was rejected. Reason: ${trimmedReason}`,
    entityType: "PurchaseOrder",
    entityId: updated.id,
  });

  return updated;
}

export async function createOrderLinkedDispatch(
  ctx: CompanyActorContext,
  input: {
    orderId: string;
    fromWarehouseId: string;
    toWarehouseId: string;
    challanNumber?: string;
    dispatchDate?: string;
    vehicleNo?: string;
    driverName?: string;
    driverPhone?: string;
    notes?: string;
    lines: Array<{
      variantId: string;
      purchaseOrderLineId?: string;
      batchId?: string | null;
      caseQty: number;
    }>;
  }
) {
  return createDistributorDispatch(ctx, {
    challanNumber: input.challanNumber,
    fromWarehouseId: input.fromWarehouseId,
    toWarehouseId: input.toWarehouseId,
    purchaseOrderId: input.orderId,
    dispatchDate: input.dispatchDate || new Date().toISOString().slice(0, 10),
    vehicleNo: input.vehicleNo,
    driverName: input.driverName,
    driverPhone: input.driverPhone,
    notes: input.notes,
    lines: input.lines,
  });
}
