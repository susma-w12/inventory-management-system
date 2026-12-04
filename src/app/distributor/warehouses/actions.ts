"use server";

import { revalidatePath } from "next/cache";
import {
  createDistributorWarehouse,
  requireDistributorAdminContext,
  setDistributorWarehouseStatus,
  updateDistributorWarehouse,
  type DistributorWarehouseActionResult,
  type DistributorWarehouseItem,
  type DistributorWarehouseMutationPayload,
} from "@/lib/distributor/warehouses";

export async function createDistributorWarehouseAction(
  payload: DistributorWarehouseMutationPayload
): Promise<DistributorWarehouseActionResult<DistributorWarehouseItem>> {
  const auth = await requireDistributorAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const result = await createDistributorWarehouse({
    actorUserId: auth.user.id,
    organizationId: auth.organizationId,
    payload,
  });

  if (result.ok) {
    revalidatePath("/distributor/warehouses");
  }

  return result;
}

export async function updateDistributorWarehouseAction(
  warehouseId: string,
  payload: DistributorWarehouseMutationPayload
): Promise<DistributorWarehouseActionResult<DistributorWarehouseItem>> {
  const auth = await requireDistributorAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const result = await updateDistributorWarehouse({
    actorUserId: auth.user.id,
    organizationId: auth.organizationId,
    warehouseId,
    payload,
  });

  if (result.ok) {
    revalidatePath("/distributor/warehouses");
  }

  return result;
}

export async function toggleDistributorWarehouseStatusAction(
  warehouseId: string,
  nextStatus: "ACTIVE" | "INACTIVE"
): Promise<DistributorWarehouseActionResult<DistributorWarehouseItem>> {
  const auth = await requireDistributorAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const result = await setDistributorWarehouseStatus({
    actorUserId: auth.user.id,
    organizationId: auth.organizationId,
    warehouseId,
    nextStatus,
  });

  if (result.ok) {
    revalidatePath("/distributor/warehouses");
  }

  return result;
}
