import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { PrintIssuer } from "@/lib/print-issuer";
import { debitInventoryBalance } from "@/lib/inventory/distributor-receipts";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { notifyUserIds } from "@/lib/notifications";
import { nepalTodayDate, parseIsoDateOnly } from "@/lib/utils";
import type {
  Retailer as UiRetailer,
  SecondaryInvoice,
  SecondaryInvoiceLine,
} from "@/types";

export interface InvoiceBatchOption {
  batchId: string | null;
  batchCode: string;
  cases: number;
  availableBase: number;
  expiryDate: string;
}

export interface InvoiceGodownSkuOption {
  variantId: string;
  variantName: string;
  skuCode: string;
  caseFactor: number;
  baseUnit: string;
  totalCases: number;
  defaultRateNpr: number;
  batches: InvoiceBatchOption[];
}

export interface PrefilledOrderLine {
  retailerOrderLineId: string;
  variantId: string;
  variantName: string;
  skuCode: string;
  cases: number;
  unitPriceNpr: number;
}

export interface PrefilledOrderSummary {
  id: string;
  orderNumber: string;
  orderDate: string;
  retailerId: string;
  retailerName: string;
  retailerCode: string;
  route: string;
  salesmanName: string;
  items: PrefilledOrderLine[];
}

export interface DistributorSalesLedgerData {
  distributor: PrintIssuer;
  invoices: SecondaryInvoice[];
  activeRetailers: UiRetailer[];
  activeRetailerIds: string[];
  activeRetailerCount: number;
  stockOptions: InvoiceGodownSkuOption[];
  nextInvoiceSequence: number;
}

export interface CreateInvoiceFormData {
  distributor: PrintIssuer;
  activeRetailers: UiRetailer[];
  stockOptions: InvoiceGodownSkuOption[];
  nextInvoiceNo: string;
  warehouseName: string;
  prefilledOrder: PrefilledOrderSummary | null;
}

export interface CreateDistributorInvoiceLineInput {
  variantId: string;
  batchId?: string | null;
  batchCode?: string | null;
  cases: number;
  unitPriceNpr: number;
  retailerOrderLineId?: string | null;
}

