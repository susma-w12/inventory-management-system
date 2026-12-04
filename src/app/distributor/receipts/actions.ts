"use server";

import { revalidatePath } from "next/cache";
import { requireDistributorEcosystemContext } from "@/lib/distributor/context";
import {
  confirmDistributorReceiptByDistributor,
  type ConfirmDistributorReceiptActionInput,
} from "@/lib/distributor/receipts";

export async function confirmDistributorReceiptAction(
  input: ConfirmDistributorReceiptActionInput
): Promise<{
  ok: boolean;
  data?: { grnId: string; grnNumber: string; status: string };
  error?: string;
}> {
  try {
    const ctx = await requireDistributorEcosystemContext();
    if (!ctx.ok) {
      return { ok: false, error: ctx.error };
    }

    const grn = await confirmDistributorReceiptByDistributor(ctx.data, input);

    revalidatePath("/distributor/receipts");
    revalidatePath("/distributor/inventory");
    revalidatePath("/distributor/orders");
    revalidatePath("/company-admin/transfers");
    revalidatePath("/company-admin/orders");
    revalidatePath("/company-admin/inventory");

    return {
      ok: true,
      data: {
        grnId: grn.id,
        grnNumber: grn.grnNumber,
        status: grn.status,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to confirm goods receipt.",
    };
  }
}
