"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileCheck2,
  Building2,
  Store,
  Users,
  ScrollText,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/components/layout/SidebarContext";
import { SidebarItem, NavItemConfig } from "@/components/layout/SidebarItem";

interface NavSection {
  title: string;
  items: NavItemConfig[];
}

const PLATFORM_ADMIN_SECTIONS: NavSection[] = [
  {
    title: "OVERVIEW",
    items: [
      {
        label: "Dashboard",
        href: "/platform-admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      {
        label: "Company Applications",
        href: "/platform-admin/applications",
        icon: FileCheck2,
      },
      {
        label: "Companies",
        href: "/platform-admin/companies",
        icon: Building2,
      },
      {
        label: "Distributors",
        href: "/platform-admin/distributors",
        icon: Store,
      },
      {
        label: "Users",
        href: "/platform-admin/users",
        icon: Users,
      },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      {
        label: "Audit Logs",
        href: "/platform-admin/audit-logs",
        icon: ScrollText,
      },
      {
        label: "Settings",
        href: "/platform-admin/settings",
        icon: Settings,
      },
    ],
  },
];

export function PlatformAdminSidebar() {
  const pathname = usePathname() || "/platform-admin";
  const router = useRouter();
  const { isCollapsed, isMobileOpen, toggleSidebar, toggleMobile, setIsMobileOpen } =
    useSidebar();
  const closeMobile = () => setIsMobileOpen(false);

  const isRouteActive = (href: string) => {
    if (href === "/platform-admin") {
      return pathname === "/platform-admin";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const effectiveCollapsed = isCollapsed && !isMobileOpen;

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-40 bg-[#162B4C] border-r border-[#162B4C] flex flex-col justify-between select-none shadow-2xl lg:shadow-none transition-all duration-300 ease-in-out",
          isCollapsed ? "lg:w-[72px]" : "lg:w-[248px]",
          isMobileOpen
            ? "translate-x-0 w-[248px]"
            : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* TOP: Brand Header */}
        <div className="shrink-0">
          <div
            className={cn(
              "h-16 border-b border-white/[0.08] flex items-center transition-all duration-300",
              isCollapsed
                ? "lg:px-0 lg:justify-center px-4 justify-between"
                : "px-4 justify-between"
            )}
          >
            <Link
              href="/platform-admin"
              className={cn(
                "flex items-center gap-3 transition-all group min-w-0",
                isCollapsed && "lg:justify-center"
              )}
              onClick={closeMobile}
            >
              <div className="w-8 h-8 rounded-lg bg-[#22A2EA] text-[#FCFBFD] flex items-center justify-center font-bold text-sm shadow-sm shrink-0 transition-transform group-hover:scale-105">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>

              {!effectiveCollapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-[#FCFBFD] text-sm tracking-tight leading-tight truncate">
                    NEXORA
                  </span>
                  <span className="text-[10px] font-medium text-[#64748B] tracking-wider uppercase">
                    PLATFORM ADMIN
                  </span>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleMobile}
              className="lg:hidden p-1.5 rounded-lg text-[#94A3B8] hover:text-[#FCFBFD] hover:bg-white/10 transition-colors"
              aria-label="Close mobile navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MIDDLE: Grouped Navigation */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-4 navy-scrollbar space-y-5">
          {PLATFORM_ADMIN_SECTIONS.map((section) => (
            <div key={section.title}>
              {!effectiveCollapsed && (
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {section.title}
                </div>
              )}
              <nav className="space-y-0.5">
                {section.items.map((item) => (
                  <div key={item.href} onClick={closeMobile}>
                    <SidebarItem
                      item={item}
                      isActive={isRouteActive(item.href)}
                      isCollapsed={effectiveCollapsed}
                    />
                  </div>
                ))}
              </nav>
            </div>
          ))}
        </div>

        {/* BOTTOM: Logout & Collapse */}
        <div className="shrink-0 border-t border-white/[0.08] p-2 bg-black/10 space-y-1">
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className={cn(
              "w-full flex items-center rounded-lg text-red-300 hover:text-red-200 hover:bg-red-500/10 transition-colors text-xs font-medium",
              effectiveCollapsed
                ? "justify-center p-2.5"
                : "justify-start gap-2.5 px-3 py-2"
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!effectiveCollapsed && <span className="truncate">Logout</span>}
          </button>

          <button
            type="button"
            onClick={toggleSidebar}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "hidden lg:flex w-full items-center rounded-lg text-[#94A3B8] hover:text-[#FCFBFD] hover:bg-white/[0.06] transition-colors text-xs font-medium",
              effectiveCollapsed
                ? "justify-center p-2.5"
                : "justify-start gap-2.5 px-3 py-2"
            )}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {effectiveCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span className="truncate">Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
