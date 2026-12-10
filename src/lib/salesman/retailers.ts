import { prisma } from "@/lib/prisma";
import type { AuthUserProfile } from "@/lib/auth/session";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";

export interface SalesmanAssignedBeatItem {
  id: string;
  code: string;
  name: string;
  area: string | null;
}

export interface SalesmanPortalRetailerItem {
  id: string;
  code: string;
  shopName: string;
  proprietorName: string;
  phone: string;
  area: string;
  address: string;
  beatId: string | null;
  beatName: string | null;
  channelType: string;
  lastVisitedLabel: string;
}

export interface SalesmanRetailersPortalData {
  retailers: SalesmanPortalRetailerItem[];
  assignedBeats: SalesmanAssignedBeatItem[];
}

export interface CreateSalesmanRetailerInput {
  shopName: string;
  proprietorName: string;
  phone: string;
  area: string;
  address: string;
  beatId?: string | null;
  channelType?: string;
}

export async function listSalesmanAssignedRetailersAndBeats(
  authUser: AuthUserProfile
): Promise<SalesmanRetailersPortalData> {
  if (!authUser.organizationId || authUser.role !== "SALESMAN") {
    throw new Error("Unauthorized salesman context.");
  }

  const organizationId = authUser.organizationId;

  const [retailers, beatAssignments, profile] = await Promise.all([
    prisma.retailer.findMany({
      where: {
        organizationId,
        assignedSalesmanId: authUser.id,
        status: "ACTIVE",
      },
      select: {
        id: true,
        code: true,
        name: true,
        proprietorName: true,
        phone: true,
        area: true,
        address: true,
        landmark: true,
        beatId: true,
        beat: {
          select: {
            id: true,
            name: true,
          },
        },
        assignedAt: true,
        updatedAt: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.salesmanBeatAssignment.findMany({
      where: {
        organizationId,
        salesmanId: authUser.id,
        beat: { status: "ACTIVE" },
      },
      select: {
        beat: {
          select: {
            id: true,
            code: true,
            name: true,
            area: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.salesmanProfile.findUnique({
      where: { userId: authUser.id },
      select: {
        assignedBeat: {
          select: {
            id: true,
            code: true,
            name: true,
            area: true,
            status: true,
          },
        },
      },
    }),
  ]);

  const beatMap = new Map<string, SalesmanAssignedBeatItem>();
  for (const ba of beatAssignments) {
    beatMap.set(ba.beat.id, ba.beat);
  }
  if (
    beatMap.size === 0 &&
    profile?.assignedBeat &&
    profile.assignedBeat.status === "ACTIVE"
  ) {
    beatMap.set(profile.assignedBeat.id, {
      id: profile.assignedBeat.id,
      code: profile.assignedBeat.code,
      name: profile.assignedBeat.name,
      area: profile.assignedBeat.area,
    });
  }

  const mappedRetailers: SalesmanPortalRetailerItem[] = retailers.map((r) => ({
    id: r.id,
    code: r.code,
    shopName: r.name,
    proprietorName: r.proprietorName ?? "—",
    phone: r.phone,
    area: r.area,
    address: r.address,
    beatId: r.beatId,
    beatName: r.beat?.name ?? null,
    channelType: r.landmark?.trim() || "Retail Outlet",
    lastVisitedLabel: r.assignedAt
      ? `Assigned ${r.assignedAt.toISOString().split("T")[0]}`
      : "Assigned",
  }));

  return {
    retailers: mappedRetailers,
    assignedBeats: Array.from(beatMap.values()),
  };
}

async function generateNextRetailerCode(
  organizationId: string,
  area: string
): Promise<string> {
  const prefix =
    area
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, "")
      .slice(0, 3) || "RTL";

  const count = await prisma.retailer.count({
    where: { organizationId },
  });

  for (let i = 1; i <= 20; i += 1) {
    const candidate = `RET-${prefix}-${String(count + i).padStart(3, "0")}`;
    const existing = await prisma.retailer.findUnique({
      where: {
        organizationId_code: {
          organizationId,
          code: candidate,
        },
      },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
  }

  return `RET-${prefix}-${Date.now().toString().slice(-5)}`;
}

export async function createSalesmanRetailer(
  authUser: AuthUserProfile,
  input: CreateSalesmanRetailerInput
): Promise<
  | { ok: true; data: SalesmanPortalRetailerItem }
  | { ok: false; error: string }
> {
  if (!authUser.organizationId || authUser.role !== "SALESMAN") {
    return { ok: false, error: "Unauthorized salesman context." };
  }

  const organizationId = authUser.organizationId;
  const shopName = input.shopName?.trim() ?? "";
  const proprietorName = input.proprietorName?.trim() ?? "";
  const phone = input.phone?.trim() ?? "";
  const area = input.area?.trim() ?? "";
  const address = input.address?.trim() ?? "";
  const channelType = input.channelType?.trim() || "Kirana Store";

  if (!shopName || !proprietorName || !phone || !area || !address) {
    return { ok: false, error: "Please fill in all required retailer fields." };
  }

  let resolvedBeatId: string | null = null;
  let resolvedBeatName: string | null = null;

  if (input.beatId && input.beatId.trim()) {
    const beat = await prisma.beat.findFirst({
      where: {
        id: input.beatId.trim(),
        organizationId,
        status: "ACTIVE",
      },
      select: { id: true, name: true },
    });
    if (!beat) {
      return {
        ok: false,
        error: "Selected beat does not belong to your distributor organization.",
      };
    }
    resolvedBeatId = beat.id;
    resolvedBeatName = beat.name;
  } else {
    // Auto-associate an existing beat in the same distributor if area matches beat name/area
    const matchingBeat = await prisma.beat.findFirst({
      where: {
        organizationId,
        status: "ACTIVE",
        OR: [
          { name: { equals: area, mode: "insensitive" } },
          { area: { equals: area, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true },
    });
    if (matchingBeat) {
      resolvedBeatId = matchingBeat.id;
      resolvedBeatName = matchingBeat.name;
    }
  }

  const code = await generateNextRetailerCode(organizationId, area);
  const now = new Date();

  const created = await prisma.retailer.create({
    data: {
      organizationId,
      beatId: resolvedBeatId,
      assignedSalesmanId: authUser.id,
      assignedAt: now,
      code,
      name: shopName,
      proprietorName,
      phone,
      area,
      address,
      landmark: channelType,
      status: "ACTIVE",
    },
    select: {
      id: true,
      code: true,
      name: true,
      proprietorName: true,
      phone: true,
      area: true,
      address: true,
      landmark: true,
      beatId: true,
    },
  });

  await recordPlatformAuditLog({
    actorUserId: authUser.id,
    organizationId,
    action: "RETAILER_CREATED_BY_SALESMAN",
    entityType: "Retailer",
    entityId: created.id,
    metadata: {
      code: created.code,
      name: created.name,
      beatId: resolvedBeatId,
      beatName: resolvedBeatName,
      assignedSalesmanId: authUser.id,
    },
  });

  return {
    ok: true,
    data: {
      id: created.id,
      code: created.code,
      shopName: created.name,
      proprietorName: created.proprietorName ?? proprietorName,
      phone: created.phone,
      area: created.area,
      address: created.address,
      beatId: created.beatId,
      beatName: resolvedBeatName,
      channelType: created.landmark?.trim() || channelType,
      lastVisitedLabel: "Just added",
    },
  };
}