export interface CreateDistributorInvoiceInput {
  retailerId: string;
  invoiceDate: string;
  retailerOrderId?: string | null;
  remarks?: string | null;
  idempotencyKey?: string | null;
  lines: CreateDistributorInvoiceLineInput[];
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatVariantLabel(productName: string, variantName: string): string {
  if (variantName && variantName !== productName) {
    return `${productName} ${variantName}`;
  }
  return productName;
}

function resolveCaseFactor(
  units: Array<{ unitName: string; factorToBase: number }>,
): number {
  const caseUnit = units.find((u) =>
    u.unitName.toLowerCase().includes("case"),
  );
  if (caseUnit && Number(caseUnit.factorToBase) > 0) {
    return Number(caseUnit.factorToBase);
  }
  const multiUnit = units.find((u) => Number(u.factorToBase) > 1);
  if (multiUnit) {
    return Number(multiUnit.factorToBase);
  }
  return 1;
}

function parseMaxInvoiceSequence(invoiceNumbers: string[]): number {
  let maxSeq = 0;
  for (const num of invoiceNumbers) {
    const m = num.match(/INV-\d{4}-(\d+)/i);
    if (m) {
      const parsed = parseInt(m[1], 10);
      if (!isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  return maxSeq + 1;
}

async function getGodownStockOptions(
  organizationId: string,
): Promise<{ warehouseName: string; warehouseId: string | null; stockOptions: InvoiceGodownSkuOption[] }> {
  const warehouse = await prisma.warehouse.findFirst({
    where: {
      organizationId,
      type: "DISTRIBUTOR_GODOWN",
      status: "ACTIVE",
    },
    orderBy: [{ isSystem: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
    },
  });

  if (!warehouse) {
    return {
      warehouseName: "Distributor Godown",
      warehouseId: null,
      stockOptions: [],
    };
  }

  const balances = await prisma.inventoryBalance.findMany({
    where: {
      organizationId,
      warehouseId: warehouse.id,
      quantityBase: { gt: 0 },
    },
    select: {
      variantId: true,
      batchId: true,
      quantityBase: true,
      reservedBase: true,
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
            },
          },
          units: {
            select: {
              unitName: true,
              factorToBase: true,
            },
          },
        },
      },
      batch: {
        select: {
          id: true,
          batchCode: true,
          expiryDate: true,
        },
      },
    },
  });

  const grouped = new Map<string, InvoiceGodownSkuOption>();

  for (const bal of balances) {
    const availableBase = Math.max(
      0,
      Number(bal.quantityBase) - Number(bal.reservedBase),
    );
    if (availableBase <= 0) continue;

    const caseFactor = resolveCaseFactor(bal.variant.units);
    const batchCases = Math.floor(availableBase / caseFactor);
    if (batchCases <= 0) continue;

    const existing = grouped.get(bal.variantId);
    const batchOption: InvoiceBatchOption = {
      batchId: bal.batchId,
      batchCode: bal.batch?.batchCode ?? "UNBATCHED",
      cases: batchCases,
      availableBase,
      expiryDate: bal.batch?.expiryDate
        ? bal.batch.expiryDate.toISOString().slice(0, 10)
        : "2099-12-31",
    };

    if (existing) {
      existing.batches.push(batchOption);
      existing.totalCases += batchCases;
    } else {
      const baseRate = Number(bal.variant.tradePrice ?? bal.variant.mrp ?? 0);
      grouped.set(bal.variantId, {
        variantId: bal.variantId,
        variantName: formatVariantLabel(
          bal.variant.product.name,
          bal.variant.variantName,
        ),
        skuCode: bal.variant.skuCode,
        caseFactor,
        baseUnit: bal.variant.baseUnit,
        totalCases: batchCases,
        defaultRateNpr:
          caseFactor > 1 && baseRate > 0 ? Math.round(baseRate * caseFactor) : baseRate,
        batches: [batchOption],
      });
    }
  }

  const stockOptions = Array.from(grouped.values())
    .map((opt) => ({
      ...opt,
      batches: opt.batches.sort((a, b) =>
        a.expiryDate.localeCompare(b.expiryDate),
      ),
    }))
    .sort((a, b) => a.variantName.localeCompare(b.variantName));

  return {
    warehouseName: warehouse.name,
    warehouseId: warehouse.id,
    stockOptions,
  };
}

function mapRetailerRows(
  rows: Array<{
    id: string;
    organizationId: string;
    code: string;
    name: string;
    proprietorName: string | null;
    phone: string;
    area: string;
    address: string;
    landmark: string | null;
    panVat: string | null;
    status: string;
    createdAt: Date;
    beat: { name: string } | null;
  }>,
): UiRetailer[] {
  return rows.map((r) => ({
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
    Status: r.status === "ACTIVE" ? "active" : "inactive",
    Created_At: r.createdAt.toISOString(),
  }));
}

async function getDistributorIssuer(
  organizationId: string,
  godownName?: string | null,
): Promise<PrintIssuer> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      name: true,
      panVat: true,
      address: true,
      city: true,
      phone: true,
      email: true,
      territory: true,
    },
  });

  return {
    name: org?.name ?? "Distributor Organization",
    panVat: org?.panVat ?? null,
    address: org?.address ?? null,
    city: org?.city ?? null,
    phone: org?.phone ?? null,
    email: org?.email ?? null,
    territory: org?.territory ?? null,
    godownName: godownName ?? null,
  };
}

