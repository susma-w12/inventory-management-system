import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { consumeRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { validatePasswordStrength } from "@/lib/validations/auth";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";

const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, "Current password is required."),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters long."),
});

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["SALESMAN"]);
    if (!auth.ok) {
      return auth.response;
    }

    const ip = getClientIp(request);
    const rate = await consumeRateLimit({
      key: `salesman-change-pw:${auth.user.id}:${ip}`,
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many password change attempts. Please try again in ${rate.retryAfterSeconds} seconds.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = changePasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid password change input.",
        },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = parsed.data;

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: "New password must be different from your current password." },
        { status: 400 }
      );
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return NextResponse.json({ error: strengthError }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "Authentication service is not configured." },
        { status: 500 }
      );
    }

    // Verify current password using an isolated non-persisting Supabase client
    const verifierClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { error: signInError } = await verifierClient.auth.signInWithPassword({
      email: auth.user.email,
      password: currentPassword,
    });

    if (signInError) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const { error: updateError } =
      await supabaseAdmin.auth.admin.updateUserById(auth.user.id, {
        password: newPassword,
      });

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message || "Failed to update password." },
        { status: 500 }
      );
    }

    await recordPlatformAuditLog({
      actorUserId: auth.user.id,
      organizationId: auth.user.organizationId,
      action: "SALESMAN_PASSWORD_CHANGED",
      entityType: "User",
      entityId: auth.user.id,
      metadata: {
        email: auth.user.email,
      },
      req: request,
    });

    return NextResponse.json({
      success: true,
      message: "Password updated successfully.",
    });
  } catch (error) {
    console.error("[SalesmanChangePasswordAPI] Unexpected error:", error);
    return NextResponse.json(
      { error: "Unable to change password right now." },
      { status: 500 }
    );
  }
}
