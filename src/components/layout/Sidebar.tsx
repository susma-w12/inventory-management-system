"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Boxes,
  Truck,
  ShoppingCart,
  Layers,
  Users2,
  Warehouse,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  Package2,
  PackageCheck,
  Store,
  Users,
  Receipt,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSidebar } from "./SidebarContext";
import { SidebarItem, NavItemConfig } from "./SidebarItem";

export const COMPANY_NAV_ITEMS: NavItemConfig[] = [
  {
    label: "Dashboard",
    href: "/company-admin",
    icon: LayoutDashboard,
  },
  {
    label: "Inventory",
    href: "/company-admin/inventory",
    icon: Boxes,
  },
  {
    label: "Transfers",
    href: "/company-admin/transfers",
    icon: Truck,
  },
  {
    label: "Orders",
    href: "/company-admin/orders",
    icon: ShoppingCart,
  },
  {
    label: "Catalog",
    href: "/company-admin/catalog",
    icon: Layers,
  },
  {
    label: "Distributors",
    href: "/company-admin/distributors",
    icon: Users2,
  },
  {
    label: "Warehouses",
    href: "/company-admin/warehouses",
    icon: Warehouse,
  },
  {
    label: "Reports",
    href: "/company-admin/reports",
    icon: BarChart3,
  },
  {
    label: "Settings",
    href: "/company-admin/settings",
    icon: Settings,
  },
];

export const DISTRIBUTOR_NAV_ITEMS: NavItemConfig[] = [
  {
    label: "Dashboard",
    href: "/distributor",
    icon: LayoutDashboard,
  },
  {
    label: "Purchase Orders",
    href: "/distributor/orders",
    icon: ShoppingCart,
  },
  {
    label: "Inbound",
    href: "/distributor/receipts",
    icon: PackageCheck,
  },
  {
    label: "Sales Orders",
    href: "/distributor/retailer-orders",
    icon: ClipboardList,
  },
  {
    label: "Invoices",
    href: "/distributor/sales",
    icon: Receipt,
  },
  {
    label: "Retailers",
    href: "/distributor/retailers",
    icon: Store,
  },
  {
    label: "Salesmen",
    href: "/distributor/salesmen",
    icon: Users,
  },
  {
    label: "Warehouses",
    href: "/distributor/warehouses",
    icon: Warehouse,
  },
  {
    label: "Inventory",
    href: "/distributor/inventory",
    icon: Boxes,
  },
];

export interface SidebarProps {
  items?: NavItemConfig[];
  portalTitle?: string;
  portalSubtitle?: string;
  portalHomeHref?: string;
}

export function Sidebar({
  items: propItems,
  portalTitle: propPortalTitle,
  portalSubtitle: propPortalSubtitle,
  portalHomeHref: propPortalHomeHref,
}: SidebarProps = {}) {
  const pathname = usePathname() || "";
  const { isCollapsed, toggleSidebar, isMobileOpen, toggleMobile } =
    useSidebar();

  const isDistributor = pathname.startsWith("/distributor");

  const items = propItems || (isDistributor ? DISTRIBUTOR_NAV_ITEMS : COMPANY_NAV_ITEMS);
  const portalTitle = propPortalTitle || (isDistributor ? "Kathmandu Suppliers" : "Himalayan FMCG");
  const portalSubtitle = propPortalSubtitle || (isDistributor ? "Distributor Portal" : "Inventory System");
  const portalHomeHref = propPortalHomeHref || (isDistributor ? "/distributor" : "/company-admin");

  const isRouteActive = (href: string) => {
    if (href === "/company-admin" || href === "/distributor") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          role="presentation"
          onClick={toggleMobile}
          className="fixed inset-0 bg-[#162B4C]/80 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-300"
        />
      )}

      {/* Main Sidebar Element */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-40 bg-[#162B4C] border-r border-[#162B4C] flex flex-col justify-between select-none shadow-2xl lg:shadow-none transition-all duration-300 ease-in-out",
          // Desktop width handling
          isCollapsed ? "lg:w-[72px]" : "lg:w-[248px]",
          // Mobile slide-over drawer handling
          isMobileOpen
            ? "translate-x-0 w-[248px]"
            : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* TOP: Clean Brand Logo & Application Header */}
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
              href={portalHomeHref}
              className={cn(
                "flex items-center gap-3 transition-all group min-w-0",
                isCollapsed && "lg:justify-center"
              )}
            >
              {/* Modern Enterprise Logo Emblem */}
              <div className="w-8 h-8 rounded-lg bg-[#22A2EA] text-[#FCFBFD] flex items-center justify-center font-bold text-sm shadow-sm shrink-0 transition-transform group-hover:scale-105">
                <Package2 className="w-4 h-4 text-white" />
              </div>

              {/* Application Title (hidden when desktop collapsed) */}
              {(!isCollapsed || isMobileOpen) && (
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-[#FCFBFD] text-sm tracking-tight leading-tight truncate">
                    {portalTitle}
                  </span>
                  <span className="text-[10px] font-medium text-[#64748B] tracking-normal">
                    {portalSubtitle}
                  </span>
                </div>
              )}
            </Link>

            {/* Mobile Close Button */}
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

        {/* MIDDLE: Simple, Clean Unified Navigation List */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-4 navy-scrollbar">
          <nav className="space-y-0.5">
            {items.map((item) => (
              <SidebarItem
                key={item.href}
                item={item}
                isActive={isRouteActive(item.href)}
                isCollapsed={isCollapsed && !isMobileOpen}
              />
            ))}
          </nav>
        </div>

        {/* BOTTOM: Minimal Desktop Collapse/Expand Control */}
        <div className="shrink-0 border-t border-white/[0.08] p-2 bg-black/10">
          <button
            type="button"
            onClick={toggleSidebar}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "w-full flex items-center rounded-lg text-[#94A3B8] hover:text-[#FCFBFD] hover:bg-white/[0.06] transition-colors text-xs font-medium",
              isCollapsed && !isMobileOpen
                ? "justify-center p-2.5"
                : "justify-start gap-2.5 px-3 py-2"
            )}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed && !isMobileOpen ? (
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
