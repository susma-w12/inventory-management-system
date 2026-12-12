import { Prisma } from "@/generated/prisma/client";
import type { RecordStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";

export interface DistributorManagedBeat {
  id: string;
  code: string;
  name: string;
  area: string | null;
  status: "ACTIVE" | "INACTIVE";
  retailerCount: number;
  salesmanCount: number;
}

export type BeatServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function normalizeText(value: string | undefined | null): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

function parseBeatNumericSuffix(code: string): number {
  const match = /^BEAT-(\d+)$/i.exec(code.trim());
  return match ? Number.parseInt(match[1], 10) : 0;
}

function formatBeatCode(num: number): string {
  return `BEAT-${String(num).padStart(3, "0")}`;
}

function deriveAreaFromBeatName(beatName: string): string {
  const firstSegment = beatName.split(/[&-]/)[0]?.trim();
  return firstSegment || beatName;
}

function mapBeatRecord(row: {
  id: string;
  code: string;
  name: string;
  area: string | null;
  status: RecordStatus;
  _count: {
    retailers: number;
    salesmanAssignments: number;
  };
}): DistributorManagedBeat {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    area: row.area,
    status: row.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
    retailerCount: row._count.retailers,
    salesmanCount: row._count.salesmanAssignments,
  };
}

async function getNextBeatCodeNumber(
  tx: Prisma.TransactionClient,
  organizationId: string
): Promise<number> {
  const existing = await tx.beat.findMany({
    where: { organizationId },
    select: { code: true },
  });

  let maxNum = 0;
  for (const row of existing) {
    const num = parseBeatNumericSuffix(row.code);
    if (num > maxNum) maxNum = num;
  }
  return maxNum + 1;
}

/**
 * Lists all beats/routes for a distributor organization, including retailer and salesman counts.
 */
export async function listDistributorBeats(
  organizationId: string
): Promise<DistributorManagedBeat[]> {
  const rows = await prisma.beat.findMany({
    where: { organizationId },
    select: {
      id: true,
      code: true,
      name: true,
      area: true,
      status: true,
      _count: {
        select: {
          retailers: true,
          salesmanAssignments: true,
        },
      },
    },
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });

  return rows.map(mapBeatRecord);
}

/**
 * Creates a new beat/route for a distributor organization.
 */
export async function createDistributorBeat(params: {
  actorUserId: string;
  organizationId: string;
  name: string;
  area?: string | null;
}): Promise<BeatServiceResult<DistributorManagedBeat>> {
  const { actorUserId, organizationId } = params;
  const name = normalizeText(params.name);
  const explicitArea = normalizeText(params.area);

  if (!name) {
    return { ok: false, error: "Route name is required." };
  }
  if (name.length > 120) {
    return { ok: false, error: "Route name must be 120 characters or fewer." };
  }

  try {
    const existing = await prisma.beat.findFirst({
      where: {
        organizationId,
        name: { equals: name, mode: "insensitive" },
      },
      select: {
        id: true,
        name: true,
        status: true,
      },
    });

    if (existing) {
      if (existing.status === "INACTIVE") {
        return {
          ok: false,
          error: `Route "${existing.name}" already exists as inactive. Reactivate it from the list below.`,
        };
      }
      return {
        ok: false,
        error: `Route "${existing.name}" already exists.`,
      };
    }

    const area = explicitArea || deriveAreaFromBeatName(name);

    const created = await prisma.$transaction(async (tx) => {
      const nextNum = await getNextBeatCodeNumber(tx, organizationId);

      for (let attempt = 0; attempt < 5; attempt++) {
        const code = formatBeatCode(nextNum + attempt);
        try {
          return await tx.beat.create({
            data: {
              organizationId,
              code,
              name,
              area,
              status: "ACTIVE",
            },
            select: {
              id: true,
              code: true,
              name: true,
              area: true,
              status: true,
              _count: {
                select: {
                  retailers: true,
                  salesmanAssignments: true,
                },
              },
            },
          });
        } catch (err) {
          if (
            err instanceof Prisma.PrismaClientKnownRequestError &&
            err.code === "P2002"
          ) {
            continue;
          }
          throw err;
        }
      }

      throw new Error("Unable to allocate a unique route code. Please retry.");
    });

    await recordPlatformAuditLog({
      actorUserId,
      organizationId,
      action: "DISTRIBUTOR_BEAT_CREATED",
      entityType: "BEAT",
      entityId: created.id,
      metadata: {
        code: created.code,
        name: created.name,
        area: created.area,
        status: created.status,
      },
    });

    return { ok: true, data: mapBeatRecord(created) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to create route. Please try again.",
    };
  }
}

/**
 * Updates a beat/route's name, area, or active/inactive status.
 */
export async function updateDistributorBeat(params: {
  actorUserId: string;
  organizationId: string;
  beatId: string;
  name?: string;
  area?: string | null;
  status?: "ACTIVE" | "INACTIVE";
}): Promise<BeatServiceResult<DistributorManagedBeat>> {
  const { actorUserId, organizationId, beatId } = params;

  if (!beatId) {
    return { ok: false, error: "Route identifier is required." };
  }

  try {
    const existing = await prisma.beat.findFirst({
      where: {
        id: beatId,
        organizationId,
      },
      select: {
        id: true,
        code: true,
        name: true,
        area: true,
        status: true,
      },
    });

    if (!existing) {
      return { ok: false, error: "Route not found." };
    }

    const data: Prisma.BeatUpdateInput = {};

    if (params.name !== undefined) {
      const nextName = normalizeText(params.name);
      if (!nextName) {
        return { ok: false, error: "Route name cannot be empty." };
      }
      if (nextName.length > 120) {
        return {
          ok: false,
          error: "Route name must be 120 characters or fewer.",
        };
      }

      const duplicate = await prisma.beat.findFirst({
        where: {
          organizationId,
          id: { not: beatId },
          name: { equals: nextName, mode: "insensitive" },
        },
        select: { id: true, name: true },
      });

      if (duplicate) {
        return {
          ok: false,
          error: `Another route named "${duplicate.name}" already exists.`,
        };
      }

      data.name = nextName;
      if (params.area === undefined) {
        data.area = deriveAreaFromBeatName(nextName);
      }
    }

    if (params.area !== undefined) {
      const nextArea = normalizeText(params.area);
      data.area = nextArea || null;
    }

    if (params.status !== undefined) {
      data.status = params.status === "INACTIVE" ? "INACTIVE" : "ACTIVE";
    }

    if (Object.keys(data).length === 0) {
      return { ok: false, error: "No route changes were provided." };
    }

    const updated = await prisma.beat.update({
      where: { id: beatId },
      data,
      select: {
        id: true,
        code: true,
        name: true,
        area: true,
        status: true,
        _count: {
          select: {
            retailers: true,
            salesmanAssignments: true,
          },
        },
      },
    });

    await recordPlatformAuditLog({
      actorUserId,
      organizationId,
      action: "DISTRIBUTOR_BEAT_UPDATED",
      entityType: "BEAT",
      entityId: updated.id,
      metadata: {
        previousName: existing.name,
        previousStatus: existing.status,
        name: updated.name,
        area: updated.area,
        status: updated.status,
      },
    });

    return { ok: true, data: mapBeatRecord(updated) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to update route. Please try again.",
    };
  }
}
