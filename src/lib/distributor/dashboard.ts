import { prisma } from "@/lib/prisma";
import { listDistributorRetailerOrders } from "@/lib/distributor/retailer-orders";
import { listDistributorSalesData } from "@/lib/distributor/sales";
import type {
  DistributorGodownStockItem,
  DistributorPrimaryOrderView,
  DistributorReceipt,
  FieldRetailerOrder,
  Retailer as UiRetailer,
  SecondaryInvoice,
} from "@/types";

export interface DistributorDailyTrendPoint {
  date: string;
  secondarySalesNPR: number;
  replenishmentNPR: number;
  casesSold: number;
  casesOrdered: number;
}

export interface DistributorDashboardData {
  organizationName: string;
  organizationCode: string;
  warehouseNames: string;
  invoices: SecondaryInvoice[];
  salesOrders: FieldRetailerOrder[];
  stock: DistributorGodownStockItem[];
  receipts: DistributorReceipt[];
  purchaseOrders: DistributorPrimaryOrderView[];
  topRetailers: UiRetailer[];
  trendData: DistributorDailyTrendPoint[];
}

function resolveCaseFactor(
  units: Array<{ unitName: string; factorToBase: number }>,
): { caseUnitName: string; caseFactor: number } {
  const caseUnit = units.find((u) =>
    u.unitName.toLowerCase().includes("case"),
  );
  if (caseUnit && caseUnit.factorToBase > 0) {
    return { caseUnitName: caseUnit.unitName, caseFactor: caseUnit.factorToBase };
  }
  const multiUnit = units.find((u) => u.factorToBase > 1);
  if (multiUnit) {
    return {
      caseUnitName: multiUnit.unitName,
      caseFactor: multiUnit.factorToBase,
    };
  }
  return { caseUnitName: "Case", caseFactor: 1 };
}

