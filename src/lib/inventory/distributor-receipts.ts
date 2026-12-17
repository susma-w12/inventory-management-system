import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { notifyOrganizationRoles } from "@/lib/notifications";

export interface DistributorReceiptActorContext {
  userId: string;
  organizationId: string;
}

export interface ConfirmDistributorDispatchReceiptInput {
  dispatchId: string;
  warehouseId: string;
  receivedDate: string;
  vehicleNo?: string;
  driverName?: string;
  notes?: string;
  lines: Array<{
    dispatchLineId: string;
    receivedBaseQty: number;
    discrepancyBaseQty?: number;
    discrepancyReason?:
      | "SHORT_RECEIVED"
      | "DAMAGED_IN_TRANSIT"
      | "MISSING"
      | "WRONG_ITEM"
      | "PACKAGING_LEAKAGE";
    discrepancyNotes?: string;
  }>;
}

export function generateDocumentNumber(prefix: string): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${rand}`;
}

export async function ensureInTransitWarehouse(
  tx: Prisma.TransactionClient,
  organizationId: string
) {
  const existing = await tx.warehouse.findFirst({
    where: {
      organizationId,
      type: "IN_TRANSIT",
      status: "ACTIVE",
    },
    select: { id: true, code: true, name: true },
  });

  if (existing) {
    return existing;
  }

  return tx.warehouse.create({
    data: {
      organizationId,
      code: "SYS-IN-TRANSIT",
      name: "In-Transit Stock",
      type: "IN_TRANSIT",
      address: "System Virtual Transit Node",
      status: "ACTIVE",
      isSystem: true,
    },
    select: { id: true, code: true, name: true },
  });
}

export async function debitInventoryBalance(
  tx: Prisma.TransactionClient,
  params: {
    organizationId: string;
    warehouseId: string;
    variantId: string;
    batchId: string | null;
    qtyBase: number;
    contextLabel?: string;
  }
) {
  const { organizationId, warehouseId, variantId, batchId, qtyBase, contextLabel } =
    params;

  if (qtyBase <= 0) {
    throw new Error("Quantity must be greater than zero.");
  }

  const balance = await tx.inventoryBalance.findFirst({
    where: {
      organizationId,
      warehouseId,
      variantId,
      batchId,
    },
  });

  const quantity = balance ? Number(balance.quantityBase) : 0;
  const reserved = balance ? Number(balance.reservedBase) : 0;
  const available = quantity - reserved;

  if (!balance || available < qtyBase - 0.0001) {
    throw new Error(
      `Insufficient available stock${contextLabel ? ` for ${contextLabel}` : ""}. Available: ${Math.max(0, available)}, Requested: ${qtyBase}.`
    );
  }

  await tx.inventoryBalance.update({
    where: { id: balance.id },
    data: {
      quantityBase: { decrement: qtyBase },
    },
  });
}

export async function creditInventoryBalance(
  tx: Prisma.TransactionClient,
  params: {
    organizationId: string;
    warehouseId: string;
    variantId: string;
    batchId: string | null;
    qtyBase: number;
    reorderLevelCases?: number | null;
  }
) {
  const {
    organizationId,
    warehouseId,
    variantId,
    batchId,
    qtyBase,
    reorderLevelCases,
  } = params;

  if (qtyBase <= 0) {
    return;
  }

  const existing = await tx.inventoryBalance.findFirst({
    where: {
      organizationId,
      warehouseId,
      variantId,
      batchId,
    },
  });

  if (existing) {
    await tx.inventoryBalance.update({
      where: { id: existing.id },
      data: {
        quantityBase: { increment: qtyBase },
        ...(reorderLevelCases !== undefined && reorderLevelCases !== null
          ? { reorderLevelCases }
          : {}),
      },
    });
    return;
  }

  await tx.inventoryBalance.create({
    data: {
      organizationId,
      warehouseId,
      variantId,
      batchId,
      quantityBase: qtyBase,
      reservedBase: 0,
      ...(reorderLevelCases !== undefined && reorderLevelCases !== null
        ? { reorderLevelCases }
        : {}),
    },
  });
}

export async function ensureDistributorCatalogMapping(
  tx: Prisma.TransactionClient,
  params: {
    distributorId: string;
    companyId: string;
    companyVariantId: string;
  }
): Promise<{ distVariantId: string; productLinkId: string | null }> {
  const { distributorId, companyId, companyVariantId } = params;

  const existingLink = await tx.distributorProductLink.findFirst({
    where: {
      distributorId,
      companyId,
      companyVariantId,
      isActive: true,
    },
    select: { id: true, distributorVariantId: true },
  });

  if (existingLink) {
    return {
      distVariantId: existingLink.distributorVariantId,
      productLinkId: existingLink.id,
    };
  }

  const fallbackDistVariant = await tx.productVariant.findFirst({
    where: {
      organizationId: distributorId,
      sourceVariantId: companyVariantId,
    },
    select: { id: true },
  });

  if (fallbackDistVariant) {
    const existingAnyLink = await tx.distributorProductLink.findUnique({
      where: {
        distributorId_distributorVariantId_companyVariantId: {
          distributorId,
          distributorVariantId: fallbackDistVariant.id,
          companyVariantId,
        },
      },
      select: { id: true, isActive: true },
    });

    if (existingAnyLink) {
      if (!existingAnyLink.isActive) {
        await tx.distributorProductLink.update({
          where: { id: existingAnyLink.id },
          data: { isActive: true },
        });
      }
      return {
        distVariantId: fallbackDistVariant.id,
        productLinkId: existingAnyLink.id,
      };
    }

    const createdLink = await tx.distributorProductLink.create({
      data: {
        distributorId,
        distributorVariantId: fallbackDistVariant.id,
        companyId,
        companyVariantId,
        isActive: true,
      },
      select: { id: true },
    });
    return {
      distVariantId: fallbackDistVariant.id,
      productLinkId: createdLink.id,
    };
  }

  // Auto-provision distributor catalog Product + ProductVariant + VariantUnits + DistributorProductLink
  const companyVariant = await tx.productVariant.findFirst({
    where: {
      id: companyVariantId,
      organizationId: companyId,
    },
    include: {
      product: {
        include: {
          category: true,
        },
      },
      units: true,
    },
  });

  if (!companyVariant) {
    throw new Error(
      "Company product variant could not be found for catalog mapping."
    );
  }

  let distCategoryId: string | null = null;
  if (companyVariant.product.category) {
    const compCat = companyVariant.product.category;
    const existingCat = await tx.category.findFirst({
      where: {
        organizationId: distributorId,
        code: compCat.code,
      },
      select: { id: true },
    });
    if (existingCat) {
      distCategoryId = existingCat.id;
    } else {
      const createdCat = await tx.category.create({
        data: {
          organizationId: distributorId,
          code: compCat.code,
          name: compCat.name,
          description: compCat.description,
          status: "ACTIVE",
        },
        select: { id: true },
      });
      distCategoryId = createdCat.id;
    }
  }

  let distProduct = await tx.product.findFirst({
    where: {
      organizationId: distributorId,
      sourceProductId: companyVariant.productId,
    },
    select: { id: true },
  });

  if (!distProduct) {
    distProduct = await tx.product.create({
      data: {
        organizationId: distributorId,
        categoryId: distCategoryId,
        sourceProductId: companyVariant.productId,
        name: companyVariant.product.name,
        brand: companyVariant.product.brand,
        tracksBatch: companyVariant.product.tracksBatch,
        tracksExpiry: companyVariant.product.tracksExpiry,
        status: "ACTIVE",
      },
      select: { id: true },
    });
  }

  const skuConflict = await tx.productVariant.findFirst({
    where: {
      organizationId: distributorId,
      skuCode: companyVariant.skuCode,
    },
    select: { id: true },
  });

  const resolvedSkuCode = skuConflict
    ? `${companyVariant.skuCode}-${companyVariant.id.slice(0, 6).toUpperCase()}`
    : companyVariant.skuCode;

  const createdDistVariant = await tx.productVariant.create({
    data: {
      organizationId: distributorId,
      productId: distProduct.id,
      sourceVariantId: companyVariant.id,
      skuCode: resolvedSkuCode,
      variantName: companyVariant.variantName,
      sizeValue: companyVariant.sizeValue,
      sizeUnit: companyVariant.sizeUnit,
      barcode: companyVariant.barcode,
      baseUnit: companyVariant.baseUnit,
      shelfLifeDays: companyVariant.shelfLifeDays,
      mrp: companyVariant.mrp,
      tradePrice: companyVariant.tradePrice,
      taxCode: companyVariant.taxCode,
      status: "ACTIVE",
      units: {
        create: companyVariant.units.map((u) => ({
          unitName: u.unitName,
          factorToBase: u.factorToBase,
        })),
      },
    },
    select: { id: true },
  });

  const createdLink = await tx.distributorProductLink.create({
    data: {
      distributorId,
      distributorVariantId: createdDistVariant.id,
      companyId,
      companyVariantId,
      isActive: true,
    },
    select: { id: true },
  });

  return {
    distVariantId: createdDistVariant.id,
    productLinkId: createdLink.id,
  };
}

export async function confirmDistributorDispatchReceipt(
  distributorCtx: DistributorReceiptActorContext,
  input: ConfirmDistributorDispatchReceiptInput
) {
  if (!input.lines.length) {
    throw new Error("At least one receipt line is required.");
  }

  const result = await prisma.$transaction(
    async (tx) => {
      const dispatch = await tx.dispatch.findFirst({
        where: {
          id: input.dispatchId,
          receiverOrganizationId: distributorCtx.organizationId,
        },
        include: {
          lines: {
            include: {
              batch: {
                select: {
                  id: true,
                  batchCode: true,
                  mfgDate: true,
                  expiryDate: true,
                },
              },
            },
          },
        },
      });

      if (!dispatch) {
        throw new Error("Dispatch not found for your distributor organization.");
      }
      if (!["IN_TRANSIT", "PARTIALLY_RECEIVED"].includes(dispatch.status)) {
        throw new Error(
          "This dispatch has already been completed or cancelled."
        );
      }

      const destWarehouse = await tx.warehouse.findFirst({
        where: {
          id: input.warehouseId,
          organizationId: distributorCtx.organizationId,
          status: "ACTIVE",
          type: "DISTRIBUTOR_GODOWN",
        },
        select: { id: true, name: true },
      });

      if (!destWarehouse) {
        throw new Error(
          "Destination godown is invalid or not owned by your organization."
        );
      }

      const inTransitWhId =
        dispatch.inTransitWarehouseId ||
        (await ensureInTransitWarehouse(tx, dispatch.senderOrganizationId)).id;
      const grnNumber = generateDocumentNumber("GRN");
      const receivedDate = new Date(
        input.receivedDate || new Date().toISOString().slice(0, 10)
      );

      let anyDiscrepancy = false;
      const grnLineCreates: Prisma.GoodsReceiptLineCreateWithoutGoodsReceiptInput[] =
        [];
      const distributorMovements: Array<{
        variantId: string;
        batchId: string | null;
        qtyBase: number;
      }> = [];

      for (const reqLine of input.lines) {
        const dispatchLine = dispatch.lines.find(
          (dl) => dl.id === reqLine.dispatchLineId
        );
        if (!dispatchLine) {
          throw new Error("Dispatch line not found.");
        }

        const alreadyAccounted =
          Number(dispatchLine.receivedBaseQty) +
          Number(dispatchLine.discrepancyBaseQty);
        const remainingExpected = Math.max(
          0,
          Number(dispatchLine.dispatchedBaseQty) - alreadyAccounted
        );
        const receivedQty = Math.max(0, reqLine.receivedBaseQty);
        const discrepancyQty = Math.max(0, reqLine.discrepancyBaseQty ?? 0);
        const accountedNow = receivedQty + discrepancyQty;

        if (accountedNow <= 0) {
          throw new Error(
            "Received or discrepancy quantity must be greater than zero."
          );
        }
        if (accountedNow > remainingExpected + 0.0001) {
          throw new Error(
            "Receipt quantity exceeds remaining in-transit quantity."
          );
        }

        if (discrepancyQty > 0) {
          anyDiscrepancy = true;
        }

        const { distVariantId, productLinkId } =
          await ensureDistributorCatalogMapping(tx, {
            distributorId: distributorCtx.organizationId,
            companyId: dispatch.senderOrganizationId,
            companyVariantId: dispatchLine.variantId,
          });

        let distBatchId: string | null = null;
        if (dispatchLine.batch) {
          const existingDistBatch = await tx.batch.findFirst({
            where: {
              organizationId: distributorCtx.organizationId,
              variantId: distVariantId,
              batchCode: dispatchLine.batch.batchCode,
            },
            select: { id: true },
          });
          if (existingDistBatch) {
            distBatchId = existingDistBatch.id;
          } else {
            const createdBatch = await tx.batch.create({
              data: {
                organizationId: distributorCtx.organizationId,
                variantId: distVariantId,
                batchCode: dispatchLine.batch.batchCode,
                mfgDate: dispatchLine.batch.mfgDate,
                expiryDate: dispatchLine.batch.expiryDate,
              },
              select: { id: true },
            });
            distBatchId = createdBatch.id;
          }
        }

        await debitInventoryBalance(tx, {
          organizationId: dispatch.senderOrganizationId,
          warehouseId: inTransitWhId,
          variantId: dispatchLine.variantId,
          batchId: dispatchLine.batchId,
          qtyBase: accountedNow,
          contextLabel: "Company In-Transit Stock",
        });

        if (receivedQty > 0) {
          await creditInventoryBalance(tx, {
            organizationId: distributorCtx.organizationId,
            warehouseId: destWarehouse.id,
            variantId: distVariantId,
            batchId: distBatchId,
            qtyBase: receivedQty,
          });

          distributorMovements.push({
            variantId: distVariantId,
            batchId: distBatchId,
            qtyBase: receivedQty,
          });
        }

        if (discrepancyQty > 0) {
          await tx.stockMovement.create({
            data: {
              organizationId: dispatch.senderOrganizationId,
              variantId: dispatchLine.variantId,
              batchId: dispatchLine.batchId,
              fromWarehouseId: inTransitWhId,
              toWarehouseId: null,
              movementType: "DAMAGE_WRITE_OFF",
              quantityBase: discrepancyQty,
              movementDate: receivedDate,
              referenceNo: dispatch.challanNumber,
              reasonCode: reqLine.discrepancyReason || "SHORT_RECEIVED",
              notes:
                reqLine.discrepancyNotes ||
                "Discrepancy reported at distributor receipt",
              purchaseOrderId: dispatch.purchaseOrderId,
              dispatchId: dispatch.id,
              createdById: dispatch.createdById,
            },
          });
        }

        await tx.dispatchLine.update({
          where: { id: dispatchLine.id },
          data: {
            receivedBaseQty: { increment: receivedQty },
            discrepancyBaseQty: { increment: discrepancyQty },
          },
        });

        if (dispatchLine.purchaseOrderLineId && receivedQty > 0) {
          await tx.purchaseOrderLine.update({
            where: { id: dispatchLine.purchaseOrderLineId },
            data: {
              receivedBaseQty: { increment: receivedQty },
            },
          });
        }

        grnLineCreates.push({
          dispatchLine: {
            connect: {
              id_senderOrganizationId_variantId: {
                id: dispatchLine.id,
                senderOrganizationId: dispatch.senderOrganizationId,
                variantId: dispatchLine.variantId,
              },
            },
          },
          ...(productLinkId
            ? {
                distributorProductLink: {
                  connect: {
                    id_distributorId_distributorVariantId_companyId_companyVariantId:
                      {
                        id: productLinkId,
                        distributorId: distributorCtx.organizationId,
                        distributorVariantId: distVariantId,
                        companyId: dispatch.senderOrganizationId,
                        companyVariantId: dispatchLine.variantId,
                      },
                  },
                },
              }
            : {}),
          variant: {
            connect: {
              id_organizationId: {
                id: distVariantId,
                organizationId: distributorCtx.organizationId,
              },
            },
          },
          ...(distBatchId
            ? {
                batch: {
                  connect: {
                    id_organizationId_variantId: {
                      id: distBatchId,
                      organizationId: distributorCtx.organizationId,
                      variantId: distVariantId,
                    },
                  },
                },
              }
            : {}),
          expectedBaseQty: remainingExpected,
          receivedBaseQty: receivedQty,
          discrepancyBaseQty: discrepancyQty,
          discrepancyReason: reqLine.discrepancyReason || null,
          discrepancyNotes: reqLine.discrepancyNotes || null,
        });
      }

      const goodsReceipt = await tx.goodsReceipt.create({
        data: {
          grnNumber,
          receiverOrganizationId: distributorCtx.organizationId,
          dispatchId: dispatch.id,
          purchaseOrderId: dispatch.purchaseOrderId,
          warehouseId: destWarehouse.id,
          status: anyDiscrepancy ? "COMPLETED_WITH_DISCREPANCY" : "COMPLETED",
          receivedDate,
          vehicleNo: input.vehicleNo || dispatch.vehicleNo,
          driverName: input.driverName || dispatch.driverName,
          notes: input.notes?.trim() || null,
          receivedById: distributorCtx.userId,
          lines: {
            create: grnLineCreates,
          },
        },
      });

      for (const mv of distributorMovements) {
        await tx.stockMovement.create({
          data: {
            organizationId: distributorCtx.organizationId,
            variantId: mv.variantId,
            batchId: mv.batchId,
            fromWarehouseId: null,
            toWarehouseId: destWarehouse.id,
            movementType: "GOODS_RECEIPT",
            quantityBase: mv.qtyBase,
            movementDate: receivedDate,
            referenceNo: grnNumber,
            notes: `Received from challan ${dispatch.challanNumber}`,
            purchaseOrderId: dispatch.purchaseOrderId,
            dispatchId: dispatch.id,
            goodsReceiptId: goodsReceipt.id,
            createdById: distributorCtx.userId,
          },
        });
      }

      const refreshedLines = await tx.dispatchLine.findMany({
        where: { dispatchId: dispatch.id },
      });
      const allLinesAccounted = refreshedLines.every(
        (dl) =>
          Number(dl.receivedBaseQty) + Number(dl.discrepancyBaseQty) >=
          Number(dl.dispatchedBaseQty) - 0.0001
      );
      const totalDiscrepancy = refreshedLines.reduce(
        (sum, dl) => sum + Number(dl.discrepancyBaseQty),
        0
      );

      const nextDispatchStatus = allLinesAccounted
        ? totalDiscrepancy > 0
          ? "COMPLETED_WITH_DISCREPANCY"
          : "COMPLETED"
        : "PARTIALLY_RECEIVED";

      await tx.dispatch.update({
        where: { id: dispatch.id },
        data: {
          status: nextDispatchStatus,
          completedAt: allLinesAccounted ? new Date() : null,
        },
      });

      if (dispatch.purchaseOrderId && allLinesAccounted) {
        const po = await tx.purchaseOrder.findUnique({
          where: { id: dispatch.purchaseOrderId },
          include: {
            lines: true,
            dispatches: { select: { status: true } },
          },
        });
        if (po) {
          const allLinesDispatched = po.lines.every(
            (l) =>
              Number(l.dispatchedBaseQty) >= Number(l.orderedBaseQty) - 0.0001
          );
          const allDispatchesDone = po.dispatches.every((d) =>
            ["COMPLETED", "COMPLETED_WITH_DISCREPANCY", "CANCELLED"].includes(
              d.status
            )
          );
          if (allLinesDispatched && allDispatchesDone) {
            await tx.purchaseOrder.update({
              where: { id: po.id },
              data: { status: "COMPLETED" },
            });
          }
        }
      }

      return {
        goodsReceipt,
        challanNumber: dispatch.challanNumber,
        senderOrganizationId: dispatch.senderOrganizationId,
        receiverName: dispatch.receiverOrganizationId,
      };
    },
    { timeout: 20000, maxWait: 10000 }
  );

  await recordPlatformAuditLog({
    actorUserId: distributorCtx.userId,
    organizationId: distributorCtx.organizationId,
    action: "CONFIRM_DISTRIBUTOR_GOODS_RECEIPT",
    entityType: "GoodsReceipt",
    entityId: result.goodsReceipt.id,
    metadata: {
      grnNumber: result.goodsReceipt.grnNumber,
      dispatchId: input.dispatchId,
      challanNumber: result.challanNumber,
      status: result.goodsReceipt.status,
    },
  });

  const hasDiscrepancy =
    result.goodsReceipt.status === "COMPLETED_WITH_DISCREPANCY";

  await notifyOrganizationRoles({
    organizationId: result.senderOrganizationId,
    roles: ["COMPANY_ADMIN"],
    type: hasDiscrepancy
      ? "GOODS_RECEIPT_DISCREPANCY"
      : "ORDER_STATUS",
    title: hasDiscrepancy
      ? "Goods receipt has a discrepancy"
      : "Goods receipt confirmed",
    message: `The distributor confirmed receipt for challan ${result.challanNumber} (GRN ${result.goodsReceipt.grnNumber}).${
      hasDiscrepancy ? " Some quantity is short, damaged, or wrong." : ""
    }`,
    entityType: "GoodsReceipt",
    entityId: result.goodsReceipt.id,
  });

  return result.goodsReceipt;
}
