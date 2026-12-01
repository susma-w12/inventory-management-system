import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthContext, syncUserLoginMetadata } from "@/lib/auth/session";
import { getDashboardPathForRole } from "@/lib/auth/roles";
import { isValidEmail } from "@/lib/validations/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const nextPath = typeof body?.next === "string" ? body.next : null;

    if (!email || !isValidEmail(email) || !password) {
      return NextResponse.json(
        { error: "Please enter both a valid email address and password." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      const msg = error?.message?.toLowerCase() || "";
      if (msg.includes("email not confirmed")) {
        return NextResponse.json(
          {
            error: "Please verify your email address before signing in.",
            code: "EMAIL_UNVERIFIED",
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const ctx = await getAuthContext();

    if (ctx.reason === "EMAIL_UNVERIFIED") {
      return NextResponse.json(
        {
          error: "Your email address is not verified yet. Please check your inbox.",
          code: "EMAIL_UNVERIFIED",
        },
        { status: 403 }
      );
    }

    if (ctx.reason === "PENDING_APPROVAL" || ctx.reason === "ORG_NOT_ACTIVE") {
      return NextResponse.json({
        success: true,
        redirectTo: "/pending-approval",
      });
    }

    if (ctx.reason === "ACCOUNT_DISABLED" || ctx.reason === "ROLE_MISMATCH" || !ctx.user) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            "Your account is disabled or not provisioned for portal access. Contact your administrator.",
          code: ctx.reason,
        },
        { status: 403 }
      );
    }

    await syncUserLoginMetadata(
      ctx.user.id,
      data.user.email_confirmed_at ?? null
    );

    const roleHome = getDashboardPathForRole(ctx.user.role);
    const safeRedirect =
      nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
        ? nextPath
        : roleHome;

    return NextResponse.json({
      success: true,
      redirectTo: safeRedirect,
      role: ctx.user.role,
    });
  } catch (err) {
    console.error("[Login] Error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred during sign in." },
      { status: 500 }
    );
  }
}
