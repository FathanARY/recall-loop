"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LandingHeaderProps {
  hasRecentSets?: boolean;
}

export function LandingHeader({ hasRecentSets = false }: LandingHeaderProps) {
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
        floating ? "pt-3" : "pt-5 sm:pt-7",
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-13 items-center justify-between gap-4 rounded-full px-4 sm:px-5",
          "transition-[max-width,background-color,border-color,box-shadow] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]",
          floating
            ? "max-w-[920px] border border-[#e5dfd5] bg-white/88 text-[#111113] shadow-[0_8px_30px_rgba(17,17,19,0.08)] backdrop-blur-md"
            : "max-w-[1100px] border border-transparent bg-transparent text-white",
        )}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111113]"
        >
          <Image
            src="/recall-loop-logo.jpeg"
            alt="RecallLoop"
            width={28}
            height={28}
            priority
            className={cn(
              "h-7 w-7 rounded-lg object-cover",
              floating ? "ring-1 ring-black/10" : "ring-1 ring-white/25",
            )}
          />
          <span className="font-display text-[17px] font-bold tracking-tight">
            RecallLoop
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className={cn(
            "hidden items-center text-sm font-medium md:flex",
            "transition-[gap] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]",
            floating ? "gap-6 text-[#4b5563]" : "gap-8 text-white/90",
          )}
        >
          <a
            href="#start-session"
            className={cn(
              "transition-colors duration-150",
              floating ? "hover:text-[#111113]" : "hover:text-white",
            )}
          >
            Samples
          </a>
          <a
            href="#how-it-works"
            className={cn(
              "transition-colors duration-150",
              floating ? "hover:text-[#111113]" : "hover:text-white",
            )}
          >
            How it works
          </a>
          {hasRecentSets ? (
            <a
              href="#recent-library"
              className={cn(
                "transition-colors duration-150",
                floating ? "hover:text-[#111113]" : "hover:text-white",
              )}
            >
              Library
            </a>
          ) : null}
        </nav>

        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "hidden font-mono text-[11px] font-medium tracking-wider uppercase sm:inline-block",
              floating ? "text-[#6b7280]" : "text-white/80",
            )}
          >
            ID · EN
          </span>
          <a
            href="#start-session"
            className="btn-press inline-flex h-9 items-center justify-center rounded-full bg-[#111113] px-4 text-xs font-semibold text-white hover:bg-[#232327] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111113]"
          >
            Try Free
          </a>
        </div>
      </div>
    </header>
  );
}
