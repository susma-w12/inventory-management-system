"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthUser } from "@/components/auth/AuthUserContext";
import { ROLE_LABELS } from "@/lib/auth/roles";
import {
  Search,
  Bell,
  ChevronDown,
  AlertTriangle,
  Truck,
  CheckCircle2,
  SlidersHorizontal,
  HelpCircle,
  Menu,
  LogOut,
  Building2,
  FileText,
  Keyboard,
  X,
  Boxes,
  Store,
} from "lucide-react";
import { useSidebar } from "./SidebarContext";

export function Topbar() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const authUser = useAuthUser();
  const isDistributor = pathname.startsWith("/distributor");
  const { toggleMobile } = useSidebar();

  const displayName = authUser
    ? `${authUser.firstName} ${authUser.lastName}`.trim()
    : isDistributor
    ? "Ramesh Maharjan"
    : "Susma Syangdan";
  const displayEmail = authUser
    ? authUser.email
    : isDistributor
    ? "ramesh@kathmandusuppliers.com.np"
    : "susma.syangdan@himalayanfmcg.com.np";
  const displayRole = authUser
    ? authUser.organization?.name || ROLE_LABELS[authUser.role]
    : isDistributor
    ? "Kathmandu Suppliers"
    : "Principal Admin";
  const displayInitials = displayName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    setShowProfileMenu(false);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showHelpMenu, setShowHelpMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close dropdowns on outside click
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
      if (helpRef.current && !helpRef.current.contains(target)) {
        setShowHelpMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#FCFBFD] border-b border-[#E2E5EF] px-4 sm:px-6 lg:px-8 flex items-center justify-between select-none">
      {/* LEFT: Mobile Menu Drawer Trigger & Integrated Sophisticated Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        {/* Mobile Hamburger Drawer Trigger (only visible on mobile/tablet) */}
        <button
          type="button"
          onClick={toggleMobile}
          className="lg:hidden p-2 rounded-lg text-[#162B4C] hover:bg-[#F0F1F9] transition-colors border border-[#E2E5EF]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Sophisticated Enterprise Search Bar */}
        <div className="relative w-full hidden sm:block">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748B]" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, SKUs, consignments, orders, batches..."
            className="w-full h-9 pl-9 pr-4 text-xs bg-[#F0F1F9]/80 border border-[#E2E5EF] rounded-lg text-[#162B4C] placeholder-[#64748B] focus:outline-none focus:border-[#22A2EA] focus:bg-[#FCFBFD] focus:ring-2 focus:ring-[#22A2EA]/15 transition-all font-normal"
          />
        </div>
      </div>

      {/* RIGHT: Actions & User Account */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Mobile Search Toggle Button */}
        <button
          type="button"
          onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
          className="sm:hidden p-2 rounded-lg text-[#162B4C] hover:bg-[#F0F1F9] transition-colors"
          aria-label="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Help & Support Button */}
        <div className="relative" ref={helpRef}>
          <button
            type="button"
            onClick={() => {
              setShowHelpMenu(!showHelpMenu);
              setShowNotifications(false);
              setShowProfileMenu(false);
            }}
            title="Help & Documentation"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#162B4C] hover:bg-[#F0F1F9] transition-colors"
            aria-label="Help and Documentation"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {showHelpMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl shadow-xl p-3 z-50 animate-in fade-in slide-in-from-top-2 text-xs">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E2E5EF]">
                <span className="font-semibold text-[#162B4C]">System Help</span>
                <span className="text-[10px] font-mono text-[#64748B]">v1.0.4</span>
              </div>
              <div className="space-y-1 text-[#64748B]">
                <a
                  href="#docs"
                  onClick={(e) => {
                    e.preventDefault();
                    alert("Opening FMCG ERP System Documentation");
                    setShowHelpMenu(false);
                  }}
                  className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F0F1F9] hover:text-[#162B4C] transition-colors font-medium"
                >
                  <FileText className="w-4 h-4 text-[#22A2EA]" />
                  <span>TRD &amp; User Guide</span>
                </a>
                <div className="p-2 rounded-lg bg-[#F0F1F9] text-[11px] text-[#64748B] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#162B4C] font-semibold">
                      <Keyboard className="w-3.5 h-3.5 text-[#22A2EA]" />
                      Shortcuts
                    </span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span>Quick Search:</span>
                    <kbd className="font-mono bg-white px-1.5 py-0.2 rounded border border-[#E2E5EF]">
                      Ctrl + K
                    </kbd>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Notification Bell with Red Alert Dot */}
        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileMenu(false);
              setShowHelpMenu(false);
            }}
            className="relative p-2 rounded-lg text-[#64748B] hover:text-[#162B4C] hover:bg-[#F0F1F9] transition-colors"
            aria-label="System Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#F42902] rounded-full ring-2 ring-[#FCFBFD]" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl shadow-xl p-3 z-50 animate-in fade-in slide-in-from-top-2 text-xs">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E2E5EF]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#162B4C]">System Alerts</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-[#FEECE8] text-[#F42902]">
                    3 New
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-[10px] text-[#22A2EA] font-semibold hover:underline"
                >
                  Mark all read
                </button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {/* Delayed In-Transit Consignment Alert */}
                <div className="p-2.5 rounded-lg bg-[#FEECE8] border border-[#F42902]/20 flex gap-2.5">
                  <Truck className="w-4 h-4 text-[#F42902] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#162B4C]">Aging In-Transit Alert</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                      Consignment <span className="font-mono font-medium">TRF-003</span> to Pokhara is &gt; 3 days in transit (4 days elapsed).
                    </p>
                  </div>
                </div>

                {/* Expiry Risk Alert */}
                <div className="p-2.5 rounded-lg bg-[#FEECE8] border border-[#F42902]/20 flex gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#F42902] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#162B4C]">FEFO Expiry Risk</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                      Batch <span className="font-mono font-medium">BN-BRU-2511</span> at Kathmandu Depot expires within 26 days.
                    </p>
                  </div>
                </div>

                {/* Receipt Acknowledged Alert */}
                <div className="p-2.5 rounded-lg bg-[#EAF8E5] border border-[#45C70A]/20 flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#45C70A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#162B4C]">Receipt Confirmed</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                      Kathmandu Suppliers acknowledged 20 Cases (TRF-002) clean receipt.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 mt-2 border-t border-[#E2E5EF] text-center">
                <Link
                  href="/company-admin/transfers"
                  onClick={() => setShowNotifications(false)}
                  className="text-[11px] font-semibold text-[#22A2EA] hover:underline"
                >
                  View All Active Transfers &rarr;
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Subtle Vertical Divider */}
        <div className="h-5 w-px bg-[#E2E5EF] mx-1" />

        {/* User Avatar & Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
              setShowHelpMenu(false);
            }}
            className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-[#F0F1F9] transition-colors group"
            aria-label="User profile menu"
          >
            {/* Avatar with Status Dot */}
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-lg bg-[#162B4C] text-[#FCFBFD] flex items-center justify-center font-semibold text-xs shadow-2xs border border-[#E2E5EF]">
                {displayInitials}
              </div>
              <span
                title="Online"
                className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#45C70A] ring-2 ring-[#FCFBFD]"
              />
            </div>

            <div className="hidden sm:flex flex-col text-left min-w-0">
              <span className="text-xs font-semibold text-[#162B4C] leading-tight truncate">
                {displayName}
              </span>
              <span className="text-[10px] text-[#64748B] font-medium leading-none mt-0.5">
                {displayRole}
              </span>
            </div>

            <ChevronDown className="w-3.5 h-3.5 text-[#64748B] transition-transform duration-150 group-hover:text-[#162B4C]" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl shadow-xl py-1.5 z-50 text-xs text-[#162B4C] animate-in fade-in slide-in-from-top-2">
              <div className="px-3.5 py-2.5 border-b border-[#E2E5EF] bg-[#F0F1F9]/50">
                <p className="font-semibold text-[#162B4C]">
                  {displayName}
                </p>
                <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                  {displayEmail}
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-[10px] text-[#45C70A] font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#45C70A]" />
                  {authUser
                    ? `Active Session • ${ROLE_LABELS[authUser.role]}`
                    : isDistributor
                    ? "Active Session • Teku Godown (WH-DWH-01)"
                    : "Active Session • Principal Admin"}
                </div>
              </div>

              <div className="py-1">
                {isDistributor ? (
                  <>
                    <Link
                      href="/distributor/inventory"
                      onClick={() => setShowProfileMenu(false)}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#F0F1F9] flex items-center gap-2.5 text-[#162B4C] font-medium transition-colors"
                    >
                      <Boxes className="w-3.5 h-3.5 text-[#64748B]" />
                      Teku Godown Inventory
                    </Link>
                    <Link
                      href="/distributor/retailers"
                      onClick={() => setShowProfileMenu(false)}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#F0F1F9] flex items-center gap-2.5 text-[#162B4C] font-medium transition-colors"
                    >
                      <Store className="w-3.5 h-3.5 text-[#64748B]" />
                      Local Retailer Registry
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/company-admin/settings"
                      onClick={() => setShowProfileMenu(false)}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#F0F1F9] flex items-center gap-2.5 text-[#162B4C] font-medium transition-colors"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#64748B]" />
                      ERP Preferences &amp; Tax Rules
                    </Link>
                    <Link
                      href="/company-admin/warehouses"
                      onClick={() => setShowProfileMenu(false)}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#F0F1F9] flex items-center gap-2.5 text-[#162B4C] font-medium transition-colors"
                    >
                      <Building2 className="w-3.5 h-3.5 text-[#64748B]" />
                      Manage Warehouse Nodes
                    </Link>
                  </>
                )}
              </div>

              <div className="border-t border-[#E2E5EF] pt-1 mt-1">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full text-left px-3.5 py-2 text-[#F42902] hover:bg-[#FEECE8] font-semibold flex items-center gap-2.5 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#F42902]" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Search Popover Overlay */}
      {isMobileSearchOpen && (
        <div className="absolute inset-x-0 top-14 bg-[#FCFBFD] border-b border-[#E2E5EF] p-3 shadow-md sm:hidden z-30 animate-in fade-in slide-in-from-top-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748B]" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, SKUs, consignments..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-[#F0F1F9] border border-[#E2E5EF] rounded-lg text-[#162B4C] placeholder-[#64748B] focus:outline-none focus:border-[#22A2EA]"
            />
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(false)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
