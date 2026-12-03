import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPasswordResetEmail } from "@/lib/email/resend";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["PLATFORM_ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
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

    const origin =
      process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

    const supabaseAdmin = createSupabaseAdminClient();
    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email: targetUser.email,
      options: {
        redirectTo: `${origin}/reset-password`,
      },
    });

    if (error || !data?.properties?.action_link) {
      return NextResponse.json(
        {
          error:
            error?.message || "Unable to generate password reset link for user.",
        },
        { status: 500 }
      );
    }

    const emailResult = await sendPasswordResetEmail({
      to: targetUser.email,
      resetUrl: data.properties.action_link,
    });

    await recordPlatformAuditLog({
      actorUserId: auth.user.id,
      organizationId: targetUser.organizationId,
      action: "USER_PASSWORD_RESET_SENT",
      entityType: "User",
      entityId: targetUser.id,
      metadata: {
        email: targetUser.email,
        role: targetUser.role,
        emailSent: emailResult.sent,
      },
      req: request,
    });

    return NextResponse.json({
      success: true,
      emailSent: emailResult.sent,
      skipped: emailResult.skipped ?? false,
    });
  } catch (err) {
    console.error("[platform-admin] password reset error:", err);
    return NextResponse.json(
      { error: "Failed to trigger password reset email." },
      { status: 500 }
    );
  }
}
