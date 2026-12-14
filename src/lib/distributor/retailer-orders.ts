import type { RetailerOrderStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import type { FieldRetailerOrder } from "@/types";

export interface DistributorRetailerOrderItem extends FieldRetailerOrder {
  rawStatus: RetailerOrderStatus;
}

function mapOrderStatus(
  status: RetailerOrderStatus,
): FieldRetailerOrder["status"] {
  switch (status) {
    case "INVOICED":
      return "billed";
    case "CANCELLED":
      return "cancelled";
    case "NEW":
    case "PARTLY_INVOICED":
    default:
      return "pending_billing";
  }
}

export async function listDistributorRetailerOrders(
  organizationId: string,
  options: { take?: number } = {},
): Promise<DistributorRetailerOrderItem[]> {
  const rows = await prisma.retailerOrder.findMany({
    where: {
      organizationId,
    },
    orderBy: [{ orderDate: "desc" }, { createdAt: "desc" }],
    take: options.take,
    select: {
      id: true,
      orderNumber: true,
      retailerId: true,
      orderDate: true,
      status: true,
      totalCases: true,
      retailer: {
        select: {
          name: true,
          code: true,
          beat: {
            select: {
              name: true,
            },
          },
        },
      },
      beat: {
        select: {
          name: true,
        },
      },
      salesman: {
        select: {
          firstName: true,
          lastName: true,
          phone: true,
        },
      },
      lines: {
        orderBy: { id: "asc" },
        select: {
          variantId: true,
          orderedCases: true,
          unitPriceNpr: true,
          variant: {
            select: {
              skuCode: true,
              variantName: true,
              product: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    orderNumber: row.orderNumber,
    retailerId: row.retailerId,
    retailerName: row.retailer.name,
    retailerCode: row.retailer.code,
    route: row.beat?.name ?? row.retailer.beat?.name ?? "General",
    salesmanName: [row.salesman.firstName, row.salesman.lastName]
      .filter(Boolean)
      .join(" "),
    salesmanPhone: row.salesman.phone ?? undefined,
    orderDate: row.orderDate.toISOString().slice(0, 10),
    volumeCases: Number(row.totalCases),
    status: mapOrderStatus(row.status),
    rawStatus: row.status,
    items: row.lines.map((line) => ({
      variantId: line.variantId,
      variantName:
        line.variant.variantName &&
        line.variant.variantName !== line.variant.product.name
          ? `${line.variant.product.name} ${line.variant.variantName}`
          : line.variant.product.name,
      skuCode: line.variant.skuCode,
      cases: Number(line.orderedCases),
      unitPriceNPR: Number(line.unitPriceNpr),
    })),
  }));
}
