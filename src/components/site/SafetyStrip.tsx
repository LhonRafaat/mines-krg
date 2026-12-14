import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/** Persistent, calm safety line at the top of every page. */
export function SafetyStrip({ t }: { t: Dictionary["safetyStrip"] }) {
  return (
    <div className="no-print bg-[var(--safety-bg)] text-[var(--safety-ink)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm sm:px-6">
        <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-[var(--safety-accent)]" />
        <p>
          <strong className="font-semibold">{t.lead}</strong> {t.body}{" "}
          <a href="tel:182" className="font-semibold text-[var(--safety-accent)] underline underline-offset-2">
            182
          </a>
          {t.after}
        </p>
        <Link href="/safety" className="ms-auto text-white/80 underline underline-offset-2 hover:text-white">
          {t.whatToDo}
        </Link>
      </div>
    </div>
  );
}
