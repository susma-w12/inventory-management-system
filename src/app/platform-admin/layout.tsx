import React from "react";
import { Package2, ShieldCheck } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { SignOutButton } from "@/components/auth/SignOutButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Platform Admin - Himalayan FMCG ERP",
  description: "Platform Administrator Portal for Company Onboarding & Governance",
};

export default async function PlatformAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth(["PLATFORM_ADMIN"]);

  return (
    <div className="min-h-screen bg-[#F0F1F9] flex flex-col">
      <header className="sticky top-0 z-30 h-16 bg-[#162B4C] border-b-2 border-[#22A2EA] px-4 sm:px-8 flex items-center justify-between text-[#FCFBFD]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#22A2EA]/15 border border-[#22A2EA]/30 flex items-center justify-center">
            <Package2 className="w-5 h-5 text-[#22A2EA]" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight flex items-center gap-2">
              Himalayan FMCG
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#22A2EA]/20 text-[#22A2EA]">
                PLATFORM ADMIN
              </span>
            </div>
            <div className="text-[11px] text-slate-300">
              Company Onboarding &amp; Compliance Review
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-200">
            <ShieldCheck className="w-4 h-4 text-[#45C70A]" />
            <span>
              {user.firstName} {user.lastName}
            </span>
          </div>
          <SignOutButton
            variant="outline"
            className="h-8 text-xs bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
          />
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6">
        {children}
      </main>
    </div>
  );
}
