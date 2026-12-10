"use server";

import { revalidatePath } from "next/cache";
import { requireDistributorAdminContext } from "@/lib/distributor/warehouses";
import {
  createDistributorRetailer,
  importDistributorRetailers,
  listDistributorRetailersData,
  updateDistributorRetailer,
  type CreateDistributorRetailerInput,
  type DistributorRetailersData,
  type ImportDistributorRetailerRowInput,
  type UpdateDistributorRetailerInput,
} from "@/lib/distributor/retailers";

function revalidateRetailerPaths() {
  revalidatePath("/distributor/retailers");
  revalidatePath("/distributor/salesmen");
  revalidatePath("/salesman/retailers");
}

export async function createRetailerAction(
  input: CreateDistributorRetailerInput
): Promise<
  | {
      ok: true;
      data: {
        id: string;
        code: string;
        name: string;
        directory: DistributorRetailersData;
      };
    }
  | { ok: false; error: string }
> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const result = await createDistributorRetailer({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    input,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateRetailerPaths();
  const directory = await listDistributorRetailersData(ctx.organizationId);

  return {
    ok: true,
    data: {
      ...result.data,
      directory,
    },
  };
}

export async function updateRetailerAction(
  retailerId: string,
  input: UpdateDistributorRetailerInput
): Promise<
  | {
      ok: true;
      data: {
        id: string;
        code: string;
        name: string;
        directory: DistributorRetailersData;
      };
    }
  | { ok: false; error: string }
> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const result = await updateDistributorRetailer({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    retailerId,
    input,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateRetailerPaths();
  const directory = await listDistributorRetailersData(ctx.organizationId);

  return {
    ok: true,
    data: {
      ...result.data,
      directory,
    },
  };
}

export async function importRetailersAction(
  rows: ImportDistributorRetailerRowInput[]
): Promise<
  | {
      ok: true;
      data: {
        importedCount: number;
        directory: DistributorRetailersData;
      };
    }
  | { ok: false; error: string }
> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const result = await importDistributorRetailers({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    rows,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateRetailerPaths();
  const directory = await listDistributorRetailersData(ctx.organizationId);

  return {
    ok: true,
    data: {
      importedCount: result.data.importedCount,
      directory,
    },
  };
}
