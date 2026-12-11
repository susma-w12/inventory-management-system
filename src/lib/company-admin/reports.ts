import { getCompanyOperationalSettings } from "@/lib/company-admin/settings";
import { prisma } from "@/lib/prisma";

export type ReportRange = "mtd" | "30d" | "90d" | "all";

export interface ReportSettingsSnapshot {
  currency: string;
  numberFormat: "en-NP" | "en-US";
  expiryCriticalDays: number;
  expiryWarningDays: number;
  transferAgingDays: number;
  lowStockThresholdCases: number;
}

export interface DistributorPerformanceRow {
  distributorId: string;
  distributorName: string;
  territory: string;
  primaryCases: number;
  primaryValueNPR: number;
  secondaryCases: number;
  secondaryValueNPR: number;
  inventoryCases: number;
  sellThroughRate: number;
  stockCoverDays: number;
  healthStatus: "Healthy" | "Watch" | "Overstocked" | "No Activity";
}

export interface ExpiryRiskRow {
  id: string;
  productName: string;
  sku: string;
  warehouseName: string;
  warehouseType: "COMPANY" | "DISTRIBUTOR";
  batchNumber: string;
  expiryDate: string;
  daysRemaining: number;
  qtyCases: number;
  valueNPR: number;
  riskLevel: "critical" | "warning" | "safe";
}

export interface TransferSlaRow {
  id: string;
  transferNumber: string;
  fromWarehouseName: string;
  toWarehouseName: string;
  transferDate: string;
  completedAt: string | null;
  transitDays: number;
  totalCases: number;
  status: string;
  isAging: boolean;
}

export interface WarehouseValuationRow {
  id: string;
  code: string;
  name: string;
  type: string;
  capacityCases: number | null;
  totalCases: number;
  stockValueNPR: number;
  skuCount: number;
  utilizationPct: number | null;
}

export interface LowStockSkuRow {
  id: string;
  warehouseId: string;
  warehouseName: string;
  productName: string;
  sku: string;
  availableCases: number;
  thresholdCases: number;
  valueNPR: number;
}

export interface CompanyReportsSummary {
  primaryValueNPR: number;
  primaryCases: number;
  secondaryValueNPR: number;
  secondaryCases: number;
  sellThroughRate: number;
  expiryExposureNPR: number;
  criticalBatchCount: number;
  warningBatchCount: number;
  safeBatchCount: number;
  criticalValueNPR: number;
  warningValueNPR: number;
  safeValueNPR: number;
  totalTransfersCount: number;
  inTransitTransferCount: number;
  agingTransferCount: number;
  completedTransferCount: number;
  discrepancyTransferCount: number;
  warehouseStockValueNPR: number;
  totalWarehouseCases: number;
  lowStockSkuCount: number;
  activeWarehouseCount: number;
}

export interface CompanyReportsSnapshot {
  range: ReportRange;
  rangeLabel: string;
  settings: ReportSettingsSnapshot;
  summary: CompanyReportsSummary;
  distributorPerformance: DistributorPerformanceRow[];
  expiryRiskItems: ExpiryRiskRow[];
  transfersSla: TransferSlaRow[];
  warehouseSummaries: WarehouseValuationRow[];
  lowStockItems: LowStockSkuRow[];
}

export function parseReportRange(raw?: string | string[]): ReportRange {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === "mtd" || val === "30d" || val === "90d" || val === "all") {
    return val;
  }
  return "30d";
}

function getRangeBounds(range: ReportRange): { startDate?: Date; label: string } {
  const now = new Date();
  if (range === "mtd") {
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startDate, label: "Month to Date" };
  }
  if (range === "30d") {
    const startDate = new Date(now.getTime() - 30 * 86_400_000);
    return { startDate, label: "Last 30 Days" };
  }
  if (range === "90d") {
    const startDate = new Date(now.getTime() - 90 * 86_400_000);
    return { startDate, label: "Last 90 Days" };
  }
  return { startDate: undefined, label: "All Time" };
}

