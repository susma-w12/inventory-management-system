import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";

const ALLOWED_STATUSES = new Set(["ACTIVE", "SUSPENDED", "INACTIVE"]);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["PLATFORM_ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const nextStatus = typeof body?.status === "string" ? body.status.toUpperCase() : "";
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";

    if (!ALLOWED_STATUSES.has(nextStatus)) {
      return NextResponse.json(
        { error: "Status must be ACTIVE, SUSPENDED, or INACTIVE." },
        { status: 400 }
      );
    }

    if (
      (nextStatus === "SUSPENDED" || nextStatus === "INACTIVE") &&
      !reason
    ) {
      return NextResponse.json(
        { error: "A reason is required when suspending or deactivating an organization." },
        { status: 400 }
      );
    }

    const org = await prisma.organization.findUnique({
      where: { id },
      select: { id: true, name: true, code: true, type: true, status: true },
    });

    if (!org) {
      return NextResponse.json(
        { error: "Organization not found." },
        { status: 404 }
      );
    }

    if (org.status === nextStatus) {
      return NextResponse.json({
        success: true,
        status: org.status,
      });
    }

    const updated = await prisma.organization.update({
      where: { id },
      data: {
        status: nextStatus as "ACTIVE" | "SUSPENDED" | "INACTIVE",
      },
      select: { id: true, status: true },
    });

    const action =
      nextStatus === "ACTIVE"
        ? org.status === "SUSPENDED"
          ? "ORGANIZATION_REACTIVATED"
          : "ORGANIZATION_ACTIVATED"
        : nextStatus === "SUSPENDED"
        ? "ORGANIZATION_SUSPENDED"
        : "ORGANIZATION_DEACTIVATED";

    await recordPlatformAuditLog({
      actorUserId: auth.user.id,
      organizationId: org.id,
      action,
      entityType: "Organization",
      entityId: org.id,
      metadata: {
        organizationName: org.name,
        organizationCode: org.code,
        organizationType: org.type,
        previousStatus: org.status,
        newStatus: nextStatus,
        reason: reason || null,
      },
      req: request,
    });

    return NextResponse.json({
      success: true,
      status: updated.status,
    });
  } catch (err) {
    console.error("[OrganizationStatus] Error:", err);
    return NextResponse.json(
      { error: "Unable to update organization status." },
      { status: 500 }
    );
  }
}
