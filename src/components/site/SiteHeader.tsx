"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { setLanguage } from "@/lib/i18n/actions";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export type HeaderText = Pick<Dictionary, "site" | "nav" | "switcher">;

export function SiteHeader({ t }: { t: HeaderText }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const nav = [
    { href: "/map", label: t.nav.map },
    { href: "/hazards", label: t.nav.hazards },
    { href: "/history", label: t.nav.history },
    { href: "/clearance", label: t.nav.clearance },
    { href: "/casualties", label: t.nav.casualties },
    { href: "/sources", label: t.nav.sources },
    { href: "/safety", label: t.nav.safety },
  ];

  return (
    <header className="no-print border-b border-rule bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/80">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6">
        <Link href="/" className="group flex shrink-0 items-baseline gap-2 whitespace-nowrap" aria-label={t.site.homeAria}>
          <span className="font-serif text-xl font-semibold tracking-tight text-ink">{t.site.name}</span>
          <span className="hidden text-sm text-ink-3 sm:inline lg:hidden xl:inline">{t.site.region}</span>
        </Link>
        <nav aria-label={t.nav.mainAria} className="ms-auto hidden lg:block">
          <ul className="flex items-center gap-1 text-sm">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active(item.href) ? "page" : undefined}
                  className={[
                    "whitespace-nowrap rounded px-2.5 py-1.5 font-medium uppercase tracking-[0.06em] text-[0.78rem] transition-colors",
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
        <form action={setLanguage} className="ms-auto shrink-0 lg:ms-0">
          <button
            type="submit"
            name="lang"
            value={t.switcher.to}
            lang={t.switcher.to}
            aria-label={t.switcher.aria}
            className="rounded border border-rule px-2.5 py-1 text-sm font-medium text-ink-2 hover:bg-surface-2 hover:text-ink"
          >
            {t.switcher.label}
          </button>
        </form>
        <button
          type="button"
          className="shrink-0 rounded border border-rule px-3 py-1.5 text-sm font-medium lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? t.nav.close : t.nav.menu}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label={t.nav.mainAria} className="border-t border-rule lg:hidden">
          <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-1 px-4 py-3 sm:grid-cols-4 sm:px-6">
            {nav.map((item) => (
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
