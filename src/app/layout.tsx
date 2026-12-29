import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  Bricolage_Grotesque,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { LocaleProvider } from "@/components/LocaleProvider";
import { parseUiLocale, UI_LOCALE_COOKIE, type UiLocale } from "@/lib/i18n";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RecallLoop — Diagnostic Active-Recall & Socratic Mastery Engine",
  description:
    "Turn study notes or PDFs into source-cited diagnostic quizzes, catch high-confidence misconceptions, learn via 2-stage streaming Socratic hints, and master weak spots.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let initialLocale: UiLocale = "en";
  try {
    const cookieStore = await cookies();
    initialLocale = parseUiLocale(cookieStore.get(UI_LOCALE_COOKIE)?.value);
  } catch {
    initialLocale = "en";
  }

  return (
    <html
      lang={initialLocale}
      className={`${bricolage.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#fcfaf7] font-sans text-[#111113] antialiased">
        <LocaleProvider initialLocale={initialLocale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
