import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReadOnlyBadgeProps {
  label?: string;
  className?: string;
}

export function ReadOnlyBadge({
  label = "Locked Policy",
  className,
}: ReadOnlyBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700",
        className
      )}
    >
      <Lock className="h-3 w-3 text-slate-500" />
      <span>{label}</span>
    </span>
  );
}
