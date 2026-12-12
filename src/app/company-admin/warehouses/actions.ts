"use server";

import { revalidatePath } from "next/cache";
import {
  createCompanyWarehouse,
  requireCompanyAdminContext,
  setCompanyWarehouseStatus,
  updateCompanyWarehouse,
  type CompanyWarehouseItem,
  type WarehouseActionResult,
  type WarehouseMutationPayload,
} from "@/lib/company-admin/warehouses";

const WAREHOUSE_REVALIDATION_PATHS = [
  "/company-admin/warehouses",
  "/company-admin/inventory",
  "/company-admin/transfers",
  "/company-admin/orders",
  "/company-admin/reports",
] as const;

function revalidateWarehousePaths() {
  for (const path of WAREHOUSE_REVALIDATION_PATHS) {
    revalidatePath(path);
  }
}

export async function createWarehouseAction(
  payload: WarehouseMutationPayload
): Promise<WarehouseActionResult<CompanyWarehouseItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  try {
    const result = await createCompanyWarehouse({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      payload,
    });

    if (result.ok) {
      revalidateWarehousePaths();
    }

    return result;
  } catch (err) {
    console.error("[createWarehouseAction] Failed to create warehouse:", err);
    return { ok: false, error: "Unable to create warehouse right now." };
  }
}

export async function updateWarehouseAction(
  warehouseId: string,
  payload: WarehouseMutationPayload
): Promise<WarehouseActionResult<CompanyWarehouseItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  try {
    const result = await updateCompanyWarehouse({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      warehouseId,
      payload,
    });

    if (result.ok) {
      revalidateWarehousePaths();
    }

    return result;
  } catch (err) {
    console.error("[updateWarehouseAction] Failed to update warehouse:", err);
    return { ok: false, error: "Unable to update warehouse right now." };
  }
}

export async function toggleWarehouseStatusAction(
  warehouseId: string,
  nextStatus: "ACTIVE" | "INACTIVE"
): Promise<WarehouseActionResult<CompanyWarehouseItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  try {
    const result = await setCompanyWarehouseStatus({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      warehouseId,
      nextStatus,
    });

    if (result.ok) {
      revalidateWarehousePaths();
    }

    return result;
  } catch (err) {
    console.error("[toggleWarehouseStatusAction] Failed to update status:", err);
    return {
      ok: false,
      error: "Unable to update warehouse status right now.",
    };
  }
}
