import type { PurchaseOrderStatus } from "@/generated/prisma/enums";
import { getCompanyOperationalSettings } from "@/lib/company-admin/settings";
import { prisma } from "@/lib/prisma";
import { generateDocumentNumber } from "@/lib/inventory/distributor-receipts";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { notifyOrganizationRoles } from "@/lib/notifications";
import type { DistributorEcosystemContext } from "@/lib/distributor/context";
import type { DistributorPrimaryOrderView } from "@/types";
import { nepalTodayDate, parseIsoDateOnly } from "@/lib/utils";

const VAT_RATE = 0.13;

export interface DistributorOrderCatalogSku {
  variantId: string;
  productId: string;
  skuCode: string;
  variantName: string;
  brand: string;
  category: string;
  barcode: string | null;
  baseUnit: string;
  caseUnitName: string;
  caseFactor: number;
  unitTradePriceNpr: number;
  pricePerCaseNpr: number;
}

export interface DistributorOrderWarehouseOption {
  id: string;
  code: string;
  name: string;
  city: string | null;
  address: string;
  label: string;
}

export interface DistributorPrimaryOrderRecord
  extends DistributorPrimaryOrderView {
  destinationWarehouseId: string | null;
  rejectionReason: string | null;
  rawStatus: PurchaseOrderStatus;
}

export interface DistributorOrdersPageData {
  distributorOrg: DistributorEcosystemContext["distributorOrg"];
  sponsoringCompany: DistributorEcosystemContext["sponsoringCompany"];
  allowPrimaryOrdering: boolean;
  warehouses: DistributorOrderWarehouseOption[];
  catalog: DistributorOrderCatalogSku[];
  orders: DistributorPrimaryOrderRecord[];
  suggestedPoNumber: string;
}

function mapPurchaseOrderStatusToUi(
  status: PurchaseOrderStatus
): DistributorPrimaryOrderView["status"] {
  switch (status) {
    case "APPROVED":
      return "approved";
    case "PARTLY_DISPATCHED":
    case "DISPATCHED":
      return "dispatched";
    case "COMPLETED":
      return "completed";
    case "REJECTED":
    case "CANCELLED":
      return "rejected";
    case "DRAFT":
    case "SUBMITTED":
    default:
      return "submitted";
  }
}

