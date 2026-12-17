import { getLiveAuthUser } from "@/lib/live/auth";
import { getNotificationSnapshot } from "@/lib/notifications";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// The server checks the notification table this often and pushes a snapshot
// when something changed. EventSource reconnects by itself if the stream drops.
const POLL_INTERVAL_MS = 4_000;

/**
 * Live notification stream (Server-Sent Events).
 *
 * The open page keeps one connection. Each time a new notification row exists,
 * or a row is marked read in another tab, the server sends the current list and
 * unread count. A short ping keeps the connection alive while nothing happens.
 */
export async function GET(request: Request) {
  const auth = await getLiveAuthUser();
  if (!auth.ok) return auth.response;

  const { id: userId, role } = auth.user;
  const encoder = new TextEncoder();

  let interval: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let lastFingerprint = "";

      const send = (event: string, data: unknown) => {
        if (closed) return;
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      const close = () => {
        if (closed) return;
        closed = true;
        if (interval) {
          clearInterval(interval);
          interval = null;
        }
        try {
          controller.close();
        } catch {
          // The client already closed the stream.
        }
      };

      const tick = async () => {
        if (closed) return;
        try {
          const snapshot = await getNotificationSnapshot(userId, role);
          if (closed) return;

          const newest = snapshot.items[0];
          const fingerprint = `${snapshot.unreadCount}:${newest?.id ?? ""}:${
            newest?.isRead ? 1 : 0
          }:${snapshot.items.filter((item) => !item.isRead).length}`;

          if (fingerprint !== lastFingerprint) {
            lastFingerprint = fingerprint;
            send("notifications", snapshot);
          } else {
            send("ping", { at: new Date().toISOString() });
          }
        } catch (error) {
          console.error("[Notifications] Stream check failed:", error);
          send("error", { message: "Unable to read notifications." });
        }
      };

      request.signal.addEventListener("abort", close);

      void tick();
      interval = setInterval(() => {
        void tick();
      }, POLL_INTERVAL_MS);
    },
    cancel() {
      closed = true;
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
