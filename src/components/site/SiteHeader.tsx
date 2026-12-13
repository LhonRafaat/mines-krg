"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV = [
  { href: "/map", label: "Map" },
  { href: "/hazards", label: "Hazards" },
  { href: "/history", label: "History" },
  { href: "/clearance", label: "Clearance" },
  { href: "/casualties", label: "Casualties" },
  { href: "/sources", label: "Sources" },
  { href: "/safety", label: "Safety" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="no-print border-b border-rule bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/80">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-baseline gap-2" aria-label="Landmine Atlas — Kurdistan Region of Iraq, home">
          <span className="font-serif text-xl font-semibold tracking-tight text-ink">Landmine Atlas</span>
          <span className="hidden text-sm text-ink-3 sm:inline">Kurdistan Region of Iraq</span>
        </Link>
        <nav aria-label="Main" className="ml-auto hidden md:block">
          <ul className="flex items-center gap-1 text-sm">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active(item.href) ? "page" : undefined}
                  className={[
                    "rounded px-2.5 py-1.5 font-medium uppercase tracking-[0.06em] text-[0.78rem] transition-colors",
                    item.href === "/safety" ? "text-link" : "text-ink-2",
                    active(item.href) ? "bg-surface-2 text-ink" : "hover:bg-surface-2 hover:text-ink",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          className="ml-auto rounded border border-rule px-3 py-1.5 text-sm font-medium md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-rule md:hidden">
          <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-1 px-4 py-3">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active(item.href) ? "page" : undefined}
                  className={`block rounded px-3 py-2 text-sm font-medium ${active(item.href) ? "bg-surface-2" : ""}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
