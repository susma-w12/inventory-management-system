import type { DiscrepancyReason } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { confirmDistributorDispatchReceipt } from "@/lib/inventory/distributor-receipts";
import type { DistributorEcosystemContext } from "@/lib/distributor/context";
import type { DistributorReceipt, DistributorReceiptLine } from "@/types";

export interface DistributorReceiptLineRecord extends DistributorReceiptLine {
  dispatchLineId: string;
  factorToBase: number;
  baseUnit: string;
  caseUnitName: string;
  remainingBaseQty: number;
}

export interface DistributorReceiptRecord extends DistributorReceipt {
  toWarehouseId: string;
  toWarehouseName: string;
  toWarehouseCode: string;
  poNumber: string | null;
  grnNumber: string | null;
  receivedByName: string | null;
  notes: string | null;
  Items: DistributorReceiptLineRecord[];
}

export interface DistributorReceiptWarehouseOption {
  id: string;
  code: string;
  name: string;
  city: string | null;
  address: string;
}

export interface DistributorReceiptsPageData {
  distributorOrg: DistributorEcosystemContext["distributorOrg"];
  sponsoringCompany: DistributorEcosystemContext["sponsoringCompany"];
  warehouses: DistributorReceiptWarehouseOption[];
  receipts: DistributorReceiptRecord[];
}

function mapPrismaDiscrepancyToUi(
  reason: DiscrepancyReason | null | undefined
): DistributorReceiptLine["Exception_Reason"] {
  switch (reason) {
    case "DAMAGED_IN_TRANSIT":
      return "damaged_in_transit";
    case "SHORT_RECEIVED":
    case "MISSING":
      return "short_delivery";
    case "WRONG_ITEM":
      return "wrong_item";
    case "PACKAGING_LEAKAGE":
      return "packaging_leakage";
    default:
      return null;
  }
}

export function mapUiDiscrepancyToPrisma(
  reason: DistributorReceiptLine["Exception_Reason"]
):
  | "SHORT_RECEIVED"
  | "DAMAGED_IN_TRANSIT"
  | "MISSING"
  | "WRONG_ITEM"
  | "PACKAGING_LEAKAGE"
  | undefined {
  switch (reason) {
    case "damaged_in_transit":
      return "DAMAGED_IN_TRANSIT";
    case "short_delivery":
    case "short_delivered":
      return "SHORT_RECEIVED";
    case "wrong_item":
      return "WRONG_ITEM";
    case "packaging_leakage":
      return "PACKAGING_LEAKAGE";
    default:
      return undefined;
  }
}

