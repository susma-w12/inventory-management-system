import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight transition-colors focus:outline-none focus:ring-1 focus:ring-slate-950",
  {
    variants: {
      variant: {
        // Shadcn standard variants (tuned for enterprise ERP density)
        default:
          "border-[#D1F2C6] bg-[#EAF8E5] text-[#1E7E05]",
        secondary:
          "border-[#E2E5EF] bg-[#F0F1F9] text-[#162B4C]",
        destructive:
          "border-[#FDCFC7] bg-[#FEECE8] text-[#D82200]",
        outline:
          "border-[#BDE3FA] bg-[#E7F5FE] text-[#0A73B0]",

        // Enterprise FMCG status variants
        success:
          "border-[#D1F2C6] bg-[#EAF8E5] text-[#1E7E05]",
        emerald:
          "border-[#D1F2C6] bg-[#EAF8E5] text-[#1E7E05]",
        warning:
          "border-[#FEE4B3] bg-[#FEF7E6] text-[#B45309]",
        danger:
          "border-[#FDCFC7] bg-[#FEECE8] text-[#D82200]",
        info:
          "border-[#BDE3FA] bg-[#E7F5FE] text-[#0A73B0]",
        blue:
          "border-[#BDE3FA] bg-[#E7F5FE] text-[#0A73B0]",
        neutral:
          "border-[#E2E5EF] bg-[#F0F1F9] text-[#64748B]",
        purple:
          "border-purple-200 bg-purple-50 text-purple-800",
        gray:
          "border-[#E2E5EF] bg-[#F0F1F9] text-[#64748B]",

        // Domain status mapping aliases
        Active:
          "border-[#D1F2C6] bg-[#EAF8E5] text-[#1E7E05]",
        Completed:
          "border-[#D1F2C6] bg-[#EAF8E5] text-[#1E7E05]",
        Approved:
          "border-[#BDE3FA] bg-[#E7F5FE] text-[#0A73B0]",
        Submitted:
          "border-[#FEE4B3] bg-[#FEF7E6] text-[#B45309]",
        Pending:
          "border-[#FEE4B3] bg-[#FEF7E6] text-[#B45309]",
        "In-Transit":
          "border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA]",
        Draft:
          "border-[#E2E5EF] bg-[#F0F1F9] text-[#64748B]",
        Archived:
          "border-[#E2E5EF] bg-[#F0F1F9] text-[#64748B]",
        Cancelled:
          "border-[#FDCFC7] bg-[#FEECE8] text-[#D82200]",
        normal:
          "border-[#D1F2C6] bg-[#EAF8E5] text-[#1E7E05]",
        delayed:
          "border-[#FDCFC7] bg-[#FEECE8] text-[#D82200]",
      },
      size: {
        default: "text-[11px] px-2 py-0.5",
        sm: "text-[10.5px] px-1.5 py-0.25",
        md: "text-[11.5px] px-2.5 py-0.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <div
      className={cn(badgeVariants({ variant: (variant as any) || "default", size }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
