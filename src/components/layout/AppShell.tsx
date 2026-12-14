"use client";

import React from "react";
import { SidebarProvider, useSidebar } from "./SidebarContext";
import { Sidebar, SidebarProps } from "./Sidebar";
import { Topbar } from "./Topbar";
import { NavigationFeedback, PagePendingSkeleton } from "./NavigationFeedback";
import { cn } from "@/lib/utils";

interface AppShellProps extends SidebarProps {
  children: React.ReactNode;
}

function AppShellInner({
  children,
  items,
  portalTitle,
  portalSubtitle,
  portalHomeHref,
}: AppShellProps) {
  const { isCollapsed } = useSidebar();

  return (
    <div className="min-h-screen bg-[#F0F1F9] flex flex-col antialiased text-[#162B4C]">
      {/* Dark Navy Enterprise Sidebar (Fixed) */}
      <Sidebar
        items={items}
        portalTitle={portalTitle}
        portalSubtitle={portalSubtitle}
        portalHomeHref={portalHomeHref}
      />

      {/* Main Wrapper with Smooth Transition on Desktop Collapse/Expand */}
      <div
        className={cn(
          "flex flex-col flex-1 min-w-0 transition-[padding-left] duration-300 ease-in-out",
          // On mobile/tablet, padding is 0. On desktop (lg+), shifts by sidebar width
          isCollapsed ? "lg:pl-[72px]" : "lg:pl-[248px]"
        )}
      >
        {/* Snow White Topbar */}
        <Topbar />

        {/* Page Content Container - 24px padding */}
        <main className="relative flex-1 p-6 max-w-7xl w-full mx-auto">
          {children}
          <PagePendingSkeleton />
        </main>
      </div>

      <NavigationFeedback />
    </div>
  );
}

export function AppShell(props: AppShellProps) {
  return (
    <SidebarProvider>
      <AppShellInner {...props} />
    </SidebarProvider>
  );
}
