import type { NextResponse } from "next/server";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import {
  apiAuthFailure,
  requireApiAuth,
  resolveAuthContextForSupabaseUser,
  type AuthUserProfile,
} from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Sign-in check for the live poll.
 *
 * An open page asks for the data version every 15 seconds. To keep that cheap,
 * this check verifies the session token on this server (Supabase publishes the
 * public keys for that) instead of sending the token to Supabase on every poll.
 * The user row is still read fresh on each poll, so a disabled account or a
 * moved organization takes effect at once.
 */
export async function getLiveAuthUser(): Promise<
  { ok: true; user: AuthUserProfile } | { ok: false; response: NextResponse }
> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error) {
    // The local check could not run, for example when the public keys were not
    // reachable. Fall back to the usual round trip to Supabase.
    console.warn(
      "[LiveCheck] Local token check failed, using Supabase:",
      error.message
    );
    return requireApiAuth();
  }

  const claims = data?.claims as { sub?: string; email?: string } | undefined;

  // A missing or invalid token has no claims. That gives the same 401 as a
  // missing session.
  const ctx = await resolveAuthContextForSupabaseUser(
    claims?.sub
      ? ({ id: claims.sub, email: claims.email ?? "" } as SupabaseUser)
      : null
  );

  if (ctx.reason !== "OK" || !ctx.user) {
    return { ok: false, response: apiAuthFailure(ctx) };
  }

  return { ok: true, user: ctx.user };
}
