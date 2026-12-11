"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

function getOrganizationInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "OR";
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

export function OrganizationLogoBadge({
  name,
  logoUrl,
  variant = "light",
  className,
}: {
  name: string;
  logoUrl?: string | null;
  variant?: "light" | "dark";
  className?: string;
}) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const showImage = Boolean(logoUrl && failedLogoUrl !== logoUrl);

  return (
    <div
      className={cn(
        "w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden shrink-0",
        variant === "dark"
          ? showImage
            ? "bg-white border border-white/20"
            : "bg-white/10 border border-white/15 text-blue-100"
          : showImage
          ? "bg-white border border-[#E2E5EF]"
          : "bg-[#F0F1F9] border border-[#E2E5EF] text-[#162B4C]",
        className
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl!}
          alt={`${name} logo`}
          className="h-full w-full object-contain p-0.5"
          onError={() => setFailedLogoUrl(logoUrl ?? null)}
        />
      ) : (
        <span className="text-[11px] font-bold tracking-tight select-none">
          {getOrganizationInitials(name)}
        </span>
      )}
    </div>
  );
}
