import Link from "next/link";

/** Client-safe citation chip (the server <Cite> looks sources up itself). */
export function SourceChip({ id, short, locator }: { id: string; short: string; locator?: string | null }) {
  return (
    <Link
      href={`/sources#${id}`}
      className="inline-flex max-w-full items-baseline gap-1 rounded border border-rule bg-surface px-1.5 py-px text-[0.72rem] leading-snug text-ink-2 hover:border-rule-strong hover:text-ink"
    >
      <span aria-hidden>↗</span>
      <span className="break-words">
        {short}
        {locator ? <span className="text-ink-3"> · {locator}</span> : null}
      </span>
    </Link>
  );
}
