import React from "react";
import { prisma } from "@/lib/prisma";
import {
  AuditLogsClient,
  SerializedAuditLog,
} from "@/components/platform-admin/AuditLogsClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminAuditLogsPage() {
  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 251,
    include: {
      actorUser: {
        select: { firstName: true, lastName: true, email: true },
      },
      organization: {
        select: { name: true },
      },
    },
  });

  const hasMore = rows.length > 250;
  const serialized: SerializedAuditLog[] = rows.slice(0, 250).map((log) => ({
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

  return <AuditLogsClient initialLogs={serialized} initialHasMore={hasMore} />;
}
