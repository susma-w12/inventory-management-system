import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  resolveAuthContextForSupabaseUser,
  syncUserLoginMetadata,
} from "@/lib/auth/session";
import { resolveSafeRedirectForRole } from "@/lib/auth/roles";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("next");

  if (!tokenHash || !type) {
    return NextResponse.redirect(`${origin}/login?error=invalid_confirmation_link`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.verifyOtp({
    type,
    token_hash: tokenHash,
  });

  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  if (type === "recovery") {
    return NextResponse.redirect(`${origin}/reset-password`);
  }

  const ctx = await resolveAuthContextForSupabaseUser(data.user ?? null);
  if (ctx.reason === "OK" && ctx.user && ctx.supabaseUser) {
    await syncUserLoginMetadata(
      ctx.user.id,
      ctx.supabaseUser.email_confirmed_at ?? null
    );
    const target = resolveSafeRedirectForRole(ctx.user.role, next);
    return NextResponse.redirect(`${origin}${target}`);
  }

  if (ctx.reason === "PENDING_APPROVAL" || ctx.reason === "ORG_NOT_ACTIVE") {
    return NextResponse.redirect(`${origin}/pending-approval`);
  }

  return NextResponse.redirect(`${origin}/login`);
}
