"use client";

import Image from "next/image";
import Link from "next/link";
import {
  BarChart3,
  BookOpenText,
  ChevronRight,
  FileText,
  Home,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface WorkspaceShellProps {
  studySetId: string;
  studySetTitle: string;
  activeSection: "quiz" | "mastery" | "notes";
  centerSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  progressPercent?: number;
  onSelectNotes?: () => void;
  children: React.ReactNode;
}

export function WorkspaceShell({
  studySetId,
  studySetTitle,
  activeSection,
  centerSlot,
  rightSlot,
  progressPercent,
  onSelectNotes,
  children,
}: WorkspaceShellProps) {
  const navItems = [
    {
      id: "home",
      label: "Home",
      href: "/",
      Icon: Home,
      active: false,
      onClick: undefined,
    },
    {
      id: "quiz",
      label: "Quiz",
      href: `/study/${studySetId}`,
      Icon: BookOpenText,
      active: activeSection === "quiz",
      onClick: undefined,
    },
    {
      id: "mastery",
      label: "Mastery",
      href: `/study/${studySetId}/dashboard`,
      Icon: BarChart3,
      active: activeSection === "mastery",
      onClick: undefined,
    },
    {
      id: "notes",
      label: "Notes",
      href: `/study/${studySetId}/dashboard#original-notes`,
      Icon: FileText,
      active: activeSection === "notes",
      onClick: onSelectNotes,
    },
  ] as const;

  return (
    <div className="min-h-screen bg-[#fcfaf7] text-[#111113]">
      {/* Slim Pelajarin.ai-inspired Top Workspace Bar */}
      <header className="sticky top-0 z-30 border-b border-[#eae6df] bg-white/95 backdrop-blur-sm">
        <div className="relative flex h-[52px] items-center justify-between gap-3 px-3 sm:px-5">
          {/* Left: Brand Logo + Breadcrumb */}
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/"
              aria-label="RecallLoop Home"
              className="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111113]"
            >
              <Image
                src="/recall-loop-logo.jpeg"
                alt="RecallLoop"
                width={26}
                height={26}
                priority
                className="h-[26px] w-[26px] rounded-md object-cover ring-1 ring-black/10"
              />
              <span className="hidden font-display text-[15px] font-bold tracking-tight text-[#111113] lg:inline">
                RecallLoop
              </span>
            </Link>

            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9ca3af]" />

            <Link
              href={`/study/${studySetId}/dashboard`}
              className="truncate text-xs font-medium text-[#111113] hover:text-[#ff5a1f] sm:text-sm"
              title={studySetTitle}
            >
              {studySetTitle}
            </Link>
          </div>

          {/* Center: Optional progress text (e.g. Question 2 of 5) */}
          {centerSlot ? (
            <div className="hidden shrink-0 md:block">{centerSlot}</div>
          ) : null}

          {/* Right: Contextual Actions */}
          <div className="flex shrink-0 items-center gap-2">{rightSlot}</div>

          {/* Flush 3px Tangerine Progress Bar along bottom edge of top bar */}
          {typeof progressPercent === "number" ? (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[3px] bg-[#f1ece4]"
              aria-hidden="true"
            >
              <div
                className="h-full bg-[#ff5a1f] transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
                style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
              />
            </div>
          ) : null}
        </div>

        {/* Compact Mobile Sub-Nav Strip (< md) */}
        <nav
          aria-label="Workspace navigation"
          className="flex items-center justify-around border-t border-[#f1ece4] bg-white px-2 py-1 md:hidden"
        >
          {navItems.map(({ id, label, href, Icon, active, onClick }) =>
            onClick ? (
              <button
                key={id}
                type="button"
                onClick={onClick}
                className={cn(
                  "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-[11px] font-medium transition-colors",
                  active
                    ? "bg-[#fff4ee] text-[#ff5a1f]"
                    : "text-[#6b7280] hover:text-[#111113]",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ) : (
              <Link
                key={id}
                href={href}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-[11px] font-medium transition-colors",
                  active
                    ? "bg-[#fff4ee] text-[#ff5a1f]"
                    : "text-[#6b7280] hover:text-[#111113]",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </Link>
            ),
          )}
        </nav>
      </header>

      <div className="flex min-h-[calc(100vh-52px)]">
        {/* Narrow 64px Vertical Left Icon Rail on Desktop (Pelajarin.ai Pattern) */}
        <aside
          aria-label="Workspace rail"
          className="sticky top-[52px] hidden h-[calc(100vh-52px)] w-16 shrink-0 flex-col items-center gap-1.5 border-r border-[#eae6df] bg-white py-3.5 md:flex"
        >
          {navItems.map(({ id, label, href, Icon, active, onClick }) => {
            const itemClass = cn(
              "flex w-12 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors duration-150",
              active
                ? "bg-[#fff4ee] text-[#ff5a1f]"
                : "text-[#6b7280] hover:bg-[#f7f4ee] hover:text-[#111113]",
            );

            return onClick ? (
              <button
                key={id}
                type="button"
                onClick={onClick}
                className={cn(itemClass, "cursor-pointer")}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                <span>{label}</span>
              </button>
            ) : (
              <Link key={id} href={href} className={itemClass}>
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                <span>{label}</span>
              </Link>
            );
          })}
        </aside>

        {/* Main Workspace Canvas */}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
