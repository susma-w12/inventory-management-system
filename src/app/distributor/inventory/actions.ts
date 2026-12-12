"use server";

import { revalidatePath } from "next/cache";
import type {
  AddOpeningStockPayload,
  InventoryActionResult,
} from "@/lib/company-admin/inventory";
import { requireDistributorEcosystemContext } from "@/lib/distributor/context";
import {
  addDistributorOpeningStock,
  importDistributorOpeningStock,
} from "@/lib/distributor/inventory";

export async function addDistributorOpeningStockAction(
  payload: AddOpeningStockPayload
): Promise<InventoryActionResult<{ movementId: string }>> {
  const ctx = await requireDistributorEcosystemContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  try {
    const result = await addDistributorOpeningStock({
      ctx: ctx.data,
      payload,
    });

    if (result.ok) {
      revalidatePath("/distributor/inventory");
      revalidatePath("/distributor/warehouses");
      revalidatePath("/distributor");
    }

    return result;
  } catch (err) {
    console.error(
      "[addDistributorOpeningStockAction] Failed to add opening stock:",
      err
    );
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "P2028") {
      return {
        ok: false,
        error: "Database transaction timed out. Please try again.",
      };
    }
    return { ok: false, error: "Unable to record opening stock right now." };
  }
}

export async function importDistributorOpeningStockAction(
  rows: AddOpeningStockPayload[]
): Promise<InventoryActionResult<{ importedCount: number }>> {
  const ctx = await requireDistributorEcosystemContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  try {
    const result = await importDistributorOpeningStock({
      ctx: ctx.data,
      rows,
    });

    if (result.ok) {
      revalidatePath("/distributor/inventory");
      revalidatePath("/distributor/warehouses");
      revalidatePath("/distributor");
    }

    return result;
  } catch (err) {
    console.error(
      "[importDistributorOpeningStockAction] Failed to import opening stock:",
      err
    );
    return { ok: false, error: "Unable to import opening stock right now." };
  }
}
