import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  resolveAuthContextForSupabaseUser,
  syncUserLoginMetadata,
} from "@/lib/auth/session";
import { resolveSafeRedirectForRole } from "@/lib/auth/roles";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next");
  const origin = requestUrl.origin;

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_auth_code`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  if (next && next.startsWith("/reset-password")) {
    return NextResponse.redirect(`${origin}${next}`);
  }

  const ctx = await resolveAuthContextForSupabaseUser(data.user ?? null);

  if (!ctx.authenticated || !ctx.supabaseUser) {
    return NextResponse.redirect(`${origin}/login?error=session_failed`);
  }

  if (ctx.reason === "PENDING_APPROVAL" || ctx.reason === "ORG_NOT_ACTIVE") {
    if (ctx.pendingApplicationId || ctx.user) {
      return NextResponse.redirect(`${origin}/pending-approval`);
    }
    // Google OAuth user with no Prisma User and no pending application
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=no_account`);
  }

  if (ctx.reason === "ACCOUNT_DISABLED" || ctx.reason === "ROLE_MISMATCH" || !ctx.user) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=account_disabled`);
  }

  await syncUserLoginMetadata(
    ctx.user.id,
    ctx.supabaseUser.email_confirmed_at ?? null
  );

  const safeNext = resolveSafeRedirectForRole(ctx.user.role, next);

  return NextResponse.redirect(`${origin}${safeNext}`);
}
