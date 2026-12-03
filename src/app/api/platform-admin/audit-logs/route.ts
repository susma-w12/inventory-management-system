import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(["PLATFORM_ADMIN"]);
  if (!auth.ok) return auth.response;

  const skipRaw = Number(request.nextUrl.searchParams.get("skip") ?? "0");
  const takeRaw = Number(request.nextUrl.searchParams.get("take") ?? "250");
  const skip = Number.isFinite(skipRaw) && skipRaw >= 0 ? Math.floor(skipRaw) : 0;
  const take =
    Number.isFinite(takeRaw) && takeRaw > 0
      ? Math.min(250, Math.floor(takeRaw))
      : 250;

  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    skip,
    take: take + 1,
    include: {
      actorUser: {
        select: { firstName: true, lastName: true, email: true },
      },
      organization: {
        select: { name: true },
      },
    },
  });

  const hasMore = rows.length > take;
  const logs = rows.slice(0, take).map((log) => ({
    id: log.id,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    organizationName: log.organization?.name ?? null,
    actorName: log.actorUser
      ? `${log.actorUser.firstName} ${log.actorUser.lastName}`.trim()
      : "System",
    actorEmail: log.actorUser?.email ?? null,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    metadata: log.metadata,
    createdAt: log.createdAt.toISOString(),
  }));

  return NextResponse.json({ logs, hasMore });
}
