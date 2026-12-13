import Link from "next/link";
import { getSource } from "@/lib/data";

/**
 * Inline citation chip. Links to the source's entry in the registry (/sources#id) and
 * carries the locator (table, page) so a reader can verify the figure.
 */
export function Cite({ id, locator, className = "" }: { id: string; locator?: string | null; className?: string }) {
  const s = getSource(id);
  if (!s) throw new Error(`Cite: unknown source ${id}`);
  return (
    <Link
      href={`/sources#${s.id}`}
      className={`inline-flex max-w-full items-baseline gap-1 rounded border border-rule bg-surface px-1.5 py-px align-baseline text-[0.72rem] leading-snug text-ink-2 no-underline hover:border-rule-strong hover:text-ink ${className}`}
      title={`${s.title} — ${s.publisher}${locator ? ` · ${locator}` : ""}`}
    >
      <span aria-hidden>↗</span>
      <span className="break-words">
        {s.short}
        {locator ? <span className="text-ink-3"> · {locator}</span> : null}
      </span>
    </Link>
  );
}