export async function listDistributorSalesData(
  organizationId: string,
  options: { invoiceTake?: number } = {},
): Promise<DistributorSalesLedgerData> {
  const [distributor, invoiceRows, retailerRows, stockData] = await Promise.all([
    getDistributorIssuer(organizationId),
    prisma.invoice.findMany({
      where: {
        organizationId,
        status: "CONFIRMED",
      },
      orderBy: [{ invoiceDate: "desc" }, { createdAt: "desc" }],
      take: options.invoiceTake,
      select: {
        id: true,
        invoiceNumber: true,
        invoiceDate: true,
        retailerId: true,
        totalAmountNpr: true,
        retailer: {
          select: {
            name: true,
            code: true,
            area: true,
            beat: {
              select: { name: true },
            },
          },
        },
        lines: {
          orderBy: { id: "asc" },
          select: {
            variantId: true,
            cases: true,
            quantityBase: true,
            unitPriceNpr: true,
            lineTotalNpr: true,
            variant: {
              select: {
                skuCode: true,
                variantName: true,
                product: { select: { name: true } },
              },
            },
            batch: {
              select: { batchCode: true },
            },
          },
        },
      },
    }),
    prisma.retailer.findMany({
      where: {
        organizationId,
        status: "ACTIVE",
      },
      orderBy: { name: "asc" },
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
      },
    }),
    getGodownStockOptions(organizationId),
  ]);

  const invoices: SecondaryInvoice[] = invoiceRows.map((inv) => {
    const lines: SecondaryInvoiceLine[] = inv.lines.map((line) => ({
      Variant_ID: line.variantId,
      Variant_Name: formatVariantLabel(
        line.variant.product.name,
        line.variant.variantName,
      ),
      SKU_Code: line.variant.skuCode,
      Batch_Code: line.batch?.batchCode ?? "FEFO",
      Cases: Number(line.cases),
      Base_Qty: Number(line.quantityBase),
      Unit_Price_NPR: Number(line.unitPriceNpr),
      Line_Total_NPR: Number(line.lineTotalNpr),
    }));

    const totalCases = lines.reduce((sum, l) => sum + l.Cases, 0);

    return {
      Invoice_ID: inv.id,
      Invoice_No: inv.invoiceNumber,
      Invoice_Date: inv.invoiceDate.toISOString().slice(0, 10),
      Retailer_ID: inv.retailerId,
      Retailer_Name: inv.retailer.name,
      Retailer_Code: inv.retailer.code,
      Beat: inv.retailer.beat?.name ?? inv.retailer.area ?? "General",
      Total_Cases: totalCases,
      SKU_Count: lines.length,
      Total_Amount_NPR: Number(inv.totalAmountNpr),
      Status: "invoiced",
      Lines: lines,
    };
  });

  const activeRetailers = mapRetailerRows(retailerRows);
  const nextInvoiceSequence = parseMaxInvoiceSequence(
    invoiceRows.map((i) => i.invoiceNumber),
  );

  return {
    distributor: { ...distributor, godownName: stockData.warehouseName },
    invoices,
    activeRetailers,
    activeRetailerIds: activeRetailers.map((r) => r.Retailer_ID),
    activeRetailerCount: activeRetailers.length,
    stockOptions: stockData.stockOptions,
    nextInvoiceSequence,
  };
}

