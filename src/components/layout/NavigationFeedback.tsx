"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import PageLoading from "./PageLoading";

/**
 * Instant feedback for a client-side navigation.
 *
 * A page with `loading.tsx` only shows its loading screen after the server
 * answers. On a first visit that answer can take a while, so the old page
 * stays on screen and the click looks ignored. This module marks the click at
 * once:
 *
 * - a thin progress bar shows on the same frame as the click,
 * - after 100 ms the content area gets a loading skeleton over it,
 * - the markers go away when the new route commits (pathname changes),
 * - a safety timer removes them if a navigation never commits.
 */

const SKELETON_DELAY_MS = 100;
const SAFETY_TIMEOUT_MS = 20_000;

interface NavigationSnapshot {
  pending: boolean;
  showSkeleton: boolean;
}

const IDLE: NavigationSnapshot = { pending: false, showSkeleton: false };

let snapshot: NavigationSnapshot = IDLE;
const listeners = new Set<() => void>();
let skeletonTimer: ReturnType<typeof setTimeout> | null = null;
let safetyTimer: ReturnType<typeof setTimeout> | null = null;

function publish(next: NavigationSnapshot) {
  if (next === snapshot) return;
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function clearTimers() {
  if (skeletonTimer !== null) {
    clearTimeout(skeletonTimer);
    skeletonTimer = null;
  }
  if (safetyTimer !== null) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
}

/** Call when a link to another page is clicked. */
export function startNavigationFeedback() {
  clearTimers();
  publish({ pending: true, showSkeleton: false });

  skeletonTimer = setTimeout(() => {
    skeletonTimer = null;
    publish({ pending: true, showSkeleton: true });
  }, SKELETON_DELAY_MS);

  safetyTimer = setTimeout(() => {
    safetyTimer = null;
    endNavigationFeedback();
  }, SAFETY_TIMEOUT_MS);
}

/** Call when the navigation is done, or must be forgotten. */
export function endNavigationFeedback() {
  clearTimers();
  publish(IDLE);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return IDLE;
}

function useNavigationSnapshot() {
  const pathname = usePathname();
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // The new route has committed.
  useEffect(() => {
    endNavigationFeedback();
  }, [pathname]);

  return current;
}

function isInternalPageLink(event: MouseEvent) {
  if (event.defaultPrevented) return false;
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }

  const target = event.target;
  if (!(target instanceof Element)) return false;

  const anchor = target.closest("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return false;
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;

  let url: URL;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return false;
  }

  if (url.origin !== window.location.origin) return false;
  if (url.pathname.startsWith("/api/")) return false;
  // Search-param or hash only links stay on the same page.
  if (url.pathname === window.location.pathname) return false;

  return true;
}

/** Shows a thin progress bar as soon as a navigation starts. Mount once per shell. */
export function NavigationFeedback() {
  const { pending } = useNavigationSnapshot();

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (isInternalPageLink(event)) startNavigationFeedback();
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  if (!pending) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] overflow-hidden"
    >
      <div className="nav-progress-bar h-full w-1/3 rounded-r-full bg-[#22A2EA]" />
    </div>
  );
}

/**
 * Covers the page content with a loading skeleton while the next page loads.
 * Put it inside a `relative` main element.
 */
export function PagePendingSkeleton() {
  const { showSkeleton } = useNavigationSnapshot();

  if (!showSkeleton) return null;

  return (
    <div className="absolute inset-0 z-20 bg-[#F0F1F9]">
      <PageLoading />
    </div>
  );
}
