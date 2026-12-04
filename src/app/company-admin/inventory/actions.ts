"use server";

import { revalidatePath } from "next/cache";
import {
  addCompanyOpeningStock,
  adjustCompanyStock,
  getWarehouseStockDetails,
  listCompanyVariantMovements,
  requireCompanyAdminContext,
  type AddOpeningStockPayload,
  type AdjustCompanyStockPayload,
  type InventoryActionResult,
  type MovementHistoryItem,
  type WarehouseStockDetailData,
} from "@/lib/company-admin/inventory";

export async function addOpeningStockAction(
  payload: AddOpeningStockPayload
): Promise<InventoryActionResult<{ movementId: string }>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  try {
    const result = await addCompanyOpeningStock({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      payload,
    });

    if (result.ok) {
      revalidatePath("/company-admin/inventory");
      revalidatePath("/company-admin/warehouses");
    }

    return result;
  } catch (err) {
    console.error("[addOpeningStockAction] Failed to add opening stock:", err);
    return { ok: false, error: "Unable to record opening stock right now." };
  }
}

export async function adjustStockAction(
  payload: AdjustCompanyStockPayload
): Promise<InventoryActionResult<{ movementId: string }>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  try {
    const result = await adjustCompanyStock({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      payload,
    });

    if (result.ok) {
      revalidatePath("/company-admin/inventory");
      revalidatePath("/company-admin/warehouses");
    }

    return result;
  } catch (err) {
    console.error("[adjustStockAction] Failed to adjust stock:", err);
    return { ok: false, error: "Unable to apply stock adjustment right now." };
  }
}

export async function getVariantMovementHistoryAction(
  variantId: string
): Promise<InventoryActionResult<MovementHistoryItem[]>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  try {
    return await listCompanyVariantMovements(auth.organizationId, variantId);
  } catch (err) {
    console.error(
      "[getVariantMovementHistoryAction] Failed to load movement history:",
      err
    );
    return { ok: false, error: "Unable to load stock movement history." };
  }
}

export async function getWarehouseStockAction(
  warehouseId: string
): Promise<InventoryActionResult<WarehouseStockDetailData>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  try {
    return await getWarehouseStockDetails(auth.organizationId, warehouseId);
  } catch (err) {
    console.error("[getWarehouseStockAction] Failed to load warehouse stock:", err);
    return { ok: false, error: "Unable to load warehouse stock balances." };
  }
}
