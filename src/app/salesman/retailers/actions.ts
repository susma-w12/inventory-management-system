"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth/session";
import {
  createSalesmanRetailer,
  listSalesmanAssignedRetailersAndBeats,
  type CreateSalesmanRetailerInput,
  type SalesmanPortalRetailerItem,
  type SalesmanRetailersPortalData,
} from "@/lib/salesman/retailers";

export async function createSalesmanRetailerAction(
  input: CreateSalesmanRetailerInput
): Promise<
  | {
      ok: true;
      data: {
        portalData: SalesmanRetailersPortalData;
        created: SalesmanPortalRetailerItem;
      };
    }
  | { ok: false; error: string }
> {
  const user = await requireAuth(["SALESMAN"]);
  const result = await createSalesmanRetailer(user, input);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/salesman/retailers");
  revalidatePath("/distributor/salesmen");

  const portalData = await listSalesmanAssignedRetailersAndBeats(user);
  return {
    ok: true,
    data: {
      portalData,
      created: result.data,
    },
  };
}
