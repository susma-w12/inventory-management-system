import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["PLATFORM_ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const newPassword =
      typeof body?.newPassword === "string" ? body.newPassword : "";
    const confirmPassword =
      typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "Passwords do not match." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.auth.admin.updateUserById(auth.user.id, {
      password: newPassword,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to update password." },
        { status: 400 }
      );
    }

    await recordPlatformAuditLog({
      actorUserId: auth.user.id,
      action: "PLATFORM_ADMIN_PASSWORD_UPDATED",
      entityType: "User",
      entityId: auth.user.id,
      metadata: { email: auth.user.email },
      req: request,
    });

    return NextResponse.json({
      success: true,
      message: "Password updated successfully.",
    });
  } catch (err) {
    console.error("[PlatformAdminPassword] Error:", err);
    return NextResponse.json(
      { error: "Unable to update password." },
      { status: 500 }
    );
  }
}
