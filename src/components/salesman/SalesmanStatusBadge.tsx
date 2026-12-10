"use client";

import React from "react";
import type { SalesmanOrderStatus } from "@/lib/salesman/orders";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<SalesmanOrderStatus, string> = {
  New: "bg-blue-50 text-blue-700 border-blue-200",
  "Partly Invoiced": "bg-amber-50 text-amber-700 border-amber-200",
  Invoiced: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

export function SalesmanStatusBadge({
  status,
  className,
}: {
  status: SalesmanOrderStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap",
        STATUS_STYLES[status],
        className
      )}
    >
      {status}
    </span>
  );
}
