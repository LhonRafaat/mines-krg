import type { Metadata } from "next";
import Link from "next/link";
import { Cite } from "@/components/ui/Cite";
import { HazardFigure } from "@/components/ui/HazardFigure";
import { getHazardCatalogue, getSafety } from "@/lib/data";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Safety — what to do if you find a mine",
  description: "If you see a mine or suspicious object in the Kurdistan Region: do not touch it, move away, warn others and call IKMAA's free hotline 182.",
};

export default function SafetyPage() {
  const safety = getSafety();
  const hotline = safety.contacts.find((c) => c.id === "ikmaa-hotline")!;
  const others = safety.contacts.filter((c) => c.id !== "ikmaa-hotline");
  // photographs of devices as people actually encounter them: in the ground, weathered, scattered
  const asFound = getHazardCatalogue()
    .hazards.flatMap((h) => h.images.map((img) => ({ img, hazard: h })))
    .filter(({ img }) => ["in-ground", "as-found", "recovered"].includes(img.context) || img.id === "uxo-scattered-iraq-2005");

  return (
    <>
      <section className="bg-[var(--safety-bg)] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[3fr_2fr]">
          <div>
            <p className="eyebrow !text-white/70">Public safety</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight sm:text-5xl">If you see a mine or anything suspicious</h1>
            <ol className="mt-8 space-y-5">
              {safety.key_messages.map((m, i) => (
                <li key={m.id} className="flex gap-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--safety-accent)] text-lg font-bold text-[var(--safety-bg)]">{i + 1}</span>
                  <span>
                    <span className="block text-xl font-semibold">{m.title}</span>
                    <span className="mt-1 block text-white/80">{m.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <aside className="self-start rounded-xl bg-white p-6 text-ink">
            <p className="eyebrow">Report it — free call</p>
            <p className="mt-2 text-sm text-ink-2">{hotline.label}</p>
            <a href={hotline.href} className="mt-1 block text-6xl font-bold tracking-tight text-ink">
              {hotline.value}
            </a>
            <p className="mt-3 text-sm text-ink-2">{hotline.description}</p>
            <div className="mt-4 space-y-2 border-t border-rule pt-3 text-xs text-ink-3">
              {hotline.sources.map((s) => (
                <p key={s.id}>
                  &ldquo;{s.quote}&rdquo; <Cite id={s.id} />
                </p>
              ))}
              <p>Last checked {fmtDate(hotline.last_verified)}.</p>
            </div>
            {others.map((c) => (
              <p key={c.id} className="mt-4 text-sm">
                {c.label}:{" "}
                <a className="link" href={c.href} rel="noopener noreferrer" target="_blank">
                  {c.value}
                </a>
              </p>
            ))}
          </aside>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6" aria-labelledby="as-found">
        <h2 id="as-found" className="font-serif text-3xl font-semibold text-ink">
          What they can look like where people find them
        </h2>
        <p className="prose-atlas mt-3 max-w-3xl text-ink-2">
          Mines and unexploded munitions rarely look like museum pieces. They are half-buried, dusty, rusted, overgrown or broken, and can be
          mistaken for a stone, a tin lid or scrap metal. If you see anything like these — or anything you are not sure about — stop, do not
          go closer, go back the way you came and call <a href="tel:182" className="font-semibold text-ink underline">182</a>.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {asFound.map(({ img, hazard }) => (
            <li key={img.id}>
              <HazardFigure image={img} compact sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" />
              <Link href={`/hazards/${hazard.id}`} className="link mt-1 inline-block text-xs">
                {hazard.name} — catalogue entry
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <section>
          <h2 className="font-serif text-2xl font-semibold text-ink">{safety.signs.title}</h2>
          <ul className="mt-4 space-y-3">
            {safety.signs.items.map((s) => (
              <li key={s} className="flex gap-3 text-ink">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-ink-2">
            {safety.signs.context} <Cite id={safety.signs.context_source.id} locator={safety.signs.context_source.locator} />
          </p>
        </section>
        <section>
          <h2 className="font-serif text-2xl font-semibold text-ink">Never</h2>
          <ul className="mt-4 space-y-3">
            {safety.never.map((s) => (
              <li key={s} className="flex gap-3 text-ink">
                <span aria-hidden className="font-bold text-link">✕</span>
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-ink-2">
            The <Link href="/map" className="link">map</Link> shows only what has been recorded, summarised by district. Land shown without
            recorded hazards may still be contaminated — especially near borders, former front lines and military positions.
          </p>
        </section>
      </div>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-lg border border-dashed border-rule-strong bg-surface p-5 text-sm">
          <h2 className="font-semibold text-ink">Not yet verified for this page</h2>
          <p className="mt-1 text-ink-2">We only publish contact details confirmed by an official source. These are still being checked:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-2">
            {safety.pending_verification.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
