import type { MasteryStatus } from "@/lib/domain/mastery";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<
  MasteryStatus,
  {
    label: string;
    textClass: string;
    dotClass: string;
    barClass: string;
  }
> = {
  mastered: {
    label: "Mastered",
    textClass: "text-[#0e9f6e]",
    dotClass: "bg-[#0e9f6e]",
    barClass: "bg-[#0e9f6e]",
  },
  developing: {
    label: "Developing",
    textClass: "text-[#b45309]",
    dotClass: "bg-[#d97706]",
    barClass: "bg-[#d97706]",
  },
  weak: {
    label: "Weak",
    textClass: "text-[#be123c]",
    dotClass: "bg-[#e11d48]",
    barClass: "bg-[#e11d48]",
  },
  misconception: {
    label: "Misconception",
    textClass: "text-[#b91c1c]",
    dotClass: "bg-[#dc2626]",
    barClass: "bg-[#dc2626]",
  },
  untested: {
    label: "Untested",
    textClass: "text-[#6b7280]",
    dotClass: "bg-[#9ca3af]",
    barClass: "bg-[#d4cdc2]",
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
  const { label, textClass, dotClass } = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.06em] uppercase whitespace-nowrap",
        textClass,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass)} />
      {label}
    </span>
  );
}
