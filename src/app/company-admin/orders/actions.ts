"use server";

import { revalidatePath } from "next/cache";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";
import {
  approveCompanyPurchaseOrder,
  createOrderLinkedDispatch,
  rejectCompanyPurchaseOrder,
} from "@/lib/company-admin/orders";

export async function approveOrderAction(orderId: string) {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { success: false as const, error: auth.error };
  }

  try {
    const updated = await approveCompanyPurchaseOrder(
      {
        userId: auth.user.id,
        organizationId: auth.organizationId,
        role: auth.user.role,
      },
      orderId
    );
    revalidatePath("/company-admin/orders");
    return { success: true as const, id: updated.id, status: updated.status };
  } catch (error) {
    return {
      success: false as const,
      error: error instanceof Error ? error.message : "Failed to approve order.",
    };
  }
}

export async function rejectOrderAction(orderId: string, reason: string) {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { success: false as const, error: auth.error };
  }

  try {
    const updated = await rejectCompanyPurchaseOrder(
      {
        userId: auth.user.id,
        organizationId: auth.organizationId,
        role: auth.user.role,
      },
      orderId,
      reason
    );
    revalidatePath("/company-admin/orders");
    return { success: true as const, id: updated.id, status: updated.status };
  } catch (error) {
    return {
      success: false as const,
      error: error instanceof Error ? error.message : "Failed to reject order.",
    };
  }
}

export async function createOrderDispatchAction(input: {
  orderId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  challanNumber?: string;
  dispatchDate?: string;
  vehicleNo?: string;
  driverName?: string;
  driverPhone?: string;
  notes?: string;
  lines: Array<{
    variantId: string;
    purchaseOrderLineId?: string;
    batchId?: string | null;
    caseQty: number;
  }>;
}) {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { success: false as const, error: auth.error };
  }

  try {
    const dispatch = await createOrderLinkedDispatch(
      {
        userId: auth.user.id,
        organizationId: auth.organizationId,
        role: auth.user.role,
      },
      input
    );
    revalidatePath("/company-admin/orders");
    revalidatePath("/company-admin/transfers");
    revalidatePath("/company-admin/inventory");
    return {
      success: true as const,
      id: dispatch.id,
      challanNumber: dispatch.challanNumber,
    };
  } catch (error) {
    return {
      success: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Failed to create order dispatch.",
    };
  }
}
