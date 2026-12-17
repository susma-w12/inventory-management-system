import type { Prisma } from "@/generated/prisma/client";
import type { RetailerOrderStatus } from "@/generated/prisma/enums";
import type { AuthUserProfile } from "@/lib/auth/session";
import { ensureDistributorCatalogMapping } from "@/lib/inventory/distributor-receipts";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { notifyOrganizationRoles } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { getSalesmanPortalProfile } from "@/lib/salesman/profile";
import { nepalTodayDate } from "@/lib/utils";

export type SalesmanOrderStatus =
  | "New"
  | "Partly Invoiced"
  | "Invoiced"
  | "Cancelled";

export interface SalesmanOrderLineDto {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  packSize: string;
  unit: string;
  orderedQty: number;
  orderedBaseQty: number;
  invoicedQty: number | null;
  invoicedBaseQty: number;
}

export interface SalesmanOrderDto {
  id: string;
  orderRef: string;
  retailerId: string;
  retailerName: string;
  retailerCode: string;
  area: string;
  submittedDateLabel: string;
  submittedTimeLabel: string;
  isToday: boolean;
  status: SalesmanOrderStatus;
  rawStatus: RetailerOrderStatus;
  totalCases: number;
  note?: string;
  invoicedDateLabel?: string;
  items: SalesmanOrderLineDto[];
}

export interface SalesmanCatalogItemDto {
  id: string;
  sku: string;
  name: string;
  variant: string;
  category: string;
  packSize: string;
  unit: string;
  unitsPerCase: number;
}

export interface SalesmanHomeRetailerDto {
  id: string;
  code: string;
  shopName: string;
  area: string;
  phone: string;
  lastVisitedLabel: string;
}

export interface SalesmanNewOrderRetailerDto {
  id: string;
  code: string;
  shopName: string;
  area: string;
  phone: string;
}

export interface SalesmanHomeData {
  profile: {
    name: string;
    employeeCode: string;
    territory: string;
    distributorName: string;
  };
  todayLabel: string;
  assignedRetailersCount: number;
  ordersTodayCount: number;
  pendingOrdersCount: number;
  invoicedOrdersCount: number;
  recentOrders: SalesmanOrderDto[];
  recentRetailers: SalesmanHomeRetailerDto[];
}

export interface SalesmanNewOrderFormData {
  distributorName: string;
  retailers: SalesmanNewOrderRetailerDto[];
  catalog: SalesmanCatalogItemDto[];
}

export interface CreateSalesmanRetailerOrderInput {
  retailerId: string;
  items: Array<{
    variantId: string;
    quantity: number;
  }>;
  note?: string;
}

function mapRetailerOrderStatusToUi(
  status: RetailerOrderStatus
): SalesmanOrderStatus {
  switch (status) {
    case "NEW":
      return "New";
    case "PARTLY_INVOICED":
      return "Partly Invoiced";
    case "INVOICED":
      return "Invoiced";
    case "CANCELLED":
      return "Cancelled";
  }
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDateLabel(date: Date, now: Date): string {
  if (isSameCalendarDay(date, now)) {
    return "Today";
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameCalendarDay(date, yesterday)) {
    return "Yesterday";
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatPackSize(params: {
  sizeValue: Prisma.Decimal | number | null;
  sizeUnit: string | null;
  caseFactor: number;
  baseUnit: string;
}): string {
  const { sizeValue, sizeUnit, caseFactor, baseUnit } = params;
  const sizePart =
    sizeValue !== null && sizeUnit
      ? `${Number(sizeValue)}${sizeUnit}`
      : baseUnit;
  if (caseFactor > 1) {
    return `${sizePart} × ${caseFactor}`;
  }
  return `${sizePart} (1 ${baseUnit})`;
}

async function resolveSponsoringCompanyForDistributor(organizationId: string) {
  const [distributorOrg, connections] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true, type: true, status: true },
    }),
    prisma.companyDistributorConnection.findMany({
      where: {
        distributorId: organizationId,
        status: "ACTIVE",
        company: {
          type: "COMPANY",
          status: "ACTIVE",
        },
      },
      select: {
        companyId: true,
      },
    }),
  ]);

  if (
    !distributorOrg ||
    distributorOrg.type !== "DISTRIBUTOR" ||
    distributorOrg.status !== "ACTIVE"
  ) {
    throw new Error("Active distributor organization was not found.");
  }

  if (connections.length !== 1) {
    throw new Error(
      "Distributor must have an active sponsoring company connection."
    );
  }

  return {
    distributorName: distributorOrg.name,
    companyId: connections[0].companyId,
  };
}

