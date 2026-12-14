"use client";

import React from "react";
import { SidebarProvider, useSidebar } from "@/components/layout/SidebarContext";
import { Topbar } from "@/components/layout/Topbar";
import {
  NavigationFeedback,
  PagePendingSkeleton,
} from "@/components/layout/NavigationFeedback";
import { PlatformAdminSidebar } from "./PlatformAdminSidebar";
import { cn } from "@/lib/utils";

function PlatformAdminShellInner({
  children,
  pendingApplicationsCount = 0,
}: {
  children: React.ReactNode;
  pendingApplicationsCount?: number;
}) {
  const { isCollapsed } = useSidebar();

  return (
    <div className="min-h-screen bg-[#F0F1F9] flex flex-col antialiased text-[#162B4C]">
      <PlatformAdminSidebar
        pendingApplicationsCount={pendingApplicationsCount}
      />

      <div
        className={cn(
          "flex flex-col flex-1 min-w-0 transition-[padding-left] duration-300 ease-in-out",
          isCollapsed ? "lg:pl-[72px]" : "lg:pl-[248px]"
        )}
      >
        <Topbar />

        <main className="relative flex-1 p-6 max-w-7xl w-full mx-auto">
          {children}
          <PagePendingSkeleton />
        </main>
      </div>

      <NavigationFeedback />
    </div>
  );
}

export function PlatformAdminShell({
  children,
  pendingApplicationsCount = 0,
}: {
  children: React.ReactNode;
  pendingApplicationsCount?: number;
}) {
  return (
    <SidebarProvider>
      <PlatformAdminShellInner
        pendingApplicationsCount={pendingApplicationsCount}
      >
        {children}
      </PlatformAdminShellInner>
    </SidebarProvider>
  );
}