export async function getDistributorOrdersPageData(
  ctx: DistributorEcosystemContext
): Promise<DistributorOrdersPageData> {
  const [warehouses, companyVariants, purchaseOrders] = await Promise.all([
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
        address: true,
      },
      orderBy: [{ name: "asc" }],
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
    prisma.purchaseOrder.findMany({
      where: {
        buyerOrganizationId: ctx.organizationId,
        sellerOrganizationId: ctx.sponsoringCompany.id,
      },
      include: {
        destinationWarehouse: {
          select: { id: true, code: true, name: true },
        },
        lines: {
          include: {
            variant: {
              select: {
                id: true,
                skuCode: true,
                variantName: true,
              },
            },
          },
        },
        dispatches: {
          select: {
            id: true,
            challanNumber: true,
          },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const mappedWarehouses: DistributorOrderWarehouseOption[] = warehouses.map(
    (w) => ({
      id: w.id,
      code: w.code,
      name: w.name,
      city: w.city,
      address: w.address,
      label: `${w.name} (${w.code})`,
    })
  );

  const catalog: DistributorOrderCatalogSku[] = companyVariants.map((v) => {
    const orderUnit = v.units[0] || null;
    const caseFactor = orderUnit ? Number(orderUnit.factorToBase) : 1;
    const caseUnitName = orderUnit ? orderUnit.unitName : v.baseUnit;
    const unitTradePriceNpr = Number(v.tradePrice ?? 0);
    const pricePerCaseNpr = Number((unitTradePriceNpr * caseFactor).toFixed(2));

    return {
      variantId: v.id,
      productId: v.productId,
      skuCode: v.skuCode,
      variantName: v.variantName,
      brand: v.product.brand,
      category: v.product.category?.name || "General",
      barcode: v.barcode,
      baseUnit: v.baseUnit,
      caseUnitName,
      caseFactor,
      unitTradePriceNpr,
      pricePerCaseNpr,
    };
  });

  const orders: DistributorPrimaryOrderRecord[] = purchaseOrders.map((po) => {
    const totalCases = po.lines.reduce(
      (sum, l) => sum + Number(l.orderedCases),
      0
    );
    const destLabel = po.destinationWarehouse
      ? `${po.destinationWarehouse.name} (${po.destinationWarehouse.code})`
      : "Unspecified Godown";

    return {
      orderId: po.id,
      orderNumber: po.poNumber,
      orderDate: po.requestedDate.toISOString().slice(0, 10),
      requiredDeliveryDate: po.expectedDate
        ? po.expectedDate.toISOString().slice(0, 10)
        : undefined,
      destinationWarehouse: destLabel,
      destinationWarehouseId: po.destinationWarehouseId,
      remarks: po.notes || undefined,
      rejectionReason: po.rejectionReason,
      skuCount: po.lines.length,
      totalCases,
      orderValueNPR: Number(po.totalAmountNpr),
      status: mapPurchaseOrderStatusToUi(po.status),
      rawStatus: po.status,
      linkedTransferId: po.dispatches[0]?.challanNumber || null,
      items: po.lines.map((l) => ({
        variantId: l.variantId,
        variantName: l.variant.variantName,
        skuCode: l.variant.skuCode,
        cases: Number(l.orderedCases),
        unitPriceNPR: Number(l.unitTradePriceNpr),
      })),
    };
  });

  return {
    distributorOrg: ctx.distributorOrg,
    sponsoringCompany: ctx.sponsoringCompany,
    allowPrimaryOrdering: ctx.connection.allowPrimaryOrdering,
    warehouses: mappedWarehouses,
    catalog,
    orders,
    suggestedPoNumber: generateDocumentNumber("PO"),
  };
}

export interface CreateDistributorPurchaseOrderInput {
  destinationWarehouseId: string;
  requestedDate?: string;
  expectedDate?: string | null;
  remarks?: string | null;
  lines: Array<{
    variantId: string;
    cases: number;
  }>;
}

export async function createDistributorPurchaseOrder(
  ctx: DistributorEcosystemContext,
  input: CreateDistributorPurchaseOrderInput
) {
  if (!ctx.connection.allowPrimaryOrdering) {
    throw new Error(
      "Primary ordering is currently disabled on your company connection."
    );
  }

  if (!input.destinationWarehouseId) {
    throw new Error("Please select an active destination godown.");
  }

  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    throw new Error("Please add at least one product SKU to the order.");
  }

  // Merge duplicate variant lines if submitted
  const qtyByVariant = new Map<string, number>();
  for (const line of input.lines) {
    if (!line.variantId) {
      throw new Error("All order lines must specify a valid product SKU.");
    }
    const cases = Number(line.cases);
    if (!Number.isFinite(cases) || cases <= 0) {
      throw new Error("Order quantity must be greater than zero.");
    }
    qtyByVariant.set(
      line.variantId,
      (qtyByVariant.get(line.variantId) || 0) + cases
    );
  }

  const variantIds = Array.from(qtyByVariant.keys());

  const [warehouse, variants] = await Promise.all([
    prisma.warehouse.findFirst({
      where: {
        id: input.destinationWarehouseId,
        organizationId: ctx.organizationId,
        type: "DISTRIBUTOR_GODOWN",
        status: "ACTIVE",
        isSystem: false,
      },
      select: { id: true, code: true, name: true },
    }),
    prisma.productVariant.findMany({
      where: {
        id: { in: variantIds },
        organizationId: ctx.sponsoringCompany.id,
        status: "ACTIVE",
        product: {
          organizationId: ctx.sponsoringCompany.id,
          status: "ACTIVE",
        },
      },
      include: {
        units: {
          orderBy: { factorToBase: "desc" },
        },
      },
    }),
  ]);

  if (!warehouse) {
    throw new Error(
      "Selected destination godown is invalid, inactive, or not owned by your distributor organization."
    );
  }

  if (variants.length !== variantIds.length) {
    throw new Error(
      "One or more selected SKUs are inactive or do not belong to your sponsoring company."
    );
  }

  const variantMap = new Map(variants.map((v) => [v.id, v]));

  let totalAmountNpr = 0;
  const poLineData = variantIds.map((variantId) => {
    const v = variantMap.get(variantId)!;
    const cases = qtyByVariant.get(variantId)!;
    const orderUnit = v.units[0] || null;
    const factorToBase = orderUnit ? Number(orderUnit.factorToBase) : 1;
    const orderedBaseQty = cases * factorToBase;
    const unitTradePriceNpr = Number(
      (Number(v.tradePrice ?? 0) * factorToBase).toFixed(2)
    );
    const lineTotalNpr = Number((cases * unitTradePriceNpr).toFixed(2));
    totalAmountNpr += lineTotalNpr;

    return {
      variant: {
        connect: {
          id_organizationId: {
            id: v.id,
            organizationId: ctx.sponsoringCompany.id,
          },
        },
      },
      orderedCases: cases,
      orderedBaseQty,
      unitTradePriceNpr,
      lineTotalNpr,
    };
  });

  // Line totals are VAT-exclusive. Store the grand total (13% VAT added),
  // the same basis the printed PO and the secondary sales invoice use.
  const taxableAmountNpr = Number(totalAmountNpr.toFixed(2));
  const taxAmountNpr = Math.round(taxableAmountNpr * VAT_RATE);
  totalAmountNpr = taxableAmountNpr + taxAmountNpr;

  const requestedDate = input.requestedDate
    ? (parseIsoDateOnly(input.requestedDate) ?? nepalTodayDate())
    : nepalTodayDate();
  const expectedDate = input.expectedDate
    ? parseIsoDateOnly(input.expectedDate)
    : null;

  const companySettings = await getCompanyOperationalSettings(
    ctx.sponsoringCompany.id
  );
  let poNumber = generateDocumentNumber(
    companySettings.purchaseOrderPrefix || "PO"
  );
  const existingPo = await prisma.purchaseOrder.findFirst({
    where: {
      buyerOrganizationId: ctx.organizationId,
      poNumber,
    },
    select: { id: true },
  });
  if (existingPo) {
    poNumber = `${poNumber}-${Math.floor(10 + Math.random() * 90)}`;
  }

  const autoApprove = companySettings.autoApprovePrimaryOrders;
  const created = await prisma.purchaseOrder.create({
    data: {
      poNumber,
      buyerOrganizationId: ctx.organizationId,
      sellerOrganizationId: ctx.sponsoringCompany.id,
      connectionId: ctx.connection.id,
      destinationWarehouseId: warehouse.id,
      status: autoApprove ? "APPROVED" : "SUBMITTED",
      ...(autoApprove ? { approvedAt: new Date() } : {}),
      requestedDate,
      expectedDate,
      notes: input.remarks?.trim() || null,
      totalAmountNpr,
      createdById: ctx.user.id,
      lines: {
        create: poLineData,
      },
    },
    select: {
      id: true,
      poNumber: true,
      totalAmountNpr: true,
    },
  });

  await recordPlatformAuditLog({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    action: "CREATE_DISTRIBUTOR_PURCHASE_ORDER",
    entityType: "PurchaseOrder",
    entityId: created.id,
    metadata: {
      poNumber: created.poNumber,
      sellerOrganizationId: ctx.sponsoringCompany.id,
      destinationWarehouseId: warehouse.id,
      lineCount: poLineData.length,
      totalAmountNpr,
    },
  });

  await notifyOrganizationRoles({
    organizationId: ctx.sponsoringCompany.id,
    roles: ["COMPANY_ADMIN"],
    type: "ORDER_STATUS",
    title: "New purchase order",
    message: `${ctx.distributorOrg.name} sent purchase order ${created.poNumber} (NPR ${Number(
      created.totalAmountNpr
    ).toLocaleString("en-US")}).`,
    entityType: "PurchaseOrder",
    entityId: created.id,
  });

  return created;
}

export async function cancelDistributorPurchaseOrder(
  ctx: DistributorEcosystemContext,
  orderId: string
) {
  const existing = await prisma.purchaseOrder.findFirst({
    where: {
      id: orderId,
      buyerOrganizationId: ctx.organizationId,
      sellerOrganizationId: ctx.sponsoringCompany.id,
    },
    select: {
      id: true,
      poNumber: true,
      status: true,
    },
  });

  if (!existing) {
    throw new Error("Purchase order not found for your organization.");
  }

  if (!["SUBMITTED", "DRAFT"].includes(existing.status)) {
    throw new Error(
      `Cannot cancel order ${existing.poNumber} because its status is already ${existing.status}.`
    );
  }

  const updated = await prisma.purchaseOrder.update({
    where: { id: existing.id },
    data: {
      status: "CANCELLED",
    },
    select: {
      id: true,
      poNumber: true,
      status: true,
    },
  });

  await recordPlatformAuditLog({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    action: "CANCEL_DISTRIBUTOR_PURCHASE_ORDER",
    entityType: "PurchaseOrder",
    entityId: updated.id,
    metadata: {
      poNumber: updated.poNumber,
      previousStatus: existing.status,
    },
  });

  return updated;
}
