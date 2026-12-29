"use client";

import { useLocale } from "@/components/LocaleProvider";
import type { MasteryStatus } from "@/lib/domain/mastery";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<
  MasteryStatus,
  {
    textClass: string;
    dotClass: string;
    barClass: string;
  }
> = {
  mastered: {
    textClass: "text-[#0e9f6e]",
    dotClass: "bg-[#0e9f6e]",
    barClass: "bg-[#0e9f6e]",
  },
  developing: {
    textClass: "text-[#b45309]",
    dotClass: "bg-[#d97706]",
    barClass: "bg-[#d97706]",
  },
  weak: {
    textClass: "text-[#be123c]",
    dotClass: "bg-[#e11d48]",
    barClass: "bg-[#e11d48]",
  },
  misconception: {
    textClass: "text-[#b91c1c]",
    dotClass: "bg-[#dc2626]",
    barClass: "bg-[#dc2626]",
  },
  untested: {
    textClass: "text-[#6b7280]",
    dotClass: "bg-[#9ca3af]",
    barClass: "bg-[#d4cdc2]",
  },
};

export function getMasteryBarClass(status: MasteryStatus): string {
  return STATUS_STYLE[status].barClass;
}

export function MasteryBadge({
  status,
  className,
}: {
  status: MasteryStatus;
  className?: string;
}) {
  const { t } = useLocale();
  const { textClass, dotClass } = STATUS_STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.06em] uppercase whitespace-nowrap",
        textClass,
        className,
      )}
    >
      <span className={cn("h-2 w-2 shrink-0 rounded-full", dotClass)} />
      {t.dashboard.statusLabels[status]}
    </span>
  );
}
