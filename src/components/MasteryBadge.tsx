import { AlertTriangle, CheckCircle2, CircleDashed, TrendingUp, XCircle } from "lucide-react";
import type { MasteryStatus } from "@/lib/domain/mastery";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<
  MasteryStatus,
  {
    label: string;
    badgeClass: string;
    barClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  mastered: {
    label: "Mastered",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    barClass: "bg-emerald-600",
    Icon: CheckCircle2,
  },
  developing: {
    label: "Developing",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    barClass: "bg-amber-500",
    Icon: TrendingUp,
  },
  weak: {
    label: "Weak",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-800",
    barClass: "bg-rose-500",
    Icon: XCircle,
  },
  misconception: {
    label: "Misconception",
    badgeClass: "border-rose-300 bg-rose-100 text-rose-900 ring-1 ring-rose-200/70",
    barClass: "bg-rose-700",
    Icon: AlertTriangle,
  },
  untested: {
    label: "Untested",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
    barClass: "bg-slate-400",
    Icon: CircleDashed,
  },
};

export function getMasteryBarClass(status: MasteryStatus): string {
  return STATUS_CONFIG[status].barClass;
}

export function MasteryBadge({
  status,
  className,
}: {
  status: MasteryStatus;
  className?: string;
}) {
  const { label, badgeClass, Icon } = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        badgeClass,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {label}
    </span>
  );
}