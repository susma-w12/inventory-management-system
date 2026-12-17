import { getCompanyOperationalSettings } from "@/lib/company-admin/settings";
import { prisma } from "@/lib/prisma";
import type {
  DistributorPerformance,
  ExpiryRiskItem,
  SalesComparisonData,
} from "@/types";

export interface CompanyDashboardNodePoint {
  id: string;
  name: string;
  shortName: string;
  value: number;
  cases: string;
  color: string;
}

export interface CompanyInTransitAgingRow {
  id: string;
  route: string;
  date: string;
  days: number;
  status: "delayed" | "normal";
}

export interface CompanyActionRequiredRow {
  product: string;
  location: string;
  type: "expiry" | "low_stock";
  qty: string;
  badgeText: string;
}

export interface CompanyAdminDashboardData {
  totalNetworkUnits: number;
  totalStockValueNpr: number;
  activeTransfersCount: number;
  delayedTransfersCount: number;
  pendingReceiptsCount: number;
  discrepancyReceiptsCount: number;
  inventoryAlertsCount: number;
  lowStockAlertsCount: number;
  expiringAlertsCount: number;
  salesComparison: SalesComparisonData[];
  nodeDistribution: CompanyDashboardNodePoint[];
  inTransitAging: CompanyInTransitAgingRow[];
  actionRequired: CompanyActionRequiredRow[];
}

function resolveCaseFactor(
  units: Array<{ unitName: string; factorToBase: number }>,
): { caseUnit: string; caseFactor: number } {
  const caseUnit = units.find((u) =>
    u.unitName.toLowerCase().includes("case"),
  );
  if (caseUnit && caseUnit.factorToBase > 0) {
    return { caseUnit: caseUnit.unitName, caseFactor: caseUnit.factorToBase };
  }
  const multi = units.find((u) => u.factorToBase > 1);
  if (multi) {
    return { caseUnit: multi.unitName, caseFactor: multi.factorToBase };
  }
  return { caseUnit: "Case", caseFactor: 1 };
}

