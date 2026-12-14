import { NextResponse } from "next/server";
import { getLiveAuthUser } from "@/lib/live/auth";
import { getLiveVersion } from "@/lib/live/version";

export const dynamic = "force-dynamic";

/**
 * Small change check that open pages poll.
 *
 * It returns a short fingerprint of the data the signed-in user can see. The
 * page compares it with the previous answer and asks for fresh data only when
 * the fingerprint changed.
 */
export async function GET() {
  // Checks the session token on this server, so most polls do not send a
  // request to Supabase. The user row is still read fresh on each poll.
  const auth = await getLiveAuthUser();
  if (!auth.ok) return auth.response;

  try {
    const version = await getLiveVersion(auth.user);
    return NextResponse.json(
      { version, checkedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[LiveCheck] Could not read the data version:", error);
    return NextResponse.json(
      { error: "Version check failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
