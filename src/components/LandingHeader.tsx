"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LocaleToggle, useLocale } from "@/components/LocaleProvider";
import { cn } from "@/lib/utils";

interface LandingHeaderProps {
  hasRecentSets?: boolean;
}

export function LandingHeader({ hasRecentSets = false }: LandingHeaderProps) {
  const { t } = useLocale();
  const [floating, setFloating] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setFloating(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 px-4 sm:px-6",
        "transition-[padding] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]",
        floating ? "pt-3.5" : "pt-4 sm:pt-5",
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-15 items-center justify-between gap-4 rounded-full px-5 sm:px-6",
          "transition-[max-width,background-color,border-color,box-shadow] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]",
          floating
            ? "max-w-[1040px] border border-[#e5dfd5] bg-white/90 text-[#111113] shadow-[0_10px_34px_rgba(17,17,19,0.09)] backdrop-blur-md"
            : "max-w-[1260px] border border-transparent bg-transparent text-white",
        )}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-3 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111113]"
        >
          <Image
            src="/recall-loop-logo.jpeg"
            alt="RecallLoop"
            width={32}
            height={32}
            priority
            className={cn(
              "h-8 w-8 rounded-lg object-cover",
              floating ? "ring-1 ring-black/10" : "ring-1 ring-white/25",
            )}
          />
          <span className="font-display text-xl font-bold tracking-tight">
            RecallLoop
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className={cn(
            "hidden items-center text-[15px] font-medium md:flex",
            "transition-[gap] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]",
            floating ? "gap-7 text-[#4b5563]" : "gap-9 text-white/90",
          )}
        >
          <a
            href="#start-session"
            className={cn(
              "transition-colors duration-150",
              floating ? "hover:text-[#111113]" : "hover:text-white",
            )}
          >
            {t.nav.samples}
          </a>
          <a
            href="#how-it-works"
            className={cn(
              "transition-colors duration-150",
              floating ? "hover:text-[#111113]" : "hover:text-white",
            )}
          >
            {t.nav.howItWorks}
          </a>
          {hasRecentSets ? (
            <a
              href="#recent-library"
              className={cn(
                "transition-colors duration-150",
                floating ? "hover:text-[#111113]" : "hover:text-white",
              )}
            >
              {t.nav.library}
            </a>
          ) : null}
        </nav>

        <div className="flex items-center gap-3">
          <LocaleToggle variant={floating ? "surface" : "hero"} />
          <a
            href="#start-session"
            className="btn-press inline-flex h-10 items-center justify-center rounded-full bg-[#111113] px-5 text-sm font-semibold text-white hover:bg-[#232327] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111113]"
          >
            {t.nav.tryFree}
          </a>
        </div>
      </div>
    </header>
  );
}
