"use client";

import React, { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface NavItemConfig {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface SidebarItemProps {
  item: NavItemConfig;
  isActive: boolean;
  isCollapsed: boolean;
}

export function SidebarItem({ item, isActive, isCollapsed }: SidebarItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const Icon = item.icon;

  if (isCollapsed) {
    return (
      <div
        className="relative flex items-center justify-center my-0.5"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <Link
          href={item.href}
          aria-label={item.label}
          className={cn(
            "relative w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150 group",
            isActive
              ? "bg-[#22A2EA]/15 text-[#22A2EA]"
              : "text-[#94A3B8] hover:bg-white/[0.06] hover:text-[#FCFBFD]"
          )}
        >
          {/* Active indicator bar */}
          {isActive && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[#22A2EA] rounded-r-full" />
          )}

          <Icon
            className={cn(
              "w-4 h-4 transition-colors duration-150",
              isActive
                ? "text-[#22A2EA]"
                : "text-[#94A3B8] group-hover:text-[#FCFBFD]"
            )}
          />
          {typeof item.badge === "number" && item.badge > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#22A2EA]" />
          )}
        </Link>

        {/* Clean Enterprise Floating Tooltip */}
        {isHovered && (
          <div
            role="tooltip"
            className="absolute left-full ml-3 top-1/2 -translate-y-1/2 z-50 flex items-center pointer-events-none animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Tooltip Arrow */}
            <div className="w-1.5 h-1.5 bg-[#162B4C] border-l border-b border-white/20 rotate-45 -mr-1 z-10" />

            {/* Tooltip Content Box */}
            <div className="bg-[#162B4C] border border-white/20 text-[#FCFBFD] px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shadow-xl">
              {item.label}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Expanded View
  return (
    <Link
      href={item.href}
      className={cn(
        "relative flex items-center gap-3 px-3 py-2 my-0.5 rounded-lg text-[13px] font-medium transition-all duration-150 group",
        isActive
          ? "bg-[#22A2EA]/15 text-[#FCFBFD] font-semibold"
          : "text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#FCFBFD]"
      )}
    >
      {/* Active Indicator Bar on left edge */}
      {isActive && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[#22A2EA] rounded-r-full" />
      )}

      <Icon
        className={cn(
          "w-4 h-4 shrink-0 transition-colors duration-150",
          isActive
            ? "text-[#22A2EA]"
            : "text-[#64748B] group-hover:text-[#FCFBFD]"
        )}
      />
      <span className="truncate tracking-tight flex-1">{item.label}</span>
      {typeof item.badge === "number" && item.badge > 0 && (
        <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-semibold bg-[#22A2EA]/20 text-[#22A2EA]">
          {item.badge > 99 ? "99+" : item.badge}
        </span>
      )}
    </Link>
  );
}
