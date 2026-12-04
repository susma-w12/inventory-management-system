"use server";

import { revalidatePath } from "next/cache";
import { requireDistributorEcosystemContext } from "@/lib/distributor/context";
import {
  createDistributorPurchaseOrder,
  cancelDistributorPurchaseOrder,
  type CreateDistributorPurchaseOrderInput,
} from "@/lib/distributor/orders";

export async function createDistributorPurchaseOrderAction(
  input: CreateDistributorPurchaseOrderInput
): Promise<{
  ok: boolean;
  data?: { id: string; poNumber: string; totalAmountNpr: number };
  error?: string;
}> {
  try {
    const ctx = await requireDistributorEcosystemContext();
    if (!ctx.ok) {
      return { ok: false, error: ctx.error };
    }

    const created = await createDistributorPurchaseOrder(ctx.data, input);
    revalidatePath("/distributor/orders");
    revalidatePath("/company-admin/orders");

    return {
      ok: true,
      data: {
        id: created.id,
        poNumber: created.poNumber,
        totalAmountNpr: Number(created.totalAmountNpr),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to create purchase order.",
    };
  }
}

export async function cancelDistributorPurchaseOrderAction(
  orderId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const ctx = await requireDistributorEcosystemContext();
    if (!ctx.ok) {
      return { ok: false, error: ctx.error };
    }

    await cancelDistributorPurchaseOrder(ctx.data, orderId);
    revalidatePath("/distributor/orders");
    revalidatePath("/company-admin/orders");

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to cancel purchase order.",
    };
  }
}
