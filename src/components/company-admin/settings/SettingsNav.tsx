"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Building2,
  ClipboardCheck,
  Globe,
  Package,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SettingsNavItem {
  href: string;
  label: string;
  description: string;
  icon: "profile" | "regional" | "inventory" | "transfers" | "orders";
}

export const SETTINGS_NAV_ITEMS: SettingsNavItem[] = [
  {
    href: "/company-admin/settings/profile",
    label: "Company Profile",
    description: "Identity, PAN/VAT & logo",
    icon: "profile",
  },
  {
    href: "/company-admin/settings/regional",
    label: "Regional & Localization",
    description: "Currency, timezone & dates",
    icon: "regional",
  },
  {
    href: "/company-admin/settings/inventory",
    label: "Inventory Settings",
    description: "Units, precision & alerts",
    icon: "inventory",
  },
  {
    href: "/company-admin/settings/transfers",
    label: "Transfers & Ledger",
    description: "Aging SLA & locked rules",
    icon: "transfers",
  },
  {
    href: "/company-admin/settings/orders",
    label: "Primary Orders",
    description: "PO prefix & auto-approval",
    icon: "orders",
  },
];

function NavIcon({
  icon,
  active,
}: {
  icon: SettingsNavItem["icon"];
  active: boolean;
}) {
  const cls = cn("w-4 h-4 shrink-0", active ? "text-[#22A2EA]" : "text-slate-400");
  switch (icon) {
    case "profile":
      return <Building2 className={cls} />;
    case "regional":
      return <Globe className={cls} />;
    case "inventory":
      return <Package className={cls} />;
    case "transfers":
      return <ArrowLeftRight className={cls} />;
    case "orders":
      return <ClipboardCheck className={cls} />;
  }
}

export function SettingsNav({
  hasUnsavedChanges = false,
}: {
  hasUnsavedChanges?: boolean;
}) {
  const pathname = usePathname();

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (pathname === href) return;
    if (
      hasUnsavedChanges &&
      !window.confirm(
        "You have unsaved changes. Leave this section and discard them?"
      )
    ) {
      e.preventDefault();
    }
  };

  return (
    <nav aria-label="Settings sections" className="w-full lg:w-64 shrink-0">
      {/* Mobile horizontal scrollable tab bar */}
      <div className="flex lg:hidden gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {SETTINGS_NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleLinkClick(e, item.href)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors",
                active
                  ? "bg-[#22A2EA]/10 text-[#162B4C] border-[#22A2EA]/30 font-semibold"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <NavIcon icon={item.icon} active={active} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Desktop sticky vertical nav */}
      <div className="hidden lg:flex flex-col gap-1 sticky top-6 bg-white rounded-xl border border-gray-200 p-2 shadow-xs">
        {SETTINGS_NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleLinkClick(e, item.href)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/25",
                active
                  ? "bg-[#22A2EA]/10 text-[#162B4C]"
                  : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <div className="mt-0.5">
                <NavIcon icon={item.icon} active={active} />
              </div>
              <div className="min-w-0">
                <p
                  className={cn(
                    "text-xs font-semibold leading-5",
                    active ? "text-[#162B4C]" : "text-slate-800"
                  )}
                >
                  {item.label}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {item.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
