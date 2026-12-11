import React from "react";
import Link from "next/link";
import { Package2, ShieldCheck, Boxes, Truck } from "lucide-react";

interface AuthShellProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  maxWidthClass?: string;
}

export function AuthShell({
  children,
  title,
  subtitle,
  maxWidthClass = "max-w-md",
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#F0F1F9] flex flex-col justify-between">
      {/* Top minimal ERP bar */}
      <header className="w-full border-b border-[#E2E5EF] bg-[#FCFBFD]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/login" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-lg bg-[#162B4C] flex items-center justify-center shadow-sm group-hover:bg-[#1e3a66] transition-colors">
              <Package2 className="w-5 h-5 text-[#22A2EA]" />
            </div>
            <div>
              <div className="font-[family-name:var(--font-brand)] text-xl text-[#EA580C] tracking-wide leading-none">
                INSTOCK
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                Multi-Node Inventory &amp; Distribution ERP
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-lg font-medium text-[#162B4C] hover:bg-[#F0F1F9] transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-3.5 py-1.5 rounded-lg font-semibold bg-[#162B4C] text-[#FCFBFD] hover:bg-[#1e3a66] transition-colors shadow-xs"
            >
              Register Company
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6">
        <div className={`w-full ${maxWidthClass}`}>
          <div className="bg-[#FCFBFD] border border-[#E2E5EF] rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-[#162B4C] px-6 py-5 border-b-2 border-[#22A2EA]">
              <h1 className="text-lg font-bold text-[#FCFBFD] tracking-tight">
                {title}
              </h1>
              <p className="text-xs text-slate-300 mt-1">{subtitle}</p>
            </div>
            <div className="p-6 sm:p-7">{children}</div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#64748B]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#22A2EA]" />
              Role-Based Access Control
            </span>
            <span className="flex items-center gap-1.5">
              <Boxes className="w-3.5 h-3.5 text-[#22A2EA]" />
              Multi-Node Ledger Visibility
            </span>
            <span className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#22A2EA]" />
              Nepal FMCG Compliance
            </span>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-[11px] text-[#64748B] border-t border-[#E2E5EF] bg-[#FCFBFD]">
        INSTOCK Inventory &amp; Distribution Platform &bull; Asia/Kathmandu (+05:45) &bull; NPR
      </footer>
    </div>
  );
}
