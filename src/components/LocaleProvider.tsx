"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  UI_COPY,
  UI_LOCALE_COOKIE,
  type UiCopy,
  type UiLocale,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface LocaleContextValue {
  locale: UiLocale;
  setLocale: (next: UiLocale) => void;
  t: UiCopy;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  setLocale: () => {},
  t: UI_COPY.en,
});

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: UiLocale;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<UiLocale>(initialLocale);

  const setLocale = useCallback((next: UiLocale) => {
    setLocaleState(next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
      document.cookie = `${UI_LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    }
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: UI_COPY[locale],
    }),
    [locale, setLocale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}

export function LocaleToggle({
  variant = "surface",
  className,
}: {
  variant?: "hero" | "surface";
  className?: string;
}) {
  const { locale, setLocale } = useLocale();
  const isHero = variant === "hero";

  return (
    <div
      role="group"
      aria-label="Interface language"
      className={cn(
        "inline-flex items-center rounded-full p-0.5 font-mono text-xs font-semibold",
        isHero
          ? "border border-white/30 bg-black/15"
          : "border border-[#e5dfd5] bg-[#f3eee5]",
        className,
      )}
    >
      {(["id", "en"] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            data-testid={`locale-${code}`}
            aria-pressed={active}
            onClick={() => setLocale(code)}
            className={cn(
              "cursor-pointer rounded-full px-2.5 py-1 uppercase transition-colors duration-150",
              isHero
                ? active
                  ? "bg-white text-[#111113]"
                  : "text-white/85 hover:text-white"
                : active
                  ? "bg-white text-[#111113] shadow-2xs ring-1 ring-black/8"
                  : "text-[#6b7280] hover:text-[#111113]",
            )}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
