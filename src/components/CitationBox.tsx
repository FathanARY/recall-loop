"use client";

import { Check, Quote, ShieldAlert } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { cn } from "@/lib/utils";

interface CitationBoxProps {
  sourceQuote: string;
  quoteVerified: boolean;
  className?: string;
}

export function CitationBox({
  sourceQuote,
  quoteVerified,
  className,
}: CitationBoxProps) {
  const { t } = useLocale();

  return (
    <div
      className={cn(
        "paper-ruled rounded-xl border border-[#e5dfd5] p-5",
        className,
      )}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.08em] text-[#57534e] uppercase">
          <Quote className="h-3.5 w-3.5 text-[#6b7280]" />
          {t.citation.heading}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 font-mono text-xs font-medium",
            quoteVerified ? "text-[#0e9f6e]" : "text-[#b45309]",
          )}
        >
          {quoteVerified ? (
            <>
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              {t.citation.verified}
            </>
          ) : (
            <>
              <ShieldAlert className="h-3.5 w-3.5" />
              {t.citation.paraphrased}
            </>
          )}
        </span>
      </div>
      <blockquote className="text-[15px] leading-7 text-[#111113]">
        <span className="rounded-xs bg-[#ffe169]/65 px-0.5 box-decoration-clone">
          &ldquo;{sourceQuote}&rdquo;
        </span>
      </blockquote>
    </div>
  );
}
