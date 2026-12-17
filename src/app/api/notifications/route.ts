import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import {
  getNotificationSnapshot,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notifications";

export const dynamic = "force-dynamic";

/** Returns the signed-in user's notifications and unread count. */
export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const snapshot = await getNotificationSnapshot(auth.user.id, auth.user.role);
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[Notifications] Could not read notifications:", error);
    return NextResponse.json(
      { error: "Unable to load notifications." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

/** Marks one notification read, or all of them. */
export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
      notificationId?: string;
    };

    if (body.action === "read-all") {
      await markAllNotificationsRead(auth.user.id);
    } else if (body.action === "read" && body.notificationId) {
      await markNotificationRead(auth.user.id, body.notificationId);
    } else {
      return NextResponse.json(
        { error: "Action must be read or read-all." },
        { status: 400 }
      );
    }

    const snapshot = await getNotificationSnapshot(auth.user.id, auth.user.role);
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[Notifications] Could not update notifications:", error);
    return NextResponse.json(
      { error: "Unable to update notifications." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
