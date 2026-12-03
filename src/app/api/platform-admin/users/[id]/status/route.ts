import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";

const ALLOWED_USER_STATUSES = new Set(["ACTIVE", "DISABLED"]);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["PLATFORM_ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const nextStatus =
      typeof body?.status === "string" ? body.status.toUpperCase() : "";
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";

    if (!ALLOWED_USER_STATUSES.has(nextStatus)) {
      return NextResponse.json(
        { error: "Status must be ACTIVE or DISABLED." },
        { status: 400 }
      );
    }

    if (nextStatus === "DISABLED" && !reason) {
      return NextResponse.json(
        { error: "A reason is required when deactivating a user account." },
        { status: 400 }
      );
    }

    if (id === auth.user.id && nextStatus !== "ACTIVE") {
      return NextResponse.json(
        { error: "You cannot deactivate your own Platform Admin account." },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        organizationId: true,
      },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (targetUser.status === nextStatus) {
      return NextResponse.json({
        success: true,
        status: targetUser.status,
      });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        status: nextStatus as "ACTIVE" | "DISABLED",
      },
      select: { id: true, status: true },
    });

    await recordPlatformAuditLog({
      actorUserId: auth.user.id,
      organizationId: targetUser.organizationId,
      action: nextStatus === "ACTIVE" ? "USER_ACTIVATED" : "USER_DEACTIVATED",
      entityType: "User",
      entityId: targetUser.id,
      metadata: {
        targetEmail: targetUser.email,
        targetRole: targetUser.role,
        previousStatus: targetUser.status,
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
    console.error("[UserStatus] Error:", err);
    return NextResponse.json(
      { error: "Unable to update user status." },
      { status: 500 }
    );
  }
}
