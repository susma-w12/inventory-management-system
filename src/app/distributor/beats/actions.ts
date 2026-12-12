"use server";

import { revalidatePath } from "next/cache";
import { requireDistributorAdminContext } from "@/lib/distributor/warehouses";
import {
  createDistributorBeat,
  listDistributorBeats,
  updateDistributorBeat,
  type BeatServiceResult,
  type DistributorManagedBeat,
} from "@/lib/distributor/beats";

function revalidateRoutePages() {
  revalidatePath("/distributor/salesmen");
  revalidatePath("/distributor/retailers");
  revalidatePath("/salesman/retailers");
}

export async function listBeatsAction(): Promise<
  BeatServiceResult<DistributorManagedBeat[]>
> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    const beats = await listDistributorBeats(ctx.organizationId);
    return { ok: true, data: beats };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to load routes.",
    };
  }
}

export async function createBeatAction(input: {
  name: string;
  area?: string | null;
}): Promise<BeatServiceResult<DistributorManagedBeat>> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const res = await createDistributorBeat({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    name: input.name,
    area: input.area,
  });

  if (res.ok) {
    revalidateRoutePages();
  }
  return res;
}

export async function updateBeatAction(input: {
  beatId: string;
  name?: string;
  area?: string | null;
  status?: "ACTIVE" | "INACTIVE";
}): Promise<BeatServiceResult<DistributorManagedBeat>> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  const res = await updateDistributorBeat({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    beatId: input.beatId,
    name: input.name,
    area: input.area,
    status: input.status,
  });

  if (res.ok) {
    revalidateRoutePages();
  }
  return res;
}
