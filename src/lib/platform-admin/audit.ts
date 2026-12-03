import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

interface RecordAuditLogParams {
  actorUserId?: string | null;
  organizationId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Prisma.InputJsonValue;
  req?: NextRequest;
}

export async function recordPlatformAuditLog({
  actorUserId,
  organizationId = null,
  action,
  entityType,
  entityId,
  metadata,
  req,
}: RecordAuditLogParams) {
  const forwardedFor = req?.headers.get("x-forwarded-for");
  const ipAddress = forwardedFor
    ? forwardedFor.split(",")[0]?.trim() || null
    : req?.headers.get("x-real-ip") || null;
  const userAgent = req?.headers.get("user-agent") || null;

  await prisma.auditLog.create({
    data: {
      actorUserId,
      organizationId,
      action,
      entityType,
      entityId,
      metadata: metadata ?? undefined,
      ipAddress,
      userAgent,
    },
  });
}