function resolveCaseFactor(
  units: Array<{ unitName: string; factorToBase: number }>,
): number {
  const caseUnit = units.find((u) => u.unitName.toLowerCase().includes("case"));
  if (caseUnit && caseUnit.factorToBase > 0) return caseUnit.factorToBase;
  const multi = units.find((u) => u.factorToBase > 1);
  if (multi && multi.factorToBase > 0) return multi.factorToBase;
  return 1;
}

function computeHealthStatus(
  primaryCases: number,
  secondaryCases: number,
  sellThroughRate: number,
  stockCoverDays: number,
): DistributorPerformanceRow["healthStatus"] {
  if (primaryCases === 0 && secondaryCases === 0) return "No Activity";
  if (stockCoverDays > 45 || sellThroughRate < 50) return "Overstocked";
  if (sellThroughRate < 75 || stockCoverDays > 30) return "Watch";
  return "Healthy";
}

/**
 * Fetches all Company Admin report datasets scoped to the authenticated company organization.
 * Strictly preserves Retailer Privacy Isolation: only distributor-level invoice aggregates
 * are read, never individual retailer records or PII.
 */
export async function getCompanyReportsSnapshot(
  organizationId: string,
  range: ReportRange = "30d",
): Promise<CompanyReportsSnapshot> {
  const operationalSettings = await getCompanyOperationalSettings(organizationId);
  const { startDate, label: rangeLabel } = getRangeBounds(range);
  const now = new Date();
  const periodDays = range === "mtd"
    ? Math.max(1, now.getDate())
    : range === "30d"
      ? 30
      : range === "90d"
        ? 90
        : 90;

  const [connections, companyWarehouses, companyBalances, transfers] =
    await Promise.all([
      prisma.companyDistributorConnection.findMany({
        where: { companyId: organizationId, status: "ACTIVE" },
        include: {
          distributor: {
            select: { id: true, name: true, city: true, territory: true },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.warehouse.findMany({
        where: {
          organizationId,
          isSystem: false,
          status: "ACTIVE",
        },
        select: {
          id: true,
          code: true,
          name: true,
          type: true,
          capacityCases: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.inventoryBalance.findMany({
        where: {
          organizationId,
          warehouse: { isSystem: false, status: "ACTIVE" },
        },
        include: {
          warehouse: { select: { id: true, name: true, type: true } },
          batch: { select: { batchCode: true, expiryDate: true } },
          variant: {
            select: {
              id: true,
              skuCode: true,
              variantName: true,
              tradePrice: true,
              product: { select: { name: true } },
              units: { select: { unitName: true, factorToBase: true } },
            },
          },
        },
      }),
      prisma.stockTransfer.findMany({
        where: {
          organizationId,
          ...(startDate ? { transferDate: { gte: startDate } } : {}),
        },
        include: {
          fromWarehouse: { select: { name: true } },
          toWarehouse: { select: { name: true } },
          lines: {
            include: {
              variant: {
                select: {
                  units: { select: { unitName: true, factorToBase: true } },
                },
              },
            },
          },
        },
        orderBy: { transferDate: "desc" },
        take: 100,
      }),
    ]);

  const distIds = connections.map((c) => c.distributorId);

  const [pos, distInvoices, distBalances] =
    distIds.length > 0
      ? await Promise.all([
          prisma.purchaseOrder.findMany({
            where: {
              sellerOrganizationId: organizationId,
              buyerOrganizationId: { in: distIds },
              status: { notIn: ["REJECTED", "CANCELLED"] },
              ...(startDate ? { requestedDate: { gte: startDate } } : {}),
            },
            include: {
              lines: { select: { orderedCases: true } },
            },
          }),
          // Privacy-isolated: only aggregate totals and case quantities per distributor
          prisma.invoice.findMany({
            where: {
              organizationId: { in: distIds },
              status: "CONFIRMED",
              ...(startDate ? { invoiceDate: { gte: startDate } } : {}),
            },
            select: {
              organizationId: true,
              totalAmountNpr: true,
              lines: { select: { cases: true } },
            },
          }),
          prisma.inventoryBalance.findMany({
            where: {
              organizationId: { in: distIds },
              warehouse: { type: "DISTRIBUTOR_GODOWN", status: "ACTIVE" },
            },
            include: {
              warehouse: { select: { name: true } },
              batch: { select: { batchCode: true, expiryDate: true } },
              variant: {
                select: {
                  id: true,
                  skuCode: true,
                  variantName: true,
                  tradePrice: true,
                  product: { select: { name: true } },
                  units: { select: { unitName: true, factorToBase: true } },
                },
              },
            },
          }),
        ])
      : [[], [], []];

  // 1. Distributor Performance (Primary vs Secondary)
  const distributorPerformance: DistributorPerformanceRow[] = connections.map(
    (conn) => {
      const dist = conn.distributor;
      const distPos = pos.filter((p) => p.buyerOrganizationId === dist.id);
      const distInvs = distInvoices.filter((i) => i.organizationId === dist.id);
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
          const caseFactor = resolveCaseFactor(b.variant.units);
          return s + (caseFactor > 0 ? Math.floor(avail / caseFactor) : 0);
        }, 0),
      );

      const sellThroughRate =
        primaryCases > 0 ? Math.round((secondaryCases / primaryCases) * 100) : 0;
      const dailyRate = secondaryCases / periodDays;
      const stockCoverDays =
        dailyRate > 0
          ? Math.round(inventoryCases / dailyRate)
          : inventoryCases > 0
            ? 90
            : 0;

      const territory =
        [dist.city, dist.territory].filter(Boolean).join(", ") || "Nepal";

      return {
        distributorId: dist.id,
        distributorName: dist.name,
        territory,
        primaryCases,
        primaryValueNPR,
        secondaryCases,
        secondaryValueNPR,
        inventoryCases,
        sellThroughRate,
        stockCoverDays,
        healthStatus: computeHealthStatus(
          primaryCases,
          secondaryCases,
          sellThroughRate,
          stockCoverDays,
        ),
      };
    },
  );

  const primaryValueNPR = distributorPerformance.reduce(
    (s, d) => s + d.primaryValueNPR,
    0,
  );
  const primaryCases = distributorPerformance.reduce(
    (s, d) => s + d.primaryCases,
    0,
  );
  const secondaryValueNPR = distributorPerformance.reduce(
    (s, d) => s + d.secondaryValueNPR,
    0,
  );
  const secondaryCases = distributorPerformance.reduce(
    (s, d) => s + d.secondaryCases,
    0,
  );
  const sellThroughRate =
    primaryCases > 0 ? Math.round((secondaryCases / primaryCases) * 100) : 0;

  // 2. Expiry Risk across Company Warehouses & Distributor Godowns
  const expiryRiskItems: ExpiryRiskRow[] = [];
  let criticalBatchCount = 0;
  let warningBatchCount = 0;
  let safeBatchCount = 0;
  let criticalValueNPR = 0;
  let warningValueNPR = 0;
  let safeValueNPR = 0;

  const pushExpiryItem = (
    b: (typeof companyBalances)[number] | (typeof distBalances)[number],
    warehouseType: "COMPANY" | "DISTRIBUTOR",
  ) => {
    const avail = Math.max(0, Number(b.quantityBase) - Number(b.reservedBase));
    if (avail <= 0 || !b.batch?.expiryDate) return;

    const caseFactor = resolveCaseFactor(b.variant.units);
    const qtyCases = Math.max(
      1,
      Math.round(caseFactor > 0 ? avail / caseFactor : avail),
    );
    const valueNPR = Math.round(
      (caseFactor > 0 ? avail / caseFactor : avail) *
        Number(b.variant.tradePrice ?? 0),
    );
    const daysRemaining = Math.ceil(
      (b.batch.expiryDate.getTime() - now.getTime()) / 86_400_000,
    );

    let riskLevel: ExpiryRiskRow["riskLevel"] = "safe";
    if (daysRemaining <= operationalSettings.expiryCriticalDays) {
      riskLevel = "critical";
      criticalBatchCount += 1;
      criticalValueNPR += valueNPR;
    } else if (daysRemaining <= operationalSettings.expiryWarningDays) {
      riskLevel = "warning";
      warningBatchCount += 1;
      warningValueNPR += valueNPR;
    } else {
      safeBatchCount += 1;
      safeValueNPR += valueNPR;
    }

    expiryRiskItems.push({
      id: b.id,
      productName: `${b.variant.product.name} (${b.variant.variantName})`,
      sku: b.variant.skuCode,
      warehouseName: b.warehouse.name,
      warehouseType,
      batchNumber: b.batch.batchCode,
      expiryDate: b.batch.expiryDate.toISOString().slice(0, 10),
      daysRemaining,
      qtyCases,
      valueNPR,
      riskLevel,
    });
  };

  for (const b of companyBalances) pushExpiryItem(b, "COMPANY");
  for (const b of distBalances) pushExpiryItem(b, "DISTRIBUTOR");
  expiryRiskItems.sort((a, b) => a.daysRemaining - b.daysRemaining);

  const expiryExposureNPR = criticalValueNPR + warningValueNPR;

  // 3. Transfers & Aging SLA
  const transfersSla: TransferSlaRow[] = transfers.map((t) => {
    const endTime = t.completedAt ? t.completedAt.getTime() : now.getTime();
    const transitDays = Math.max(
      0,
      Math.floor((endTime - t.transferDate.getTime()) / 86_400_000),
    );
    const totalCases = Math.round(
      t.lines.reduce((sum, l) => {
        const factor = resolveCaseFactor(l.variant.units);
        return sum + (factor > 0 ? Number(l.sentBaseQty) / factor : 0);
      }, 0),
    );
    const isActiveTransit = t.status === "IN_TRANSIT" || t.status === "PENDING";
    const isAging =
      isActiveTransit && transitDays >= operationalSettings.transferAgingDays;

    return {
      id: t.id,
      transferNumber: t.transferNumber,
      fromWarehouseName: t.fromWarehouse.name,
      toWarehouseName: t.toWarehouse.name,
      transferDate: t.transferDate.toISOString().slice(0, 10),
      completedAt: t.completedAt ? t.completedAt.toISOString().slice(0, 10) : null,
      transitDays,
      totalCases,
      status: t.status,
      isAging,
    };
  });

  const inTransitTransferCount = transfersSla.filter(
    (t) => t.status === "IN_TRANSIT" || t.status === "PENDING",
  ).length;
  const agingTransferCount = transfersSla.filter((t) => t.isAging).length;
  const completedTransferCount = transfersSla.filter(
    (t) => t.status === "COMPLETED",
  ).length;
  const discrepancyTransferCount = transfersSla.filter(
    (t) => t.status === "COMPLETED_WITH_DISCREPANCY",
  ).length;

  // 4. Company Warehouse Valuation & Low-Stock Thresholds
  const whVariantMap = new Map<
    string,
    {
      warehouseId: string;
      warehouseName: string;
      productName: string;
      sku: string;
      availableCases: number;
      valueNPR: number;
    }
  >();

  const warehouseAgg = new Map<
    string,
    { totalCases: number; stockValueNPR: number; skus: Set<string> }
  >();

  for (const wh of companyWarehouses) {
    warehouseAgg.set(wh.id, {
      totalCases: 0,
      stockValueNPR: 0,
      skus: new Set<string>(),
    });
  }

  for (const b of companyBalances) {
    const avail = Math.max(0, Number(b.quantityBase) - Number(b.reservedBase));
    const caseFactor = resolveCaseFactor(b.variant.units);
    const cases = caseFactor > 0 ? avail / caseFactor : avail;
    const valueNPR = cases * Number(b.variant.tradePrice ?? 0);

    const whEntry = warehouseAgg.get(b.warehouse.id);
    if (whEntry) {
      whEntry.totalCases += cases;
      whEntry.stockValueNPR += valueNPR;
      if (avail > 0) whEntry.skus.add(b.variant.id);
    }

    const key = `${b.warehouse.id}::${b.variant.id}`;
    const existing = whVariantMap.get(key);
    if (existing) {
      existing.availableCases += cases;
      existing.valueNPR += valueNPR;
    } else {
      whVariantMap.set(key, {
        warehouseId: b.warehouse.id,
        warehouseName: b.warehouse.name,
        productName: `${b.variant.product.name} (${b.variant.variantName})`,
        sku: b.variant.skuCode,
        availableCases: cases,
        valueNPR,
      });
    }
  }

  const warehouseSummaries: WarehouseValuationRow[] = companyWarehouses.map(
    (wh) => {
      const agg = warehouseAgg.get(wh.id) ?? {
        totalCases: 0,
        stockValueNPR: 0,
        skus: new Set<string>(),
      };
      const totalCases = Math.round(agg.totalCases);
      const utilizationPct =
        wh.capacityCases && wh.capacityCases > 0
          ? Math.min(100, Math.round((totalCases / wh.capacityCases) * 100))
          : null;
      return {
        id: wh.id,
        code: wh.code,
        name: wh.name,
        type: wh.type,
        capacityCases: wh.capacityCases,
        totalCases,
        stockValueNPR: Math.round(agg.stockValueNPR),
        skuCount: agg.skus.size,
        utilizationPct,
      };
    },
  );

  const lowStockItems: LowStockSkuRow[] = Array.from(whVariantMap.entries())
    .filter(
      ([, v]) =>
        Math.round(v.availableCases) <=
        operationalSettings.lowStockThresholdCases,
    )
    .map(([key, v]) => ({
      id: key,
      warehouseId: v.warehouseId,
      warehouseName: v.warehouseName,
      productName: v.productName,
      sku: v.sku,
      availableCases: Math.round(v.availableCases),
      thresholdCases: operationalSettings.lowStockThresholdCases,
      valueNPR: Math.round(v.valueNPR),
    }))
    .sort((a, b) => a.availableCases - b.availableCases);

  const warehouseStockValueNPR = warehouseSummaries.reduce(
    (s, w) => s + w.stockValueNPR,
    0,
  );
  const totalWarehouseCases = warehouseSummaries.reduce(
    (s, w) => s + w.totalCases,
    0,
  );

  return {
    range,
    rangeLabel,
    settings: {
      currency: operationalSettings.currency,
      numberFormat: operationalSettings.numberFormat,
      expiryCriticalDays: operationalSettings.expiryCriticalDays,
      expiryWarningDays: operationalSettings.expiryWarningDays,
      transferAgingDays: operationalSettings.transferAgingDays,
      lowStockThresholdCases: operationalSettings.lowStockThresholdCases,
    },
    summary: {
      primaryValueNPR,
      primaryCases,
      secondaryValueNPR,
      secondaryCases,
      sellThroughRate,
      expiryExposureNPR,
      criticalBatchCount,
      warningBatchCount,
      safeBatchCount,
      criticalValueNPR,
      warningValueNPR,
      safeValueNPR,
      totalTransfersCount: transfersSla.length,
      inTransitTransferCount,
      agingTransferCount,
      completedTransferCount,
      discrepancyTransferCount,
      warehouseStockValueNPR,
      totalWarehouseCases,
      lowStockSkuCount: lowStockItems.length,
      activeWarehouseCount: warehouseSummaries.length,
    },
    distributorPerformance,
    expiryRiskItems,
    transfersSla,
    warehouseSummaries,
    lowStockItems,
  };
}