export async function getDistributorReceiptsPageData(
  ctx: DistributorEcosystemContext
): Promise<DistributorReceiptsPageData> {
  const [warehouses, dispatches] = await Promise.all([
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
    prisma.dispatch.findMany({
      where: {
        receiverOrganizationId: ctx.organizationId,
        senderOrganizationId: ctx.sponsoringCompany.id,
        status: {
          in: [
            "IN_TRANSIT",
            "PARTIALLY_RECEIVED",
            "COMPLETED",
            "COMPLETED_WITH_DISCREPANCY",
          ],
        },
      },
      include: {
        fromWarehouse: {
          select: { id: true, name: true, city: true, code: true },
        },
        toWarehouse: {
          select: { id: true, name: true, city: true, code: true },
        },
        purchaseOrder: {
          select: { id: true, poNumber: true },
        },
        lines: {
          include: {
            variant: {
              include: {
                units: {
                  orderBy: { factorToBase: "desc" },
                },
              },
            },
            batch: {
              select: { id: true, batchCode: true },
            },
            goodsReceiptLines: {
              select: {
                discrepancyReason: true,
                discrepancyNotes: true,
              },
              orderBy: { id: "desc" },
              take: 1,
            },
          },
        },
        goodsReceipts: {
          include: {
            receivedBy: { select: { firstName: true, lastName: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: [{ dispatchDate: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const receipts: DistributorReceiptRecord[] = dispatches.map((d) => {
    const latestGrn = d.goodsReceipts[0] || null;

    const items: DistributorReceiptLineRecord[] = d.lines.map((dl) => {
      const orderUnit = dl.variant.units[0] || null;
      const factorToBase = orderUnit ? Number(orderUnit.factorToBase) : 1;
      const caseUnitName = orderUnit ? orderUnit.unitName : dl.variant.baseUnit;

      const dispatchedCases = Number(
        (Number(dl.dispatchedBaseQty) / factorToBase).toFixed(2)
      );
      const receivedCases = Number(
        (Number(dl.receivedBaseQty) / factorToBase).toFixed(2)
      );
      const discrepancyCases = Number(
        (Number(dl.discrepancyBaseQty) / factorToBase).toFixed(2)
      );
      const remainingBaseQty = Math.max(
        0,
        Number(dl.dispatchedBaseQty) -
          Number(dl.receivedBaseQty) -
          Number(dl.discrepancyBaseQty)
      );

      const isPending =
        d.status === "IN_TRANSIT" || d.status === "PARTIALLY_RECEIVED";

      const latestGrnLine = dl.goodsReceiptLines[0];

      return {
        dispatchLineId: dl.id,
        Variant_ID: dl.variantId,
        Variant_Name: dl.variant.variantName,
        SKU_Code: dl.variant.skuCode,
        Batch_Code: dl.batch?.batchCode || "UNBATCHED",
        factorToBase,
        baseUnit: dl.variant.baseUnit,
        caseUnitName,
        remainingBaseQty,
        Dispatched_Cases: isPending
          ? Number((remainingBaseQty / factorToBase).toFixed(2))
          : dispatchedCases,
        Received_Cases: isPending ? undefined : receivedCases,
        Exception_Cases: isPending ? undefined : discrepancyCases,
        Exception_Reason: isPending
          ? null
          : mapPrismaDiscrepancyToUi(latestGrnLine?.discrepancyReason),
      };
    });

    const totalCases = items.reduce(
      (sum, item) => sum + item.Dispatched_Cases,
      0
    );

    const status: DistributorReceipt["Status"] =
      d.status === "COMPLETED"
        ? "completed"
        : d.status === "COMPLETED_WITH_DISCREPANCY"
        ? "exception"
        : "in_transit";

    return {
      Receipt_ID: d.id,
      Transfer_ID: d.id,
      Reference_No: d.challanNumber,
      From_Location_Name: d.fromWarehouse.name,
      From_City: d.fromWarehouse.city || "",
      Dispatched_Date: d.dispatchDate.toISOString().slice(0, 10),
      Received_Date: latestGrn
        ? latestGrn.receivedDate.toISOString().slice(0, 10)
        : null,
      Vehicle_No: d.vehicleNo || "N/A",
      Driver_Name: d.driverName || "N/A",
      Driver_Phone: d.driverPhone || "",
      Status: status,
      Total_Cases: Number(totalCases.toFixed(2)),
      SKU_Count: items.length,
      toWarehouseId: d.toWarehouseId,
      toWarehouseName: d.toWarehouse.name,
      toWarehouseCode: d.toWarehouse.code,
      poNumber: d.purchaseOrder?.poNumber || null,
      grnNumber: latestGrn?.grnNumber || null,
      receivedByName: latestGrn?.receivedBy
        ? `${latestGrn.receivedBy.firstName} ${latestGrn.receivedBy.lastName}`.trim()
        : null,
      notes: latestGrn?.notes || d.notes || null,
      Items: items,
    };
  });

  return {
    distributorOrg: ctx.distributorOrg,
    sponsoringCompany: ctx.sponsoringCompany,
    warehouses,
    receipts,
  };
}

export interface ConfirmDistributorReceiptActionInput {
  dispatchId: string;
  warehouseId: string;
  receivedDate?: string;
  remarks?: string;
  lines: Array<{
    dispatchLineId: string;
    receivedCases: number;
    exceptionCases: number;
    exceptionReason?: DistributorReceiptLine["Exception_Reason"];
  }>;
}

export async function confirmDistributorReceiptByDistributor(
  ctx: DistributorEcosystemContext,
  input: ConfirmDistributorReceiptActionInput
) {
  const dispatch = await prisma.dispatch.findFirst({
    where: {
      id: input.dispatchId,
      receiverOrganizationId: ctx.organizationId,
      senderOrganizationId: ctx.sponsoringCompany.id,
    },
    include: {
      lines: {
        include: {
          variant: {
            include: {
              units: {
                orderBy: { factorToBase: "desc" },
              },
            },
          },
        },
      },
    },
  });

  if (!dispatch) {
    throw new Error("Dispatch not found for your distributor organization.");
  }

  const lineMap = new Map(dispatch.lines.map((l) => [l.id, l]));

  const mappedLines = input.lines.map((reqLine) => {
    const dl = lineMap.get(reqLine.dispatchLineId);
    if (!dl) {
      throw new Error("Invalid dispatch line reference.");
    }
    const orderUnit = dl.variant.units[0] || null;
    const factorToBase = orderUnit ? Number(orderUnit.factorToBase) : 1;

    const receivedBaseQty = Math.max(0, reqLine.receivedCases * factorToBase);
    const discrepancyBaseQty = Math.max(
      0,
      reqLine.exceptionCases * factorToBase
    );

    return {
      dispatchLineId: dl.id,
      receivedBaseQty,
      discrepancyBaseQty,
      discrepancyReason: mapUiDiscrepancyToPrisma(reqLine.exceptionReason),
      discrepancyNotes: reqLine.exceptionReason
        ? `Reported by distributor: ${reqLine.exceptionReason}`
        : undefined,
    };
  });

  return confirmDistributorDispatchReceipt(
    {
      userId: ctx.user.id,
      organizationId: ctx.organizationId,
    },
    {
      dispatchId: dispatch.id,
      warehouseId: input.warehouseId || dispatch.toWarehouseId,
      receivedDate:
        input.receivedDate || new Date().toISOString().slice(0, 10),
      vehicleNo: dispatch.vehicleNo || undefined,
      driverName: dispatch.driverName || undefined,
      notes: input.remarks,
      lines: mappedLines,
    }
  );
}
