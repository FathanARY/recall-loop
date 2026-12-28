import { CheckCircle2, Quote, ShieldAlert } from "lucide-react";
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
  return (
    <div
      className={cn(
        "rounded-lg border border-slate-200 bg-slate-50/90 p-3.5",
        className,
      )}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
          <Quote className="h-3.5 w-3.5 text-slate-500" />
          Source Citation
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
            quoteVerified
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800",
          )}
        >
          {quoteVerified ? (
            <>
              <CheckCircle2 className="h-3 w-3" />
              Verified in notes
            </>
          ) : (
            <>
              <ShieldAlert className="h-3 w-3" />
              Paraphrased
            </>
          )}
        </span>
      </div>
      <blockquote className="border-l-2 border-indigo-300 pl-3 text-sm leading-6 text-slate-700">
        &ldquo;{sourceQuote}&rdquo;
      </blockquote>
    </div>
  );
}