export async function getDistributorDashboardData(
  organizationId: string,
): Promise<DistributorDashboardData> {
  const [
    org,
    warehouses,
    salesData,
    salesOrders,
    balanceRows,
    dispatchRows,
    poRows,
    retailerRows,
  ] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { name: true, code: true },
    }),
    prisma.warehouse.findMany({
      where: {
        organizationId,
        type: "DISTRIBUTOR_GODOWN",
        status: "ACTIVE",
      },
      orderBy: [{ isSystem: "desc" }, { createdAt: "asc" }],
      select: { id: true, name: true, code: true },
    }),
    listDistributorSalesData(organizationId, { invoiceTake: 300 }),
    listDistributorRetailerOrders(organizationId, { take: 100 }),
    prisma.inventoryBalance.findMany({
      where: {
        organizationId,
        warehouse: { type: "DISTRIBUTOR_GODOWN", status: "ACTIVE" },
      },
      include: {
        warehouse: { select: { id: true, name: true, code: true } },
        batch: { select: { batchCode: true, mfgDate: true, expiryDate: true } },
        variant: {
          select: {
            id: true,
            skuCode: true,
            variantName: true,
            baseUnit: true,
            tradePrice: true,
            mrp: true,
            product: {
              select: {
                name: true,
                brand: true,
                category: { select: { name: true } },
              },
            },
            units: {
              select: { unitName: true, factorToBase: true },
            },
          },
        },
      },
    }),
    prisma.dispatch.findMany({
      where: { receiverOrganizationId: organizationId },
      orderBy: [{ dispatchDate: "desc" }, { createdAt: "desc" }],
      take: 25,
      include: {
        fromWarehouse: { select: { name: true, city: true } },
        lines: {
          include: {
            variant: {
              select: {
                skuCode: true,
                variantName: true,
                product: { select: { name: true } },
                units: { select: { unitName: true, factorToBase: true } },
              },
            },
            batch: { select: { batchCode: true } },
          },
        },
      },
    }),
    prisma.purchaseOrder.findMany({
      where: { buyerOrganizationId: organizationId },
      orderBy: [{ requestedDate: "desc" }, { createdAt: "desc" }],
      take: 25,
      include: {
        destinationWarehouse: { select: { name: true, code: true } },
        lines: {
          include: {
            variant: {
              select: {
                skuCode: true,
                variantName: true,
                product: { select: { name: true } },
              },
            },
          },
        },
      },
    }),
    prisma.retailer.findMany({
      where: { organizationId },
      orderBy: [{ orders: { _count: "desc" } }, { name: "asc" }],
      take: 5,
      select: {
        id: true,
        organizationId: true,
        code: true,
        name: true,
        proprietorName: true,
        phone: true,
        area: true,
        address: true,
        landmark: true,
        panVat: true,
        status: true,
        createdAt: true,
        beat: { select: { name: true } },
        _count: { select: { orders: true } },
      },
    }),
  ]);

  const stock: DistributorGodownStockItem[] = balanceRows.map((bal) => {
    const availableBase = Math.max(
      0,
      Number(bal.quantityBase) - Number(bal.reservedBase),
    );
    const { caseUnitName, caseFactor } = resolveCaseFactor(bal.variant.units);
    const cases = caseFactor > 0 ? Math.floor(availableBase / caseFactor) : 0;
    const reorderLevelCases = bal.reorderLevelCases ?? 5;
    const status: DistributorGodownStockItem["status"] =
      cases <= 0
        ? "out_of_stock"
        : cases <= reorderLevelCases
          ? "low_stock"
          : "healthy";

    const unitTrade = Number(bal.variant.tradePrice ?? bal.variant.mrp ?? 0);
    const ratePerCase =
      caseFactor > 1 && unitTrade > 0
        ? Math.round(unitTrade * caseFactor)
        : unitTrade;

    return {
      variantId: bal.variantId,
      skuCode: bal.variant.skuCode,
      variantName:
        bal.variant.variantName &&
        bal.variant.variantName !== bal.variant.product.name
          ? `${bal.variant.product.name} ${bal.variant.variantName}`
          : bal.variant.product.name,
      brand: bal.variant.product.brand,
      category: bal.variant.product.category?.name ?? "General",
      caseUnitName,
      caseFactor,
      baseUnit: bal.variant.baseUnit,
      cases,
      quantityBase: availableBase,
      batchCode: bal.batch?.batchCode ?? "UNBATCHED",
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

  const receipts: DistributorReceipt[] = dispatchRows.map((d) => {
    const items = d.lines.map((l) => {
      const { caseFactor } = resolveCaseFactor(l.variant.units);
      const dispatchedCases =
        caseFactor > 0
          ? Math.round(Number(l.dispatchedBaseQty) / caseFactor)
          : Number(l.dispatchedBaseQty);
      const receivedCases =
        caseFactor > 0
          ? Math.round(Number(l.receivedBaseQty) / caseFactor)
          : Number(l.receivedBaseQty);
      return {
        Variant_ID: l.variantId,
        Variant_Name:
          l.variant.variantName &&
          l.variant.variantName !== l.variant.product.name
            ? `${l.variant.product.name} ${l.variant.variantName}`
            : l.variant.product.name,
        SKU_Code: l.variant.skuCode,
        Batch_Code: l.batch?.batchCode ?? "UNBATCHED",
        Dispatched_Cases: dispatchedCases,
        Received_Cases: receivedCases,
      };
    });

    const mappedStatus: DistributorReceipt["Status"] =
      d.status === "COMPLETED_WITH_DISCREPANCY"
        ? "exception"
        : d.status === "COMPLETED"
          ? "completed"
          : "in_transit";

    return {
      Receipt_ID: d.id,
      Transfer_ID: d.id,
      Reference_No: d.challanNumber,
      From_Location_Name: d.fromWarehouse.name,
      From_City: d.fromWarehouse.city ?? "",
      Dispatched_Date: d.dispatchDate.toISOString().slice(0, 10),
      Received_Date: d.completedAt
        ? d.completedAt.toISOString().slice(0, 10)
        : null,
      Vehicle_No: d.vehicleNo ?? "",
      Driver_Name: d.driverName ?? "",
      Driver_Phone: d.driverPhone ?? "",
      Status: mappedStatus,
      Total_Cases: items.reduce((s, i) => s + i.Dispatched_Cases, 0),
      SKU_Count: items.length,
      Items: items,
    };
  });

  const purchaseOrders: DistributorPrimaryOrderView[] = poRows.map((po) => {
    const mappedStatus: DistributorPrimaryOrderView["status"] =
      po.status === "APPROVED" || po.status === "PARTLY_DISPATCHED"
        ? "approved"
        : po.status === "DISPATCHED"
          ? "dispatched"
          : po.status === "COMPLETED"
            ? "completed"
            : po.status === "REJECTED" || po.status === "CANCELLED"
              ? "rejected"
              : "submitted";

    const items = po.lines.map((l) => ({
      variantId: l.variantId,
      variantName:
        l.variant.variantName &&
        l.variant.variantName !== l.variant.product.name
          ? `${l.variant.product.name} ${l.variant.variantName}`
          : l.variant.product.name,
      skuCode: l.variant.skuCode,
      cases: Number(l.orderedCases),
      unitPriceNPR: Number(l.unitTradePriceNpr),
    }));

    return {
      orderId: po.id,
      orderNumber: po.poNumber,
      orderDate: po.requestedDate.toISOString().slice(0, 10),
      requiredDeliveryDate: po.expectedDate
        ? po.expectedDate.toISOString().slice(0, 10)
        : undefined,
      destinationWarehouse: po.destinationWarehouse
        ? `${po.destinationWarehouse.name} (${po.destinationWarehouse.code})`
        : undefined,
      remarks: po.notes ?? undefined,
      skuCount: items.length,
      totalCases: items.reduce((s, i) => s + i.cases, 0),
      orderValueNPR: Number(po.totalAmountNpr),
      status: mappedStatus,
      items,
    };
  });

  const topRetailers: UiRetailer[] = retailerRows.map((r) => ({
    Retailer_ID: r.id,
    Business_ID: r.organizationId,
    Distributor_ID: r.organizationId,
    Code: r.code,
    Name: r.name,
    Proprietor: r.proprietorName ?? undefined,
    Phone: r.phone,
    Area: r.area,
    Beat: r.beat?.name ?? r.area,
    Address: r.address,
    Landmark: r.landmark ?? undefined,
    PAN_VAT: r.panVat ?? undefined,
    Total_Orders: r._count.orders,
    Status: r.status === "ACTIVE" ? "active" : "inactive",
    Created_At: r.createdAt.toISOString(),
  }));

  // Build 7-day trend from real invoices & purchase orders
  const now = new Date();
  const trendData: DistributorDailyTrendPoint[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setUTCDate(now.getUTCDate() - offset);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });

    const dayInvoices = salesData.invoices.filter(
      (inv) => inv.Invoice_Date === iso,
    );
    const dayPos = purchaseOrders.filter((po) => po.orderDate === iso);

    trendData.push({
      date: label,
      secondarySalesNPR: dayInvoices.reduce(
        (s, inv) => s + inv.Total_Amount_NPR,
        0,
      ),
      replenishmentNPR: dayPos.reduce((s, po) => s + po.orderValueNPR, 0),
      casesSold: dayInvoices.reduce((s, inv) => s + inv.Total_Cases, 0),
      casesOrdered: dayPos.reduce((s, po) => s + po.totalCases, 0),
    });
  }

  return {
    organizationName: org?.name ?? "Distributor Organization",
    organizationCode: org?.code ?? "",
    warehouseNames:
      warehouses.map((w) => w.name).join(" & ") || "Distributor Godown",
    invoices: salesData.invoices,
    salesOrders,
    stock,
    receipts,
    purchaseOrders,
    topRetailers,
    trendData,
  };
}