export async function getCompanyAdminDashboardData(
  organizationId: string,
): Promise<CompanyAdminDashboardData> {
  const now = new Date();
  const sixMonthsAgo = new Date(now);
  sixMonthsAgo.setUTCMonth(now.getUTCMonth() - 5);
  sixMonthsAgo.setUTCDate(1);
  sixMonthsAgo.setUTCHours(0, 0, 0, 0);

  const [
    opSettings,
    connections,
    companyBalances,
    activeTransfers,
    dispatches,
    companyPos,
  ] = await Promise.all([
    getCompanyOperationalSettings(organizationId),
    prisma.companyDistributorConnection.findMany({
      where: { companyId: organizationId, status: "ACTIVE" },
      select: { distributorId: true },
    }),
    prisma.inventoryBalance.findMany({
      where: {
        organizationId,
        warehouse: { status: "ACTIVE" },
      },
      include: {
        warehouse: { select: { name: true, type: true } },
        batch: { select: { expiryDate: true } },
        variant: {
          select: {
            variantName: true,
            baseUnit: true,
            tradePrice: true,
            mrp: true,
            product: { select: { name: true } },
            units: { select: { unitName: true, factorToBase: true } },
          },
        },
      },
    }),
    prisma.stockTransfer.findMany({
      where: { organizationId, status: "IN_TRANSIT" },
      orderBy: { transferDate: "asc" },
      take: 10,
      include: {
        fromWarehouse: { select: { name: true } },
        toWarehouse: { select: { name: true } },
      },
    }),
    prisma.dispatch.findMany({
      where: {
        senderOrganizationId: organizationId,
        status: {
          in: ["IN_TRANSIT", "PARTIALLY_RECEIVED", "COMPLETED_WITH_DISCREPANCY"],
        },
      },
      select: { status: true },
    }),
    prisma.purchaseOrder.findMany({
      where: {
        sellerOrganizationId: organizationId,
        requestedDate: { gte: sixMonthsAgo },
        status: { notIn: ["REJECTED", "CANCELLED"] },
      },
      orderBy: [{ requestedDate: "desc" }, { createdAt: "desc" }],
      take: 500,
      include: {
        lines: { select: { orderedCases: true } },
      },
    }),
  ]);

  const distributorIds = connections.map((c) => c.distributorId);

  const [distributorBalances, distributorInvoices] =
    distributorIds.length > 0
      ? await Promise.all([
          prisma.inventoryBalance.findMany({
            where: {
              organizationId: { in: distributorIds },
              warehouse: { type: "DISTRIBUTOR_GODOWN", status: "ACTIVE" },
            },
            include: {
              variant: {
                select: {
                  tradePrice: true,
                  mrp: true,
                  units: { select: { unitName: true, factorToBase: true } },
                },
              },
            },
          }),
          prisma.invoice.findMany({
            where: {
              organizationId: { in: distributorIds },
              status: "CONFIRMED",
              invoiceDate: { gte: sixMonthsAgo },
            },
            orderBy: [{ invoiceDate: "desc" }, { createdAt: "desc" }],
            take: 500,
            include: {
              lines: { select: { cases: true } },
            },
          }),
        ])
      : [[], []];

  // Dispatches that are still on the road to a distributor. They belong in
  // the in-transit aging table next to internal stock transfers.
  const inTransitDispatchStatuses = [
    "IN_TRANSIT",
    "PARTIALLY_RECEIVED",
  ] as const;
  const [inTransitDispatchCount, inTransitDispatchRows] = await Promise.all([
    prisma.dispatch.count({
      where: {
        senderOrganizationId: organizationId,
        status: { in: [...inTransitDispatchStatuses] },
      },
    }),
    prisma.dispatch.findMany({
      where: {
        senderOrganizationId: organizationId,
        status: { in: [...inTransitDispatchStatuses] },
      },
      orderBy: { dispatchDate: "asc" },
      take: 10,
      select: {
        id: true,
        challanNumber: true,
        dispatchDate: true,
        fromWarehouse: { select: { name: true } },
        receiverOrganization: { select: { name: true } },
      },
    }),
  ]);

  // 1. Node Distribution & Network Stock Totals
  let centralValue = 0;
  let centralCases = 0;
  let depotValue = 0;
  let depotCases = 0;
  let totalNetworkUnits = 0;
  let lowStockAlertsCount = 0;
  let expiringAlertsCount = 0;
  const actionRequired: CompanyActionRequiredRow[] = [];

  for (const bal of companyBalances) {
    // In-transit stock is held by dispatches, not by an on-hand node.
    // Counting it here double-counts network stock and raises false
    // low-stock alerts for the system in-transit warehouse.
    if (bal.warehouse.type === "IN_TRANSIT") {
      continue;
    }

    const avail = Math.max(0, Number(bal.quantityBase) - Number(bal.reservedBase));
    totalNetworkUnits += avail;
    const { caseFactor } = resolveCaseFactor(bal.variant.units);
    const cases = caseFactor > 0 ? Math.floor(avail / caseFactor) : 0;
    const unitPrice = Number(bal.variant.tradePrice ?? bal.variant.mrp ?? 0);
    const val = avail * unitPrice;

    if (bal.warehouse.type === "CENTRAL_WAREHOUSE") {
      centralValue += val;
      centralCases += cases;
    } else if (bal.warehouse.type === "DEPOT") {
      depotValue += val;
      depotCases += cases;
    }

    const label =
      bal.variant.variantName &&
      bal.variant.variantName !== bal.variant.product.name
        ? `${bal.variant.product.name} ${bal.variant.variantName}`
        : bal.variant.product.name;

    const daysToExp = bal.batch?.expiryDate
      ? Math.ceil(
          (bal.batch.expiryDate.getTime() - now.getTime()) /
            (1000 * 60 * 60 * 24),
        )
      : null;

    if (daysToExp !== null && daysToExp <= opSettings.expiryWarningDays && avail > 0) {
      expiringAlertsCount += 1;
      if (actionRequired.length < 6) {
        actionRequired.push({
          product: label,
          location: bal.warehouse.name,
          type: "expiry",
          qty: `${cases} Cases (${Math.round(avail)} ${bal.variant.baseUnit})`,
          badgeText: "Expiry Risk",
        });
      }
    } else if (cases <= (bal.reorderLevelCases ?? opSettings.lowStockThresholdCases)) {
      lowStockAlertsCount += 1;
      if (actionRequired.length < 6) {
        actionRequired.push({
          product: label,
          location: bal.warehouse.name,
          type: "low_stock",
          qty: `${cases} Cases (${Math.round(avail)} ${bal.variant.baseUnit})`,
          badgeText: "Low Stock",
        });
      }
    }
  }

  let distValue = 0;
  let distCases = 0;
  for (const bal of distributorBalances) {
    const avail = Math.max(0, Number(bal.quantityBase) - Number(bal.reservedBase));
    totalNetworkUnits += avail;
    const { caseFactor } = resolveCaseFactor(bal.variant.units);
    const cases = caseFactor > 0 ? Math.floor(avail / caseFactor) : 0;
    const unitPrice = Number(bal.variant.tradePrice ?? bal.variant.mrp ?? 0);
    distValue += avail * unitPrice;
    distCases += cases;
  }

  const totalStockValueNpr = Math.round(centralValue + depotValue + distValue);

  const nodeDistribution: CompanyDashboardNodePoint[] = [
    {
      id: "central",
      name: "Central Warehouse",
      shortName: "Central Godown",
      value: Math.round(centralValue),
      cases: `${centralCases.toLocaleString()} Cases`,
      color: "#162B4C",
    },
    {
      id: "depots",
      name: "Regional Depots",
      shortName: "Regional Depots",
      value: Math.round(depotValue),
      cases: `${depotCases.toLocaleString()} Cases`,
      color: "#22A2EA",
    },
    {
      id: "distributors",
      name: "Distributor Warehouses",
      shortName: "Distributors",
      value: Math.round(distValue),
      cases: `${distCases.toLocaleString()} Cases`,
      color: "#6366F1",
    },
  ];

  // 2. In-Transit Aging (internal stock transfers + dispatches on the road)
  const transferAgingRows: CompanyInTransitAgingRow[] = activeTransfers.map(
    (t) => {
      const days = Math.max(
        0,
        Math.floor(
          (now.getTime() - t.transferDate.getTime()) / (1000 * 60 * 60 * 24),
        ),
      );
      return {
        id: t.transferNumber,
        route: `${t.fromWarehouse.name} → ${t.toWarehouse.name}`,
        date: t.transferDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        }),
        days,
        status: days > opSettings.transferAgingDays ? "delayed" : "normal",
      };
    },
  );

  const dispatchAgingRows: CompanyInTransitAgingRow[] = inTransitDispatchRows.map(
    (d) => {
      const days = Math.max(
        0,
        Math.floor(
          (now.getTime() - d.dispatchDate.getTime()) / (1000 * 60 * 60 * 24),
        ),
      );
      return {
        id: d.challanNumber,
        route: `${d.fromWarehouse.name} → ${d.receiverOrganization.name}`,
        date: d.dispatchDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        }),
        days,
        status: days > opSettings.transferAgingDays ? "delayed" : "normal",
      };
    },
  );

  const inTransitAging: CompanyInTransitAgingRow[] = [
    ...transferAgingRows,
    ...dispatchAgingRows,
  ].sort((a, b) => b.days - a.days);

  // 3. Monthly Primary vs Secondary Sales Comparison (6 months)
  const salesComparison: SalesComparisonData[] = [];
  for (let m = 5; m >= 0; m--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - m, 1));
    const year = d.getUTCFullYear();
    const monthIdx = d.getUTCMonth();
    const period = d.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });

    const monthPos = companyPos.filter(
      (po) =>
        po.requestedDate.getUTCFullYear() === year &&
        po.requestedDate.getUTCMonth() === monthIdx,
    );
    const monthInvs = distributorInvoices.filter(
      (inv) =>
        inv.invoiceDate.getUTCFullYear() === year &&
        inv.invoiceDate.getUTCMonth() === monthIdx,
    );

    const primaryValue = Math.round(
      monthPos.reduce((s, po) => s + Number(po.totalAmountNpr), 0),
    );
    const primaryCases = monthPos.reduce(
      (s, po) =>
        s + po.lines.reduce((ls, l) => ls + Number(l.orderedCases), 0),
      0,
    );
    const secondaryValue = Math.round(
      monthInvs.reduce((s, inv) => s + Number(inv.totalAmountNpr), 0),
    );
    const secondaryCases = monthInvs.reduce(
      (s, inv) => s + inv.lines.reduce((ls, l) => ls + Number(l.cases), 0),
      0,
    );
    const varianceRate =
      primaryValue > 0
        ? Math.round(((secondaryValue - primaryValue) / primaryValue) * 100)
        : 0;

    salesComparison.push({
      period,
      primaryValue,
      secondaryValue,
      primaryCases,
      secondaryCases,
      varianceRate,
    });
  }

  const pendingReceiptsCount = dispatches.filter(
    (d) => d.status === "IN_TRANSIT" || d.status === "PARTIALLY_RECEIVED",
  ).length;
  const discrepancyReceiptsCount = dispatches.filter(
    (d) => d.status === "COMPLETED_WITH_DISCREPANCY",
  ).length;

  return {
    totalNetworkUnits: Math.round(totalNetworkUnits),
    totalStockValueNpr,
    activeTransfersCount: activeTransfers.length + inTransitDispatchCount,
    delayedTransfersCount: inTransitAging.filter(
      (r) => r.days > opSettings.transferAgingDays,
    ).length,
    pendingReceiptsCount,
    discrepancyReceiptsCount,
    inventoryAlertsCount: lowStockAlertsCount + expiringAlertsCount,
    lowStockAlertsCount,
    expiringAlertsCount,
    salesComparison,
    nodeDistribution,
    inTransitAging,
    actionRequired,
  };
}