const orderWithRelationsInclude = {
  retailer: {
    select: {
      id: true,
      code: true,
      name: true,
      area: true,
    },
  },
  lines: {
    include: {
      variant: {
        select: {
          id: true,
          skuCode: true,
          variantName: true,
          sizeValue: true,
          sizeUnit: true,
          baseUnit: true,
          product: {
            select: {
              name: true,
            },
          },
          units: {
            select: {
              unitName: true,
              factorToBase: true,
            },
            orderBy: { factorToBase: "desc" as const },
          },
        },
      },
    },
  },
  invoices: {
    where: {
      status: { not: "CANCELLED" as const },
    },
    select: {
      invoiceDate: true,
    },
    orderBy: { invoiceDate: "desc" as const },
    take: 1,
  },
} satisfies Prisma.RetailerOrderInclude;

type RetailerOrderWithRelations = Prisma.RetailerOrderGetPayload<{
  include: typeof orderWithRelationsInclude;
}>;

function mapRetailerOrderToDto(
  order: RetailerOrderWithRelations,
  now: Date
): SalesmanOrderDto {
  const uiStatus = mapRetailerOrderStatusToUi(order.status);
  const createdAt = order.createdAt;
  const latestInvoice = order.invoices[0] ?? null;

  const items: SalesmanOrderLineDto[] = order.lines.map((line) => {
    const orderUnit = line.variant.units[0] ?? null;
    const caseFactor = orderUnit ? Number(orderUnit.factorToBase) : 1;
    const unitLabel = orderUnit ? `${orderUnit.unitName}s` : "Cases";
    const orderedCases = Number(line.orderedCases);
    const orderedBaseQty = Number(line.orderedBaseQty);
    const invoicedBaseQty = Number(line.invoicedBaseQty);

    const hasInvoicedProgress =
      invoicedBaseQty > 0 ||
      order.status === "PARTLY_INVOICED" ||
      order.status === "INVOICED";

    const invoicedCases = hasInvoicedProgress
      ? Number((invoicedBaseQty / (caseFactor > 0 ? caseFactor : 1)).toFixed(2))
      : null;

    const productDisplayName =
      line.variant.variantName &&
      line.variant.variantName !== line.variant.product.name
        ? `${line.variant.product.name} ${line.variant.variantName}`
        : line.variant.product.name;

    return {
      id: line.id,
      productId: line.variantId,
      sku: line.variant.skuCode,
      productName: productDisplayName,
      packSize: formatPackSize({
        sizeValue: line.variant.sizeValue,
        sizeUnit: line.variant.sizeUnit,
        caseFactor,
        baseUnit: line.variant.baseUnit,
      }),
      unit: unitLabel,
      orderedQty: orderedCases,
      orderedBaseQty,
      invoicedQty: invoicedCases,
      invoicedBaseQty,
    };
  });

  return {
    id: order.id,
    orderRef: order.orderNumber,
    retailerId: order.retailer.id,
    retailerName: order.retailer.name,
    retailerCode: order.retailer.code,
    area: order.retailer.area,
    submittedDateLabel: formatDateLabel(createdAt, now),
    submittedTimeLabel: formatTimeLabel(createdAt),
    isToday: isSameCalendarDay(createdAt, now),
    status: uiStatus,
    rawStatus: order.status,
    totalCases: Number(order.totalCases),
    note: order.notes ?? undefined,
    invoicedDateLabel: latestInvoice
      ? formatDateLabel(latestInvoice.invoiceDate, now)
      : undefined,
    items,
  };
}

