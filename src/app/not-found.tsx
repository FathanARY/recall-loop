import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { BrandHeader } from "@/components/BrandHeader";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <BrandHeader />
      <main className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-xs">
          <BookOpen className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Study set not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          This study session does not exist or belongs to a different browser
          session. Start a fresh diagnostic quiz from the home workspace.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to RecallLoop
        </Link>
      </main>
    </div>
  );
}