export async function getCompanyAdminReportsData(organizationId: string): Promise<{
  distributorPerformance: DistributorPerformance[];
  expiryRiskItems: ExpiryRiskItem[];
}> {
  const now = new Date();
  const [opSettings, connections, companyBalances] = await Promise.all([
    getCompanyOperationalSettings(organizationId),
    prisma.companyDistributorConnection.findMany({
      where: { companyId: organizationId, status: "ACTIVE" },
      include: {
        distributor: {
          select: {
            id: true,
            name: true,
            code: true,
            city: true,
            panVat: true,
          },
        },
      },
    }),
    prisma.inventoryBalance.findMany({
      where: {
        organizationId,
        quantityBase: { gt: 0 },
        batchId: { not: null },
        warehouse: { status: "ACTIVE" },
      },
      include: {
        warehouse: { select: { name: true } },
        batch: {
          select: {
            id: true,
            batchCode: true,
            mfgDate: true,
            expiryDate: true,
          },
        },
        variant: {
          select: {
            id: true,
            skuCode: true,
            variantName: true,
            baseUnit: true,
            tradePrice: true,
            mrp: true,
            product: { select: { name: true } },
            units: { select: { unitName: true, factorToBase: true } },
          },
        },
      },
    }),
  ]);

  const distIds = connections.map((c) => c.distributorId);

  const [pos, invoices, distBalances] =
    distIds.length > 0
      ? await Promise.all([
          prisma.purchaseOrder.findMany({
            where: {
              sellerOrganizationId: organizationId,
              buyerOrganizationId: { in: distIds },
              status: { notIn: ["REJECTED", "CANCELLED"] },
            },
            include: {
              lines: { select: { orderedCases: true } },
            },
          }),
          prisma.invoice.findMany({
            where: {
              organizationId: { in: distIds },
              status: "CONFIRMED",
            },
            include: {
              lines: { select: { cases: true } },
            },
          }),
          prisma.inventoryBalance.findMany({
            where: {
              organizationId: { in: distIds },
              warehouse: { type: "DISTRIBUTOR_GODOWN", status: "ACTIVE" },
            },
            include: {
              variant: {
                select: {
                  units: { select: { unitName: true, factorToBase: true } },
                },
              },
            },
          }),
        ])
      : [[], [], []];

  const distributorPerformance: DistributorPerformance[] = connections.map(
    (conn) => {
      const dist = conn.distributor;
      const distPos = pos.filter((p) => p.buyerOrganizationId === dist.id);
      const distInvs = invoices.filter((i) => i.organizationId === dist.id);
      const distBals = distBalances.filter((b) => b.organizationId === dist.id);

      const primaryValueNPR = Math.round(
        distPos.reduce((s, p) => s + Number(p.totalAmountNpr), 0),
      );
      const primaryCases = Math.round(
        distPos.reduce(
          (s, p) => s + p.lines.reduce((ls, l) => ls + Number(l.orderedCases), 0),
          0,
        ),
      );
      const secondaryValueNPR = Math.round(
        distInvs.reduce((s, i) => s + Number(i.totalAmountNpr), 0),
      );
      const secondaryCases = Math.round(
        distInvs.reduce(
          (s, i) => s + i.lines.reduce((ls, l) => ls + Number(l.cases), 0),
          0,
        ),
      );
      const inventoryCases = Math.round(
        distBals.reduce((s, b) => {
          const avail = Math.max(0, Number(b.quantityBase) - Number(b.reservedBase));
          const { caseFactor } = resolveCaseFactor(b.variant.units);
          return s + (caseFactor > 0 ? Math.floor(avail / caseFactor) : 0);
        }, 0),
      );

      const sellThroughRate =
        primaryCases > 0
          ? Math.min(100, Math.round((secondaryCases / primaryCases) * 100))
          : secondaryCases > 0
            ? 100
            : 0;
      const avgDailyCases = secondaryCases > 0 ? secondaryCases / 30 : 0;
      const stockCoverDays =
        avgDailyCases > 0 ? Math.round(inventoryCases / avgDailyCases) : 0;

      const healthStatus: DistributorPerformance["healthStatus"] =
        stockCoverDays > 45
          ? "Overstocked"
          : inventoryCases > 0 && stockCoverDays < 7 && secondaryCases > 0
            ? "Understocked"
            : "Healthy";

      return {
        distributorId: dist.id,
        distributorName: dist.name,
        distributorCode: dist.code,
        region: dist.city ?? "Central",
        panVat: dist.panVat ?? "—",
        primaryCases,
        primaryValueNPR,
        secondaryCases,
        secondaryValueNPR,
        inventoryCases,
        sellThroughRate,
        stockCoverDays,
        healthStatus,
      };
    },
  );

  const expiryRiskItems: ExpiryRiskItem[] = companyBalances
    .filter((b) => b.batch !== null)
    .map((b) => {
      const batch = b.batch!;
      const avail = Math.max(0, Number(b.quantityBase) - Number(b.reservedBase));
      const { caseUnit, caseFactor } = resolveCaseFactor(b.variant.units);
      const daysRemaining = Math.ceil(
        (batch.expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
      );
      const unitTradePrice = Number(
        b.variant.tradePrice ?? b.variant.mrp ?? 0,
      );
      const riskLevel: ExpiryRiskItem["riskLevel"] =
        daysRemaining <= opSettings.expiryCriticalDays
          ? "critical"
          : daysRemaining <= opSettings.expiryWarningDays
            ? "warning"
            : "safe";

      return {
        batchId: batch.id,
        batchCode: batch.batchCode,
        variantId: b.variant.id,
        skuCode: b.variant.skuCode,
        productName: b.variant.product.name,
        variantName:
          b.variant.variantName &&
          b.variant.variantName !== b.variant.product.name
            ? `${b.variant.product.name} ${b.variant.variantName}`
            : b.variant.product.name,
        locationName: b.warehouse.name,
        mfgDate: batch.mfgDate.toISOString().slice(0, 10),
        expiryDate: batch.expiryDate.toISOString().slice(0, 10),
        daysRemaining,
        quantityBase: avail,
        caseFactor,
        caseUnit,
        baseUnit: b.variant.baseUnit,
        unitTradePrice,
        totalRiskValueNPR: Math.round(avail * unitTradePrice),
        riskLevel,
      };
    })
    .filter((item) => item.quantityBase > 0 && item.daysRemaining <= 180)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  return {
    distributorPerformance,
    expiryRiskItems,
  };
}