export async function listSalesmanOrders(
  userId: string,
  organizationId: string,
  filters?: {
    search?: string;
    status?: "All" | SalesmanOrderStatus;
  }
): Promise<SalesmanOrderDto[]> {
  const orders = await prisma.retailerOrder.findMany({
    where: {
      organizationId,
      salesmanId: userId,
    },
    include: orderWithRelationsInclude,
    orderBy: [{ createdAt: "desc" }],
  });

  const now = new Date();
  let mapped = orders.map((order) => mapRetailerOrderToDto(order, now));

  if (filters?.status && filters.status !== "All") {
    mapped = mapped.filter((o) => o.status === filters.status);
  }

  if (filters?.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    mapped = mapped.filter(
      (o) =>
        o.orderRef.toLowerCase().includes(q) ||
        o.retailerName.toLowerCase().includes(q) ||
        o.area.toLowerCase().includes(q) ||
        o.retailerCode.toLowerCase().includes(q)
    );
  }

  return mapped;
}

export async function getSalesmanOrderDetails(
  userId: string,
  organizationId: string,
  orderId: string
): Promise<SalesmanOrderDto | null> {
  const order = await prisma.retailerOrder.findFirst({
    where: {
      id: orderId,
      organizationId,
      salesmanId: userId,
    },
    include: orderWithRelationsInclude,
  });

  if (!order) {
    return null;
  }

  return mapRetailerOrderToDto(order, new Date());
}

export async function getSalesmanHomeData(
  authUser: AuthUserProfile
): Promise<SalesmanHomeData> {
  if (!authUser.organizationId || authUser.role !== "SALESMAN") {
    throw new Error("Unauthorized salesman context.");
  }

  const organizationId = authUser.organizationId;
  const now = new Date();

  const [portalProfile, orders, assignedRetailers] = await Promise.all([
    getSalesmanPortalProfile(authUser),
    listSalesmanOrders(authUser.id, organizationId),
    prisma.retailer.findMany({
      where: {
        organizationId,
        assignedSalesmanId: authUser.id,
        status: "ACTIVE",
      },
      select: {
        id: true,
        code: true,
        name: true,
        area: true,
        phone: true,
        assignedAt: true,
        updatedAt: true,
      },
      orderBy: [{ updatedAt: "desc" }],
    }),
  ]);

  const ordersTodayCount = orders.filter((o) => o.isToday).length;
  const pendingOrdersCount = orders.filter(
    (o) => o.status === "New" || o.status === "Partly Invoiced"
  ).length;
  const invoicedOrdersCount = orders.filter(
    (o) => o.status === "Invoiced"
  ).length;

  const recentRetailers: SalesmanHomeRetailerDto[] = assignedRetailers
    .slice(0, 3)
    .map((r) => {
      const refDate = r.assignedAt ?? r.updatedAt;
      return {
        id: r.id,
        code: r.code,
        shopName: r.name,
        area: r.area,
        phone: r.phone,
        lastVisitedLabel: `Assigned ${formatDateLabel(refDate, now)}`,
      };
    });

  return {
    profile: {
      name: portalProfile.name,
      employeeCode: portalProfile.salesmanCode,
      territory: portalProfile.assignedBeat,
      distributorName: portalProfile.distributorName,
    },
    todayLabel: now.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    assignedRetailersCount: assignedRetailers.length,
    ordersTodayCount,
    pendingOrdersCount,
    invoicedOrdersCount,
    recentOrders: orders.slice(0, 3),
    recentRetailers,
  };
}

