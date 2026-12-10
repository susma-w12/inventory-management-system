"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Store,
  ClipboardList,
  User,
  Plus,
  Building2,
  Package2,
  Search,
  Bell,
  ChevronDown,
  CheckCircle2,
  Clock,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface MobileAppShellProfile {
  name: string;
  employeeCode: string;
  territory: string;
  distributorName: string;
}

const NAV_ITEMS = [
  { label: "Home", href: "/salesman", icon: Home },
  { label: "Retailers", href: "/salesman/retailers", icon: Store },
  { label: "My Orders", href: "/salesman/orders", icon: ClipboardList },
  { label: "Profile", href: "/salesman/profile", icon: User },
] as const;

export function MobileAppShell({
  children,
  profile,
}: {
  children: React.ReactNode;
  profile: MobileAppShellProfile;
}) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showMobileProfileMenu, setShowMobileProfileMenu] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const mobileProfileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setShowProfileMenu(false);
      }
      if (
        mobileProfileRef.current &&
        !mobileProfileRef.current.contains(target)
      ) {
        setShowMobileProfileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isCreateOrderPage = pathname === "/salesman/orders/new";

  const isTabActive = (href: string) => {
    if (href === "/salesman") return pathname === "/salesman";
    if (href === "/salesman/orders") {
      return pathname.startsWith("/salesman/orders");
    }
    return pathname.startsWith(href);
  };

  const initials = profile.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F6F8FC] flex flex-col md:pl-[248px]">
      {/* Desktop Left Sidebar (>= 768px) */}
      <aside
        aria-label="Salesman Desktop Sidebar"
        className="hidden md:flex fixed top-0 bottom-0 left-0 z-40 w-[248px] bg-[#162B4C] border-r border-[#162B4C] flex-col justify-between select-none"
      >
        <div>
          {/* Brand Header */}
          <div className="h-16 border-b border-white/[0.08] px-4 flex items-center">
            <Link href="/salesman" className="flex items-center gap-3 group min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#22A2EA] text-[#FCFBFD] flex items-center justify-center font-bold text-sm shadow-sm shrink-0 transition-transform group-hover:scale-105">
                <Package2 className="w-4 h-4 text-white" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-[#FCFBFD] text-sm tracking-tight leading-tight truncate">
                  {profile.distributorName.replace(" Pvt. Ltd.", "")}
                </span>
                <span className="text-[10px] font-medium text-[#64748B] tracking-normal">
                  Field Sales Portal
                </span>
              </div>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="px-3 py-4 space-y-0.5" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isTabActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all duration-150 group",
                    active
                      ? "bg-[#22A2EA]/15 text-[#FCFBFD] font-semibold"
                      : "text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#FCFBFD]"
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[#22A2EA] rounded-r-full" />
                  )}
                  <Icon
                    className={cn(
                      "w-4 h-4 shrink-0 transition-colors duration-150",
                      active
                        ? "text-[#22A2EA]"
                        : "text-[#64748B] group-hover:text-[#FCFBFD]"
                    )}
                  />
                  <span className="truncate tracking-tight">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Desktop Top Header Bar (>= 768px) */}
      <header className="hidden md:flex sticky top-0 z-30 h-16 bg-[#FCFBFD] border-b border-[#E2E5EF] px-6 lg:px-8 items-center justify-between select-none">
        {/* Search Bar */}
        <div className="flex items-center gap-3 flex-1 max-w-xl">
          <div className="relative w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search retailers, orders, products..."
              className="w-full h-9 pl-9 pr-4 text-xs bg-[#F0F1F9]/80 border border-[#E2E5EF] rounded-lg text-[#162B4C] placeholder-[#64748B] focus:outline-none focus:border-[#22A2EA] focus:bg-[#FCFBFD] focus:ring-2 focus:ring-[#22A2EA]/15 transition-all font-normal"
            />
          </div>
        </div>

        {/* Right: Notification Bell & Profile Dropdown */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Notification Bell */}
          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowProfileMenu(false);
              }}
              className="relative p-2 rounded-lg text-[#64748B] hover:text-[#162B4C] hover:bg-[#F0F1F9] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#F42902] rounded-full ring-2 ring-[#FCFBFD]" />
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl shadow-xl p-3 z-50 text-xs">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E2E5EF]">
                  <span className="font-semibold text-[#162B4C]">Order Updates</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEECE8] text-[#F42902]">
                    2 New
                  </span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5 p-2 rounded-lg bg-[#F0F1F9]/60">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-[#162B4C]">Order SO-2026-0412 Invoiced</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">Himalayan Mart • Dispatched from Teku</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 p-2 rounded-lg bg-[#F0F1F9]/60">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-[#162B4C]">Order SO-2026-0415 Pending</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">Awaiting distributor billing confirmation</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="h-5 w-px bg-[#E2E5EF] mx-1" />

          {/* Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setShowProfileMenu(!showProfileMenu);
                setShowNotifications(false);
              }}
              className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-[#F0F1F9] transition-colors group"
              aria-label="User profile menu"
            >
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-lg bg-[#162B4C] text-[#FCFBFD] flex items-center justify-center font-semibold text-xs shadow-2xs border border-[#E2E5EF]">
                  {initials}
                </div>
                <span
                  title="Online"
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#45C70A] ring-2 ring-[#FCFBFD]"
                />
              </div>

              <div className="hidden sm:flex flex-col text-left min-w-0">
                <span className="text-xs font-semibold text-[#162B4C] leading-tight truncate">
                  {profile.name}
                </span>
                <span className="text-[10px] text-[#64748B] font-medium leading-none mt-0.5">
                  {profile.employeeCode}
                </span>
              </div>

              <ChevronDown className="w-3.5 h-3.5 text-[#64748B] transition-transform duration-150 group-hover:text-[#162B4C]" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-60 bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl shadow-xl py-1.5 z-50 text-xs text-[#162B4C]">
                <div className="px-3.5 py-2.5 border-b border-[#E2E5EF] bg-[#F0F1F9]/50">
                  <p className="font-semibold text-[#162B4C]">{profile.name}</p>
                  <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                    {profile.employeeCode} &bull; {profile.territory}
                  </p>
                </div>
                <div className="py-1">
                  <Link
                    href="/salesman/profile"
                    onClick={() => setShowProfileMenu(false)}
                    className="w-full text-left px-3.5 py-2 hover:bg-[#F0F1F9] flex items-center gap-2.5 text-[#162B4C] font-medium transition-colors"
                  >
                    <User className="w-3.5 h-3.5 text-[#64748B]" />
                    View Profile
                  </Link>
                  <div className="my-1 border-t border-[#E2E5EF]" />
                  <button
                    type="button"
                    onClick={async () => {
                      setShowProfileMenu(false);
                      await fetch("/api/auth/logout", { method: "POST" });
                      router.push("/login");
                      router.refresh();
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-rose-50 flex items-center gap-2.5 text-rose-600 font-medium transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-600" />
                    Log Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Sticky Top App Header (< 768px) */}
      <header className="md:hidden sticky top-0 z-30 bg-[#162B4C] text-white px-4 py-3 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-blue-200" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-blue-200/80 font-medium leading-none">
              Field Sales App
            </p>
            <p className="text-sm font-semibold text-white truncate mt-0.5">
              {profile.distributorName}
            </p>
          </div>
        </div>

        <div className="relative shrink-0" ref={mobileProfileRef}>
          <button
            type="button"
            onClick={() => setShowMobileProfileMenu((v) => !v)}
            aria-label="Account menu"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer"
          >
            {initials || "SM"}
          </button>

          {showMobileProfileMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl shadow-xl py-1.5 z-50 text-xs text-[#162B4C]">
              <Link
                href="/salesman/profile"
                onClick={() => setShowMobileProfileMenu(false)}
                className="w-full text-left px-3.5 py-2 hover:bg-[#F0F1F9] flex items-center gap-2.5 text-[#162B4C] font-medium transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#64748B]" />
                View Profile
              </Link>
              <div className="my-1 border-t border-[#E2E5EF]" />
              <button
                type="button"
                onClick={async () => {
                  setShowMobileProfileMenu(false);
                  await fetch("/api/auth/logout", { method: "POST" });
                  router.push("/login");
                  router.refresh();
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-rose-50 flex items-center gap-2.5 text-rose-600 font-medium transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-600" />
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area (Full available width on desktop, mobile-padded on small screens) */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 pt-4 pb-24 md:p-6 md:pb-10">
        {children}
      </main>

      {/* Mobile Fixed Bottom Navigation (< 768px) */}
      <nav
        aria-label="Salesman Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 grid grid-cols-4 gap-1 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isTabActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors",
                active
                  ? "text-[#162B4C] bg-slate-100/90"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              )}
            >
              <Icon
                className={cn(
                  "w-5 h-5 mb-0.5",
                  active ? "stroke-[2.25]" : "stroke-[1.75]"
                )}
              />
              <span
                className={cn(
                  "text-[11px] leading-tight",
                  active ? "font-semibold" : "font-medium"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
