"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

// How often an open page checks the small change endpoint, in milliseconds.
const CHECK_INTERVAL_MS = 15_000;

function formatTime(date: Date) {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/**
 * Keeps the open page fresh without a full page reload.
 *
 * Every 15 seconds the page asks `/api/live/version` for a small fingerprint of
 * the data. If the fingerprint changed, `router.refresh()` asks the server for
 * the current route again. React merges the new data into the page, so only the
 * parts that changed update. Scroll position, open dialogs and typed text stay.
 * If nothing changed, the page sends no page request at all.
 *
 * The timer runs only while the tab is visible, and the page checks at once
 * when the user comes back to the tab.
 */
export function LiveRefresh() {
  const router = useRouter();
  const lastVersion = useRef<string | null>(null);
  const inFlight = useRef(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const check = useCallback(async () => {
    if (inFlight.current) return;
    if (document.visibilityState !== "visible") return;

    inFlight.current = true;
    setIsChecking(true);

    try {
      const res = await fetch("/api/live/version", { cache: "no-store" });
      if (!res.ok) return;

      const data: { version?: string } = await res.json();
      if (typeof data.version !== "string") return;

      setLastCheckedAt(new Date());
      const previous = lastVersion.current;
      lastVersion.current = data.version;

      if (previous !== null && previous !== data.version) {
        router.refresh();
      }
    } catch {
      // Ignore network errors. The next check tries again.
    } finally {
      inFlight.current = false;
      setIsChecking(false);
    }
  }, [router]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;

    const stopTimer = () => {
      if (timer === null) return;
      clearInterval(timer);
      timer = null;
    };

    const startTimer = () => {
      if (timer !== null) return;
      timer = setInterval(() => {
        void check();
      }, CHECK_INTERVAL_MS);
    };

    const handleHidden = () => {
      if (document.visibilityState !== "visible") stopTimer();
    };

    const handleVisible = () => {
      if (document.visibilityState !== "visible") return;
      startTimer();
      void check();
    };

    startTimer();
    void check();
    document.addEventListener("visibilitychange", handleVisible);
    document.addEventListener("visibilitychange", handleHidden);
    window.addEventListener("focus", handleVisible);

    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", handleVisible);
      document.removeEventListener("visibilitychange", handleHidden);
      window.removeEventListener("focus", handleVisible);
    };
  }, [check]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-20 left-4 z-40 md:bottom-4 md:left-auto md:right-4"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E5EF] bg-[#FCFBFD]/95 px-2.5 py-1 text-[10px] font-medium text-[#64748B] shadow-sm">
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            isChecking ? "bg-[#22A2EA]" : "bg-[#45C70A]"
          )}
        />
        {lastCheckedAt ? `Updated ${formatTime(lastCheckedAt)}` : "Checking…"}
      </span>
    </div>
  );
}
