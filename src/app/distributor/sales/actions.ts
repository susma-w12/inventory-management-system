"use server";

import { revalidatePath } from "next/cache";
import {
  createDistributorInvoice,
  type CreateDistributorInvoiceInput,
} from "@/lib/distributor/sales";
import { requireDistributorAdminContext } from "@/lib/distributor/warehouses";
import type { SecondaryInvoice } from "@/types";

export async function createDistributorInvoiceAction(
  input: CreateDistributorInvoiceInput,
): Promise<{ ok: true; data: SecondaryInvoice } | { ok: false; error: string }> {
  const auth = await requireDistributorAdminContext();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  try {
    const invoice = await createDistributorInvoice({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      input,
    });

    revalidatePath("/distributor/sales");
    revalidatePath("/distributor/retailer-orders");
    revalidatePath("/distributor/inventory");
    revalidatePath("/distributor/retailers");
    revalidatePath("/distributor");

    return { ok: true, data: invoice };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate invoice.";
    return { ok: false, error: message };
  }
}
