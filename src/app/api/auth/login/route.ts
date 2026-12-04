import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  resolveAuthContextForSupabaseUser,
  syncUserLoginMetadata,
} from "@/lib/auth/session";
import { resolveSafeRedirectForRole } from "@/lib/auth/roles";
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
      if (
        error?.code === "email_not_confirmed" ||
        error?.message?.toLowerCase().includes("email not confirmed")
      ) {
        return NextResponse.json(
          {
            error:
              "Your email is not confirmed in Supabase Auth. Please contact your platform administrator.",
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const ctx = await resolveAuthContextForSupabaseUser(data.user);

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

    const safeRedirect = resolveSafeRedirectForRole(ctx.user.role, nextPath);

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
