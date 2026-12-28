import Image from "next/image";
import Link from "next/link";

interface BrandHeaderProps {
  rightSlot?: React.ReactNode;
}

export function BrandHeader({ rightSlot }: BrandHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#eae6df] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111113]"
        >
          <Image
            src="/recall-loop-logo.jpeg"
            alt="RecallLoop"
            width={28}
            height={28}
            priority
            className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/10"
          />
          <span className="font-display text-base font-bold tracking-tight text-[#111113]">
            RecallLoop
          </span>
        </Link>
        {rightSlot ? <div className="flex items-center gap-2">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
