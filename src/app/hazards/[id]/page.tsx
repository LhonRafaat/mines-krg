import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cite } from "@/components/ui/Cite";
import { ConfidenceBadge } from "@/components/ui/ConfidenceBadge";
import { HazardFigure } from "@/components/ui/HazardFigure";
import { getHazard, getHazardCatalogue } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";

export function generateStaticParams() {
  return getHazardCatalogue().hazards.map((h) => ({ id: h.id }));
}

export async function generateMetadata(props: PageProps<"/hazards/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const h = getHazard(id);
  const t = await getDictionary();
  return { title: h ? `${h.name} — ${t.pages.hazards.entrySuffix}` : t.pages.hazards.metaTitle, description: h?.summary };
}

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid gap-1 border-b border-rule py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
    <dt className="text-sm text-ink-3">{label}</dt>
    <dd className="text-sm leading-relaxed text-ink">{children}</dd>
  </div>
);

export default async function HazardPage(props: PageProps<"/hazards/[id]">) {
  const { id } = await props.params;
  const h = getHazard(id);
  if (!h) notFound();
  const { categories } = getHazardCatalogue();
  const category = categories.find((c) => c.id === h.category)!;
  const victims = h.victim_records.reduce((s, v) => s + v.victims, 0);

  return (
    <article className="mx-auto max-w-4xl px-4 pb-10 pt-12 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-ink-3">
        <Link href="/hazards" className="hover:text-ink">
          Hazards
        </Link>{" "}
        /{" "}
        <Link href={`/hazards#${category.id}`} className="hover:text-ink">
          {category.label}
        </Link>
      </nav>
      <p className="eyebrow mt-6">{h.type_label}</p>
      <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{h.name}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <ConfidenceBadge level={h.confidence} />
        {h.documented_in_kri ? <span className="rounded-full border border-rule bg-surface px-2 py-0.5 text-[0.72rem] text-ink-2">Documented in the Kurdistan Region</span> : null}
      </div>
      <p className="prose-atlas mt-6 text-ink">{h.summary}</p>

      <div role="note" className="mt-6 rounded-lg border-l-4 border-[var(--safety-accent)] bg-surface p-4 text-sm text-ink">
        This description is for awareness only. If you see anything like this — or anything you are unsure about — do not touch it, move
        away and call IKMAA on <a className="font-semibold underline" href="tel:182">182</a>.
      </div>

      {h.images.length > 0 && (
        <section className="mt-8" aria-labelledby="looks-like">
          <h2 id="looks-like" className="font-serif text-2xl font-semibold text-ink">
            What it can look like
          </h2>
          <p className="mt-2 text-sm text-ink-2">
            Mines and munitions in the ground are often partly buried, dirty, rusted, broken or overgrown, and may look quite different
            from these photographs. If something looks like this — or you are not sure what it is — treat it as dangerous.
          </p>
          <div className={`mt-4 grid gap-4 ${h.images.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {h.images.map((img, i) => (
              <HazardFigure key={img.id} image={img} eager={i === 0} sizes={h.images.length > 1 ? "(min-width: 640px) 440px, 100vw" : "(min-width: 896px) 896px, 100vw"} />
            ))}
          </div>
        </section>
      )}

      <dl className="mt-8">
        <Row label="Alternative names">{h.alt_names.length ? h.alt_names.join(", ") : "—"}</Row>
        <Row label="Category">{category.label}</Row>
        <Row label="Country of origin">
          {h.origin?.country ? (
            <>
              {h.origin.country}
              <span className="mt-1 block text-xs text-ink-3">
                Designation: &ldquo;{h.origin.designation}&rdquo; <Cite id={h.origin.source.id} locator={h.origin.source.locator} />
              </span>
            </>
          ) : (
            <span className="text-ink-3">Not documented in the sources reviewed.</span>
          )}
        </Row>
        <Row label="Manufacturer">
          {h.manufacturer ? (
            <>
              {h.manufacturer.text} <Cite id={h.manufacturer.source.id} locator={h.manufacturer.source.locator} />
            </>
          ) : (
            <span className="text-ink-3">Not documented in the sources reviewed.</span>
          )}
        </Row>
        <Row label="Period documented">{h.period_documented}</Row>
        <Row label="Historical context">{h.historical_context ?? <span className="text-ink-3">—</span>}</Row>
        <Row label="Identification photographs">
          {h.images.length ? (
            <span>
              {h.images.length} {h.images.length === 1 ? "photograph" : "photographs"} above, each with its licence and source.{" "}
              <Link href="/about#images" className="link">
                Image policy
              </Link>
            </span>
          ) : (
            <span className="text-ink-3">
              No photograph with a verifiable licence found yet (see{" "}
              <Link href="/about#images" className="link">
                image policy
              </Link>
              ).
            </span>
          )}
        </Row>
      </dl>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">Evidence of documentation in the Kurdistan Region</h2>
        <ul className="mt-4 space-y-3">
          {h.evidence.map((e, i) => (
            <li key={i} className="rounded-lg border border-rule bg-surface p-4 text-sm">
              <p className="text-ink">{e.text}</p>
              <div className="mt-2">
                <Cite id={e.source_id} locator={e.locator} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">Humanitarian impact</h2>
        {victims ? (
          <>
            <p className="mt-3 text-sm text-ink-2">
              IKMAA casualty records for 2023–2025 name this type in accidents affecting {victims} {victims === 1 ? "person" : "people"}. Records
              are by district only; no personal details are published.
            </p>
            <div className="mt-4 overflow-x-auto">
            <table className="table-atlas min-w-[40rem]">
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Directorate</th>
                  <th>District</th>
                  <th>Recorded as</th>
                  <th className="num">People</th>
                  <th>Source</th>
                </tr>
              </thead>
              <tbody>
                {h.victim_records.map((v, i) => (
                  <tr key={i}>
                    <td>{v.year}</td>
                    <td>{v.directorate}</td>
                    <td>{v.district ?? <span className="text-ink-3">not given</span>}</td>
                    <td>
                      {v.model}
                      {v.joint ? <span className="block text-xs text-ink-3">accident attributed to more than one type</span> : null}
                    </td>
                    <td className="num">{v.victims}</td>
                    <td>
                      <Cite id={v.source_id} locator={v.locator} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        ) : (
          <p className="mt-3 text-sm text-ink-2">Not named in IKMAA casualty records for 2023–2025. Most casualty records do not identify the device.</p>
        )}
      </section>
    </article>
  );
}
