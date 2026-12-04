"use server";

import { revalidatePath } from "next/cache";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";
import {
  confirmInternalStockTransferReceipt,
  createDistributorDispatch,
  createInternalStockTransfer,
  type ConfirmInternalTransferReceiptInput,
  type CreateDistributorDispatchInput,
  type CreateInternalTransferInput,
} from "@/lib/company-admin/transfers";

export async function createInternalTransferAction(
  input: CreateInternalTransferInput
) {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { success: false as const, error: auth.error };
  }

  try {
    const transfer = await createInternalStockTransfer(
      {
        userId: auth.user.id,
        organizationId: auth.organizationId,
        role: auth.user.role,
      },
      input
    );
    revalidatePath("/company-admin/transfers");
    revalidatePath("/company-admin/transfers/new");
    revalidatePath("/company-admin/inventory");
    return {
      success: true as const,
      id: transfer.id,
      referenceNo: transfer.transferNumber,
    };
  } catch (error) {
    return {
      success: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Failed to create internal stock transfer.",
    };
  }
}

export async function createDistributorDispatchAction(
  input: CreateDistributorDispatchInput
) {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { success: false as const, error: auth.error };
  }

  try {
    const dispatch = await createDistributorDispatch(
      {
        userId: auth.user.id,
        organizationId: auth.organizationId,
        role: auth.user.role,
      },
      input
    );
    revalidatePath("/company-admin/transfers");
    revalidatePath("/company-admin/transfers/new");
    revalidatePath("/company-admin/inventory");
    revalidatePath("/company-admin/orders");
    return {
      success: true as const,
      id: dispatch.id,
      referenceNo: dispatch.challanNumber,
    };
  } catch (error) {
    return {
      success: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Failed to create distributor dispatch.",
    };
  }
}

export async function confirmInternalTransferReceiptAction(
  input: ConfirmInternalTransferReceiptInput
) {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return { success: false as const, error: auth.error };
  }

  try {
    const updated = await confirmInternalStockTransferReceipt(
      {
        userId: auth.user.id,
        organizationId: auth.organizationId,
        role: auth.user.role,
      },
      input
    );
    revalidatePath("/company-admin/transfers");
    revalidatePath("/company-admin/inventory");
    return {
      success: true as const,
      id: updated.id,
      status: updated.status,
    };
  } catch (error) {
    return {
      success: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Failed to confirm internal transfer receipt.",
    };
  }
}
