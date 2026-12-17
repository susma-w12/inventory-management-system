import React from "react";
import { AuthBackground } from "@/components/auth/AuthBackground";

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
  maxWidthClass = "max-w-[400px]",
}: AuthShellProps) {
  return (
    <AuthBackground className="text-[#162B4C] flex items-center justify-center p-4">
      <div
        className={`w-full ${maxWidthClass} bg-[#FCFBFD]/95 backdrop-blur-sm border border-[#E2E5EF] rounded-xl shadow-md p-6 sm:p-8`}
      >
        <div className="mb-6 text-center">
          <h1 className="font-[family-name:var(--font-brand)] text-3xl tracking-wide text-[#EA580C]">
            INSTOCK
          </h1>
          <h2 className="text-base font-semibold text-[#162B4C] mt-2">
            {title}
          </h2>
          <p className="text-xs text-[#64748B] mt-1">{subtitle}</p>
        </div>
        {children}
      </div>
    </AuthBackground>
  );
}
