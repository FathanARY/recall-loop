import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { BrandHeader } from "@/components/BrandHeader";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#fcfaf7] text-[#111113]">
      <BrandHeader />
      <main className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e5dfd5] bg-white text-[#57534e]">
          <BookOpen className="h-5 w-5" />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#111113]">
          Study set not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#4b5563]">
          This study session does not exist or belongs to a different browser
          session. Start a fresh diagnostic quiz from the home workspace.
        </p>
        <Link
          href="/"
          className="btn-press mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#111113] px-5 text-sm font-semibold text-white hover:bg-[#232327] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111113]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to RecallLoop
        </Link>
      </main>
    </div>
  );
}
