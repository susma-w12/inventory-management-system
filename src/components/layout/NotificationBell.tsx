"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Truck,
  AlertTriangle,
  Package,
  Info,
  BellOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  entityType: string | null;
  entityId: string | null;
  isRead: boolean;
  createdAt: string;
  href: string | null;
}

interface NotificationSnapshot {
  items: NotificationItem[];
  unreadCount: number;
}

function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";

  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return "just now";

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function NotificationIcon({ type }: { type: string }) {
  const className = "w-4 h-4 shrink-0 mt-0.5";

  switch (type) {
    case "DISPATCH_ALERT":
      return <Truck className={cn(className, "text-[#22A2EA]")} />;
    case "GOODS_RECEIPT_DISCREPANCY":
    case "EXPIRY_ALERT":
    case "LOW_STOCK":
      return <AlertTriangle className={cn(className, "text-[#F42902]")} />;
    case "ORDER_STATUS":
      return <Package className={cn(className, "text-[#F97316]")} />;
    case "APPLICATION_STATUS":
    case "INVITATION":
    case "CONNECTION_REQUEST":
      return <CheckCircle2 className={cn(className, "text-[#45C70A]")} />;
    default:
      return <Info className={cn(className, "text-[#64748B]")} />;
  }
}

/**
 * The notification bell. It keeps a live connection to the server and shows new
 * notifications as soon as they are written, in every portal.
 */
export function NotificationBell({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const applySnapshot = useCallback((snapshot: NotificationSnapshot) => {
    if (!Array.isArray(snapshot.items)) return;
    setItems(snapshot.items);
    setUnreadCount(
      typeof snapshot.unreadCount === "number"
        ? snapshot.unreadCount
        : snapshot.items.filter((item) => !item.isRead).length
    );
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      if (!response.ok) return;
      applySnapshot((await response.json()) as NotificationSnapshot);
    } catch {
      // The live stream tries again. Keep the last list on screen.
    }
  }, [applySnapshot]);

  // First load and the live stream.
  useEffect(() => {
    void refresh();

    if (typeof EventSource === "undefined") {
      const timer = setInterval(() => {
        void refresh();
      }, 15_000);
      return () => clearInterval(timer);
    }

    const source = new EventSource("/api/notifications/stream");

    const handleSnapshot = (event: MessageEvent<string>) => {
      try {
        applySnapshot(JSON.parse(event.data) as NotificationSnapshot);
      } catch {
        // Ignore a malformed event. The next event carries a full list.
      }
    };

    source.addEventListener("notifications", handleSnapshot as EventListener);

    return () => {
      source.removeEventListener(
        "notifications",
        handleSnapshot as EventListener
      );
      source.close();
    };
  }, [applySnapshot, refresh]);

  // Close the panel on an outside click.
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const markAllRead = async () => {
    // Update the bell at once, then save.
    setItems((current) => current.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);

    try {
      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read-all" }),
      });
      if (response.ok) {
        applySnapshot((await response.json()) as NotificationSnapshot);
      }
    } catch {
      void refresh();
    }
  };

  const openNotification = async (item: NotificationItem) => {
    setOpen(false);

    if (!item.isRead) {
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, isRead: true } : entry
        )
      );
      setUnreadCount((count) => Math.max(0, count - 1));

      try {
        await fetch("/api/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "read", notificationId: item.id }),
        });
      } catch {
        // Not critical. The read state stays local for this session.
      }
    }

    if (item.href) {
      router.push(item.href);
      router.refresh();
    }
  };

  const isDark = variant === "dark";

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "relative p-2 rounded-lg transition-colors",
          isDark
            ? "text-white/80 hover:text-white hover:bg-white/15"
            : "text-[#64748B] hover:text-[#162B4C] hover:bg-[#F0F1F9]"
        )}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            className={cn(
              "absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F42902] text-white text-[10px] font-bold leading-4 text-center",
              isDark ? "ring-2 ring-[#162B4C]" : "ring-2 ring-[#FCFBFD]"
            )}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-2rem))] bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl shadow-xl z-50 text-xs overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-[#E2E5EF]">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#162B4C]">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEECE8] text-[#F42902]">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="text-[10px] text-[#22A2EA] font-semibold hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading ? (
              <p className="px-3 py-6 text-center text-[#64748B]">
                Loading notifications…
              </p>
            ) : items.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <BellOff className="w-5 h-5 mx-auto text-[#94A3B8]" />
                <p className="mt-2 font-medium text-[#162B4C]">
                  No notifications yet
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  You are all caught up.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E5EF]">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => void openNotification(item)}
                      className={cn(
                        "w-full text-left px-3 py-2.5 flex gap-2.5 transition-colors hover:bg-[#F0F1F9]",
                        item.isRead ? "bg-transparent" : "bg-[#F0F1F9]/60"
                      )}
                    >
                      <NotificationIcon type={item.type} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-[#162B4C] leading-snug">
                            {item.title}
                          </p>
                          {!item.isRead && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#22A2EA] shrink-0 mt-1"
                              aria-label="Unread"
                            />
                          )}
                        </div>
                        <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug break-words">
                          {item.message}
                        </p>
                        <p className="text-[10px] text-[#94A3B8] mt-1">
                          {formatRelativeTime(item.createdAt)}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
