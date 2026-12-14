"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Floating "Open the map" button on every page except the map itself. */
export function MapButton({ label }: { label: string }) {
  const pathname = usePathname();
  if (pathname === "/map" || pathname.startsWith("/map/")) return null;
  return (
    <Link
      href="/map"
      className="no-print fixed bottom-5 inset-e-5 z-40 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-ink/25 ring-1 ring-white/15 transition-colors hover:bg-ink/90 sm:bottom-6 sm:inset-e-6"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 3 3 5.5v15.5l6-2.5 6 2.5 6-2.5V3l-6 2.5L9 3Z" />
        <path d="M9 3v15.5M15 5.5V21" />
      </svg>
      {label}
    </Link>
  );
}
