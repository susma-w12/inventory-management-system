"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth/session";
import {
  createSalesmanRetailerOrder,
  type CreateSalesmanRetailerOrderInput,
  type SalesmanOrderDto,
} from "@/lib/salesman/orders";

export async function createSalesmanOrderAction(
  input: CreateSalesmanRetailerOrderInput
): Promise<
  | { ok: true; order: SalesmanOrderDto }
  | { ok: false; error: string }
> {
  try {
    const user = await requireAuth(["SALESMAN"]);
    if (!user.organizationId) {
      return {
        ok: false,
        error: "Your salesman account is not linked to a distributor organization.",
      };
    }

    const order = await createSalesmanRetailerOrder({
      actorUserId: user.id,
      organizationId: user.organizationId,
      input,
    });

    revalidatePath("/salesman");
    revalidatePath("/salesman/orders");
    revalidatePath("/salesman/orders/new");
    revalidatePath("/distributor/retailer-orders");
    revalidatePath("/distributor/retailers");

    return { ok: true, order };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to create retailer order.",
    };
  }
}