export async function getSalesmanNewOrderFormData(
  userId: string,
  organizationId: string
): Promise<SalesmanNewOrderFormData> {
  const { distributorName, companyId } =
    await resolveSponsoringCompanyForDistributor(organizationId);

  const [retailers, companyVariants] = await Promise.all([
    prisma.retailer.findMany({
      where: {
        organizationId,
        assignedSalesmanId: userId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        code: true,
        name: true,
        area: true,
        phone: true,
      },
      orderBy: [{ name: "asc" }],
    }),
    prisma.productVariant.findMany({
      where: {
        organizationId: companyId,
        status: "ACTIVE",
        product: {
          organizationId: companyId,
          status: "ACTIVE",
        },
      },
      include: {
        product: {
          select: {
            name: true,
            category: {
              select: { name: true },
            },
          },
        },
        units: {
          orderBy: { factorToBase: "desc" },
        },
      },
      orderBy: [{ variantName: "asc" }],
    }),
  ]);

  return {
    distributorName,
    retailers: retailers.map((r) => ({
      id: r.id,
      code: r.code,
      shopName: r.name,
      area: r.area,
      phone: r.phone,
    })),
    catalog: companyVariants.map((v) => {
      const orderUnit = v.units[0] ?? null;
      const caseFactor = orderUnit ? Number(orderUnit.factorToBase) : 1;
      const unitLabel = orderUnit ? `${orderUnit.unitName}s` : "Cases";

      return {
        id: v.id,
        sku: v.skuCode,
        name: v.product.name,
        variant: v.variantName,
        category: v.product.category?.name ?? "General",
        packSize: formatPackSize({
          sizeValue: v.sizeValue,
          sizeUnit: v.sizeUnit,
          caseFactor,
          baseUnit: v.baseUnit,
        }),
        unit: unitLabel,
        unitsPerCase: caseFactor,
      };
    }),
  };
}