export async function getCreateInvoiceFormData(
  organizationId: string,
  orderIdParam?: string | null,
): Promise<CreateInvoiceFormData> {
  const [distributor, retailerRows, stockData, existingInvoices] =
    await Promise.all([
      getDistributorIssuer(organizationId),
    prisma.retailer.findMany({
      where: {
        organizationId,
        status: "ACTIVE",
      },
      orderBy: { name: "asc" },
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
      },
    }),
    getGodownStockOptions(organizationId),
    prisma.invoice.findMany({
      where: { organizationId },
      select: { invoiceNumber: true },
    }),
  ]);

  let prefilledOrder: PrefilledOrderSummary | null = null;
  if (orderIdParam && orderIdParam.trim()) {
    const trimmed = orderIdParam.trim();
    const order = await prisma.retailerOrder.findFirst({
      where: {
        organizationId,
        status: { in: ["NEW", "PARTLY_INVOICED"] },
        OR: [
          { orderNumber: { equals: trimmed, mode: "insensitive" } },
          ...(UUID_REGEX.test(trimmed) ? [{ id: trimmed }] : []),
        ],
      },
      select: {
        id: true,
        orderNumber: true,
        orderDate: true,
        retailerId: true,
        retailer: {
          select: {
            name: true,
            code: true,
            area: true,
            beat: { select: { name: true } },
          },
        },
        beat: { select: { name: true } },
        salesman: {
          select: { firstName: true, lastName: true },
        },
        lines: {
          orderBy: { id: "asc" },
          select: {
            id: true,
            variantId: true,
            orderedCases: true,
            orderedBaseQty: true,
            invoicedBaseQty: true,
            unitPriceNpr: true,
            variant: {
              select: {
                skuCode: true,
                variantName: true,
                product: { select: { name: true } },
                units: {
                  select: {
                    unitName: true,
                    factorToBase: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (order) {
      const items: PrefilledOrderLine[] = [];
      for (const line of order.lines) {
        const caseFactor = resolveCaseFactor(line.variant.units);
        const remainingBase = Math.max(
          0,
          Number(line.orderedBaseQty) - Number(line.invoicedBaseQty),
        );
        const remainingCases =
          caseFactor > 0 ? Math.ceil(remainingBase / caseFactor) : Number(line.orderedCases);
        if (remainingCases <= 0) continue;

        items.push({
          retailerOrderLineId: line.id,
          variantId: line.variantId,
          variantName: formatVariantLabel(
            line.variant.product.name,
            line.variant.variantName,
          ),
          skuCode: line.variant.skuCode,
          cases: remainingCases,
          unitPriceNpr: Number(line.unitPriceNpr),
        });
      }

      prefilledOrder = {
        id: order.id,
        orderNumber: order.orderNumber,
        orderDate: order.orderDate.toISOString().slice(0, 10),
        retailerId: order.retailerId,
        retailerName: order.retailer.name,
        retailerCode: order.retailer.code,
        route: order.beat?.name ?? order.retailer.beat?.name ?? order.retailer.area,
        salesmanName: [order.salesman.firstName, order.salesman.lastName]
          .filter(Boolean)
          .join(" "),
        items,
      };
    }
  }

  const nextSeq = parseMaxInvoiceSequence(
    existingInvoices.map((i) => i.invoiceNumber),
  );
  const year = new Date().getFullYear();

  return {
    distributor: { ...distributor, godownName: stockData.warehouseName },
    activeRetailers: mapRetailerRows(retailerRows),
    stockOptions: stockData.stockOptions,
    nextInvoiceNo: `INV-${year}-${String(nextSeq).padStart(5, "0")}`,
    warehouseName: stockData.warehouseName,
    prefilledOrder,
  };
}

export async function createDistributorInvoice(params: {
  actorUserId: string;
  organizationId: string;
  input: CreateDistributorInvoiceInput;
}): Promise<SecondaryInvoice> {
  const { actorUserId, organizationId, input } = params;

  if (!input.retailerId || !UUID_REGEX.test(input.retailerId)) {
    throw new Error("Please select a valid retailer outlet.");
  }
  if (!input.lines || input.lines.length === 0) {
    throw new Error("Please add at least one product row.");
  }

  const parsedDate = input.invoiceDate
    ? parseIsoDateOnly(input.invoiceDate)
    : nepalTodayDate();
  if (!parsedDate) {
    throw new Error("Invalid invoice date.");
  }

  const created = await prisma.$transaction(
    async (tx) => {
      // 1. Idempotency check
      if (input.idempotencyKey) {
        const existing = await tx.invoice.findUnique({
          where: {
            organizationId_confirmationIdempotencyKey: {
              organizationId,
              confirmationIdempotencyKey: input.idempotencyKey,
            },
          },
          include: {
            retailer: {
              select: {
                name: true,
                code: true,
                area: true,
                beat: { select: { name: true } },
              },
            },
            lines: {
              include: {
                variant: {
                  select: {
                    skuCode: true,
                    variantName: true,
                    product: { select: { name: true } },
                  },
                },
                batch: { select: { batchCode: true } },
              },
            },
          },
        });
        if (existing) {
          return existing;
        }
      }

      // 2. Verify Retailer
      const retailer = await tx.retailer.findFirst({
        where: {
          id: input.retailerId,
          organizationId,
          status: "ACTIVE",
        },
        select: {
          id: true,
          name: true,
          code: true,
          area: true,
          beat: { select: { name: true } },
        },
      });
      if (!retailer) {
        throw new Error("Selected retailer is not active or does not exist.");
      }

      // 3. Resolve Distributor Godown Warehouse
      const warehouse = await tx.warehouse.findFirst({
        where: {
          organizationId,
          type: "DISTRIBUTOR_GODOWN",
          status: "ACTIVE",
        },
        orderBy: [{ isSystem: "desc" }, { createdAt: "asc" }],
        select: { id: true, name: true },
      });
      if (!warehouse) {
        throw new Error("No active distributor godown warehouse found.");
      }

      // 4. Optional RetailerOrder validation
      let linkedOrderId: string | null = null;
      if (input.retailerOrderId && input.retailerOrderId.trim()) {
        const orderRef = input.retailerOrderId.trim();
        const order = await tx.retailerOrder.findFirst({
          where: {
            organizationId,
            OR: [
              ...(UUID_REGEX.test(orderRef) ? [{ id: orderRef }] : []),
              { orderNumber: { equals: orderRef, mode: "insensitive" } },
            ],
          },
          select: { id: true, retailerId: true, status: true },
        });
        if (!order) {
          throw new Error("Referenced field order was not found.");
        }
        if (order.retailerId !== retailer.id) {
          throw new Error("Referenced field order belongs to a different retailer.");
        }
        if (order.status === "CANCELLED" || order.status === "INVOICED") {
          throw new Error(`Referenced field order is already ${order.status.toLowerCase()}.`);
        }
        linkedOrderId = order.id;
      }

      // 5. Generate unique invoice number
      const existingNums = await tx.invoice.findMany({
        where: { organizationId },
        select: { invoiceNumber: true },
      });
      const nextSeq = parseMaxInvoiceSequence(
        existingNums.map((i) => i.invoiceNumber),
      );
      const year = parsedDate.getUTCFullYear();
      const invoiceNumber = `INV-${year}-${String(nextSeq).padStart(5, "0")}`;

      // 6. Validate lines, resolve FEFO / selected batches, and compute totals
      let subtotalNpr = 0;
      const pendingLines: Array<{
        variantId: string;
        batchId: string | null;
        cases: number;
        quantityBase: number;
        unitPriceNpr: number;
        lineTotalNpr: number;
        retailerOrderLineId: string | null;
        label: string;
      }> = [];

      for (const line of input.lines) {
        if (!line.variantId || !UUID_REGEX.test(line.variantId)) {
          throw new Error("Invalid product SKU selected.");
        }
        const cases = Number(line.cases);
        const unitPriceNpr = Number(line.unitPriceNpr);
        if (!Number.isFinite(cases) || cases <= 0) {
          throw new Error("Case quantity must be greater than zero.");
        }
        if (!Number.isFinite(unitPriceNpr) || unitPriceNpr < 0) {
          throw new Error("Unit price cannot be negative.");
        }

        const variant = await tx.productVariant.findFirst({
          where: { id: line.variantId, organizationId },
          select: {
            id: true,
            variantName: true,
            product: { select: { name: true } },
            units: {
              select: {
                unitName: true,
                factorToBase: true,
              },
            },
          },
        });
        if (!variant) {
          throw new Error("Product variant not found in organization catalog.");
        }

        const label = formatVariantLabel(
          variant.product.name,
          variant.variantName,
        );
        const caseFactor = resolveCaseFactor(variant.units);
        const quantityBase = cases * caseFactor;
        const lineTotalNpr = Math.round(cases * unitPriceNpr * 100) / 100;
        subtotalNpr += lineTotalNpr;

        let resolvedBatchId: string | null = line.batchId ?? null;
        if (!resolvedBatchId && line.batchCode && line.batchCode !== "UNBATCHED") {
          const batchRow = await tx.batch.findFirst({
            where: {
              organizationId,
              variantId: variant.id,
              batchCode: line.batchCode,
            },
            select: { id: true },
          });
          resolvedBatchId = batchRow?.id ?? null;
        }

        if (resolvedBatchId) {
          await debitInventoryBalance(tx, {
            organizationId,
            warehouseId: warehouse.id,
            variantId: variant.id,
            batchId: resolvedBatchId,
            qtyBase: quantityBase,
            contextLabel: label,
          });

          pendingLines.push({
            variantId: variant.id,
            batchId: resolvedBatchId,
            cases,
            quantityBase,
            unitPriceNpr,
            lineTotalNpr,
            retailerOrderLineId: line.retailerOrderLineId ?? null,
            label,
          });
        } else {
          // FEFO allocation across available balances in warehouse
          const balances = await tx.inventoryBalance.findMany({
            where: {
              organizationId,
              warehouseId: warehouse.id,
              variantId: variant.id,
              quantityBase: { gt: 0 },
            },
            include: {
              batch: { select: { id: true, expiryDate: true } },
            },
          });

          balances.sort((a, b) => {
            const expA = a.batch?.expiryDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
            const expB = b.batch?.expiryDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
            return expA - expB;
          });

          let remainingToDeduct = quantityBase;
          for (const bal of balances) {
            if (remainingToDeduct <= 0.0001) break;
            const avail = Math.max(
              0,
              Number(bal.quantityBase) - Number(bal.reservedBase),
            );
            if (avail <= 0) continue;

            const takeBase = Math.min(avail, remainingToDeduct);
            await debitInventoryBalance(tx, {
              organizationId,
              warehouseId: warehouse.id,
              variantId: variant.id,
              batchId: bal.batchId,
              qtyBase: takeBase,
              contextLabel: label,
            });

            const takeCases = Number((takeBase / caseFactor).toFixed(2));
            const takeTotal = Math.round(takeCases * unitPriceNpr * 100) / 100;
            pendingLines.push({
              variantId: variant.id,
              batchId: bal.batchId,
              cases: takeCases,
              quantityBase: takeBase,
              unitPriceNpr,
              lineTotalNpr: takeTotal,
              retailerOrderLineId: line.retailerOrderLineId ?? null,
              label,
            });
            remainingToDeduct -= takeBase;
          }

          if (remainingToDeduct > 0.0001) {
            throw new Error(
              `Insufficient available stock for ${label} in ${warehouse.name}.`,
            );
          }
        }
      }

      const taxAmountNpr = Math.round(subtotalNpr * 0.13);
      const totalAmountNpr = subtotalNpr + taxAmountNpr;
      const now = new Date();

      const invoice = await tx.invoice.create({
        data: {
          organizationId,
          invoiceNumber,
          retailerId: retailer.id,
          retailerOrderId: linkedOrderId,
          warehouseId: warehouse.id,
          invoiceDate: parsedDate,
          status: "CONFIRMED",
          subtotalNpr,
          taxAmountNpr,
          discountNpr: 0,
          totalAmountNpr,
          notes: input.remarks?.trim() || null,
          confirmationIdempotencyKey: input.idempotencyKey || null,
          confirmedById: actorUserId,
          confirmedAt: now,
          stockDeductedAt: now,
          createdById: actorUserId,
          lines: {
            create: pendingLines.map((l) => ({
              variant: {
                connect: {
                  id_organizationId: {
                    id: l.variantId,
                    organizationId,
                  },
                },
              },
              ...(l.batchId
                ? {
                    batch: {
                      connect: {
                        id_organizationId_variantId: {
                          id: l.batchId,
                          organizationId,
                          variantId: l.variantId,
                        },
                      },
                    },
                  }
                : {}),
              ...(l.retailerOrderLineId
                ? {
                    retailerOrderLine: {
                      connect: {
                        id_organizationId: {
                          id: l.retailerOrderLineId,
                          organizationId,
                        },
                      },
                    },
                  }
                : {}),
              cases: l.cases,
              quantityBase: l.quantityBase,
              unitPriceNpr: l.unitPriceNpr,
              taxAmountNpr: 0,
              lineTotalNpr: l.lineTotalNpr,
            })),
          },
        },
        include: {
          retailer: {
            select: {
              name: true,
              code: true,
              area: true,
              beat: { select: { name: true } },
            },
          },
          lines: {
            include: {
              variant: {
                select: {
                  skuCode: true,
                  variantName: true,
                  product: { select: { name: true } },
                },
              },
              batch: { select: { batchCode: true } },
            },
          },
        },
      });

      // 7. Record StockMovements
      for (const invLine of invoice.lines) {
        await tx.stockMovement.create({
          data: {
            organizationId,
            variantId: invLine.variantId,
            batchId: invLine.batchId,
            fromWarehouseId: warehouse.id,
            toWarehouseId: null,
            movementType: "INVOICE_SALE",
            quantityBase: invLine.quantityBase,
            movementDate: parsedDate,
            referenceNo: invoiceNumber,
            notes: `Secondary sale to ${retailer.name}`,
            invoiceId: invoice.id,
            invoiceLineId: invLine.id,
            createdById: actorUserId,
          },
        });
      }

      // 8. Update RetailerOrder progression if linked
      if (linkedOrderId) {
        const orderLines = await tx.retailerOrderLine.findMany({
          where: { retailerOrderId: linkedOrderId, organizationId },
        });

        for (const l of pendingLines) {
          const targetLine = l.retailerOrderLineId
            ? orderLines.find((ol) => ol.id === l.retailerOrderLineId)
            : orderLines.find((ol) => ol.variantId === l.variantId);
          if (targetLine) {
            await tx.retailerOrderLine.update({
              where: { id: targetLine.id },
              data: {
                invoicedBaseQty: { increment: l.quantityBase },
              },
            });
          }
        }

        const refreshedOrderLines = await tx.retailerOrderLine.findMany({
          where: { retailerOrderId: linkedOrderId, organizationId },
        });
        const allInvoiced = refreshedOrderLines.every(
          (ol) => Number(ol.invoicedBaseQty) >= Number(ol.orderedBaseQty) - 0.0001,
        );
        const anyInvoiced = refreshedOrderLines.some(
          (ol) => Number(ol.invoicedBaseQty) > 0,
        );

        await tx.retailerOrder.update({
          where: { id: linkedOrderId },
          data: {
            status: allInvoiced
              ? "INVOICED"
              : anyInvoiced
                ? "PARTLY_INVOICED"
                : "NEW",
          },
        });
      }

      return invoice;
    },
    { timeout: 20000 },
  );

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: "INVOICE_CONFIRMED",
    entityType: "INVOICE",
    entityId: created.id,
    metadata: {
      invoiceNumber: created.invoiceNumber,
      retailerId: created.retailerId,
      retailerOrderId: created.retailerOrderId,
      totalAmountNpr: Number(created.totalAmountNpr),
    },
  });

  if (created.retailerOrderId) {
    const bookedOrder = await prisma.retailerOrder.findUnique({
      where: { id: created.retailerOrderId },
      select: { salesmanId: true },
    });

    if (bookedOrder?.salesmanId) {
      await notifyUserIds([bookedOrder.salesmanId], {
        organizationId,
        type: "ORDER_STATUS",
        title: "Order invoiced",
        message: `Invoice ${created.invoiceNumber} is confirmed for ${created.retailer.name}.`,
        entityType: "RetailerOrder",
        entityId: created.retailerOrderId,
      });
    }
  }

  const mappedLines: SecondaryInvoiceLine[] = created.lines.map((line) => ({
    Variant_ID: line.variantId,
    Variant_Name: formatVariantLabel(
      line.variant.product.name,
      line.variant.variantName,
    ),
    SKU_Code: line.variant.skuCode,
    Batch_Code: line.batch?.batchCode ?? "FEFO",
    Cases: Number(line.cases),
    Base_Qty: Number(line.quantityBase),
    Unit_Price_NPR: Number(line.unitPriceNpr),
    Line_Total_NPR: Number(line.lineTotalNpr),
  }));

  return {
    Invoice_ID: created.id,
    Invoice_No: created.invoiceNumber,
    Invoice_Date: created.invoiceDate.toISOString().slice(0, 10),
    Retailer_ID: created.retailerId,
    Retailer_Name: created.retailer.name,
    Retailer_Code: created.retailer.code,
    Beat: created.retailer.beat?.name ?? created.retailer.area ?? "General",
    Total_Cases: mappedLines.reduce((sum, l) => sum + l.Cases, 0),
    SKU_Count: mappedLines.length,
    Total_Amount_NPR: Number(created.totalAmountNpr),
    Status: "invoiced",
    Lines: mappedLines,
  };
}