async function generateRetailerOrderNumber(
  tx: Prisma.TransactionClient,
  organizationId: string
): Promise<string> {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const datePart = `${y}${m}${d}`;

  for (let attempt = 0; attempt < 5; attempt++) {
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `ORD-${datePart}-${rand}`;
    const existing = await tx.retailerOrder.findUnique({
      where: {
        organizationId_orderNumber: {
          organizationId,
          orderNumber: candidate,
        },
      },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
  }

  return `ORD-${datePart}-${Date.now().toString().slice(-6)}`;
}

export async function createSalesmanRetailerOrder(params: {
  actorUserId: string;
  organizationId: string;
  input: CreateSalesmanRetailerOrderInput;
}): Promise<SalesmanOrderDto> {
  const { actorUserId, organizationId, input } = params;

  const retailerId = input.retailerId?.trim();
  if (!retailerId) {
    throw new Error("Please select a retailer.");
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error("Please add at least one product line.");
  }

  const qtyByCompanyVariant = new Map<string, number>();
  for (const item of input.items) {
    const variantId = item.variantId?.trim();
    const qty = Number(item.quantity);
    if (!variantId) {
      throw new Error("Invalid product selection.");
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) {
      throw new Error("Order line quantities must be whole numbers between 1 and 999.");
    }
    qtyByCompanyVariant.set(
      variantId,
      Math.min(999, (qtyByCompanyVariant.get(variantId) ?? 0) + qty)
    );
  }

  const salesman = await prisma.user.findUnique({
    where: { id: actorUserId },
    select: { id: true, role: true, status: true, organizationId: true },
  });

  if (
    !salesman ||
    salesman.role !== "SALESMAN" ||
    salesman.status !== "ACTIVE" ||
    salesman.organizationId !== organizationId
  ) {
    throw new Error("Active salesman account required.");
  }

  const retailer = await prisma.retailer.findFirst({
    where: {
      id: retailerId,
      organizationId,
    },
    select: {
      id: true,
      name: true,
      code: true,
      status: true,
      assignedSalesmanId: true,
      beatId: true,
    },
  });

  if (!retailer) {
    throw new Error("Selected retailer was not found in your distributor organization.");
  }

  if (retailer.status !== "ACTIVE") {
    throw new Error("Selected retailer is inactive and cannot receive new orders.");
  }

  if (retailer.assignedSalesmanId !== actorUserId) {
    throw new Error("You can only book orders for retailers assigned to you.");
  }

  const { companyId } =
    await resolveSponsoringCompanyForDistributor(organizationId);

  const companyVariantIds = Array.from(qtyByCompanyVariant.keys());
  const companyVariants = await prisma.productVariant.findMany({
    where: {
      id: { in: companyVariantIds },
      organizationId: companyId,
      status: "ACTIVE",
      product: {
        organizationId: companyId,
        status: "ACTIVE",
      },
    },
    include: {
      units: {
        orderBy: { factorToBase: "desc" },
      },
    },
  });

  if (companyVariants.length !== companyVariantIds.length) {
    throw new Error(
      "One or more selected products are inactive or unavailable in your sponsoring company catalog."
    );
  }

  const variantById = new Map(companyVariants.map((v) => [v.id, v]));
  const note = input.note?.trim() || null;

  const createdOrder = await prisma.$transaction(async (tx) => {
    const orderNumber = await generateRetailerOrderNumber(tx, organizationId);

    let totalCases = 0;
    let estimatedAmountNpr = 0;
    const lineCreates: Array<{
      variantId: string;
      orderedCases: number;
      orderedBaseQty: number;
      invoicedBaseQty: number;
      unitPriceNpr: number;
    }> = [];

    for (const companyVariantId of companyVariantIds) {
      const companyVariant = variantById.get(companyVariantId)!;
      const orderedCases = qtyByCompanyVariant.get(companyVariantId)!;
      const orderUnit = companyVariant.units[0] ?? null;
      const factorToBase = orderUnit ? Number(orderUnit.factorToBase) : 1;
      const orderedBaseQty = orderedCases * factorToBase;
      const unitTradeBase = Number(
        companyVariant.tradePrice ?? companyVariant.mrp ?? 0
      );
      const unitPriceNpr = Number((unitTradeBase * factorToBase).toFixed(2));
      const lineTotalNpr = Number((orderedCases * unitPriceNpr).toFixed(2));

      totalCases += orderedCases;
      estimatedAmountNpr += lineTotalNpr;

      const { distVariantId } = await ensureDistributorCatalogMapping(tx, {
        distributorId: organizationId,
        companyId,
        companyVariantId,
      });

      lineCreates.push({
        variantId: distVariantId,
        orderedCases,
        orderedBaseQty,
        invoicedBaseQty: 0,
        unitPriceNpr,
      });
    }

    return tx.retailerOrder.create({
      data: {
        organizationId,
        orderNumber,
        retailerId: retailer.id,
        salesmanId: actorUserId,
        beatId: retailer.beatId,
        orderDate: nepalTodayDate(),
        status: "NEW",
        totalCases,
        estimatedAmountNpr: Number(estimatedAmountNpr.toFixed(2)),
        notes: note,
        lines: {
          create: lineCreates,
        },
      },
      include: orderWithRelationsInclude,
    });
  },
  { timeout: 20000 }
  );

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: "RETAILER_ORDER_CREATED",
    entityType: "RetailerOrder",
    entityId: createdOrder.id,
    metadata: {
      summary: `Salesman created retailer order ${createdOrder.orderNumber} for ${retailer.name} (${retailer.code})`,
      orderNumber: createdOrder.orderNumber,
      retailerId: retailer.id,
      lineCount: createdOrder.lines.length,
      totalCases: Number(createdOrder.totalCases),
      estimatedAmountNpr: Number(createdOrder.estimatedAmountNpr),
    },
  });

  await notifyOrganizationRoles({
    organizationId,
    roles: ["DISTRIBUTOR_ADMIN"],
    type: "ORDER_STATUS",
    title: "New retailer order",
    message: `${retailer.name} booked order ${createdOrder.orderNumber} with ${Number(
      createdOrder.totalCases
    )} cases.`,
    entityType: "RetailerOrder",
    entityId: createdOrder.id,
  });

  return mapRetailerOrderToDto(createdOrder, new Date());
}
