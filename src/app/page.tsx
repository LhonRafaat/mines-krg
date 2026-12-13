import Image from "next/image";
import Link from "next/link";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { SnapshotChart, type Snapshot } from "@/components/charts/SnapshotChart";
import { MapExplorerLoader } from "@/components/map/MapExplorerLoader";
import { Cite } from "@/components/ui/Cite";
import { fitClass } from "@/components/ui/HazardFigure";
import { DiscrepancyNote } from "@/components/ui/Discrepancy";
import { Section } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/StatTile";
import { getContamination, getHazardCatalogue, getMapBundle, getObservation, getSafety, getTimeline } from "@/lib/data";
import { fmtInt, fmtKm2 } from "@/lib/format";

export default function HomePage() {
  const bundle = getMapBundle();
  const contamination = getContamination();
  const t25 = contamination.by_year[2025].totals;
  const ied25 = getObservation("kri-ied-remaining-2025");
  const cleared25 = getObservation("kri-cleared-2025");
  const reduced25 = getObservation("kri-reduced-2025");
  const ap25 = getObservation("kri-ap-destroyed-clearance-2025").value + getObservation("kri-ap-destroyed-da-2025").value;
  const uxo25 = getObservation("kri-uxo-destroyed-clearance-2025").value + getObservation("kri-uxo-destroyed-da-2025").value;
  const { periods } = getTimeline();
  const { hazards } = getHazardCatalogue();
  const featured = ["valmara-69", "vs-50", "ts-50", "pomz", "tm-46", "mk-118"].map((id) => hazards.find((h) => h.id === id)!);
  const safety = getSafety();

  const snapshots: Snapshot[] = [
    { id: "general-survey", year: 1998, dateLabel: "1992–2003", km2: 442, kind: "survey", method: "NGO general and emergency surveys; contaminated extent not precisely known", source: "Iraq Article 5 extension request (2017), Table 3" },
    { id: "ilis-2006", year: 2006, dateLabel: "2004–2006", km2: 776, kind: "survey", method: "Landmine Impact Survey — community-based suspected areas", source: "Iraq Article 5 extension request (2017), Table 4" },
    { id: "ikmaa-2017", year: 2017, dateLabel: "Feb 2017", km2: 320, qualifier: "< ", kind: "official", method: "IKMAA estimate after technical survey and clearance", source: "IKMAA presentation, February 2017" },
    ...contamination.years.map((y) => ({
      id: `art7-${y}`,
      year: y + 0.9,
      dateLabel: `End ${y}`,
      km2: Math.round(contamination.by_year[y].totals.total_area_m2 / 1e5) / 10,
      kind: "official" as const,
      method: "Areas known or suspected to contain AP mines (IMAS land-release categories)",
      source: `Iraq Article 7 report covering ${y}, Table 4`,
    })),
  ];

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 sm:pt-20">
        <p className="eyebrow">A public research archive</p>
        <h1 className="mt-4 max-w-4xl font-serif text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl">
          Explosive contamination in the Kurdistan Region of Iraq
        </h1>
        <p className="prose-atlas mt-6 max-w-2xl text-ink-2">
          Four decades of war left the mountains and borderlands of the Kurdistan Region among the most heavily mined places on earth. This
          archive maps what is recorded today, where it came from, how it is being cleared, and who it harms — with every figure traced to
          its source.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/map" className="rounded-md bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink/90">
            Explore the map
          </Link>
          <Link href="/safety" className="rounded-md border border-ink px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-2">
            What to do if you find a mine
          </Link>
        </div>
      </section>

      {/* Map */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6" aria-label="Interactive map">
        <MapExplorerLoader bundle={bundle} variant="embed" />
      </section>

      {/* Key statistics */}
      <Section eyebrow="Where things stand" title="Recorded contamination at the end of 2025" intro={<p>Official figures reported by the Iraqi Kurdistan Mine Action Agency (IKMAA) through Iraq&apos;s annual Mine Ban Treaty report. They cover areas recorded so far; border areas that cannot be surveyed for security reasons are not included.</p>}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Land recorded as mined"
            value={fmtKm2(t25.total_area_m2, { digits: 1 }).replace(" km²", "")}
            unit="km²"
            period="Anti-personnel mines, 31 Dec 2025"
            confidence="HIGH"
            cite={<Cite id="iraq-art7-2026" locator="Table 4" />}
            note={<>Plus {fmtKm2(ied25.value)} with improvised mines.</>}
          />
          <StatTile
            label="Hazardous areas"
            value={fmtInt(t25.cha_count + t25.sha_count)}
            period="31 Dec 2025"
            confidence="HIGH"
            cite={<Cite id="iraq-art7-2026" locator="Table 4" />}
            note={<>{fmtInt(t25.cha_count)} confirmed, {fmtInt(t25.sha_count)} suspected.</>}
          />
          <StatTile
            label="Land released in 2025"
            value={fmtKm2(cleared25.value + reduced25.value, { digits: 2 }).replace(" km²", "")}
            unit="km²"
            period="1 Jan – 31 Dec 2025"
            confidence="HIGH"
            cite={<Cite id="iraq-art7-2026" locator="Table 10" />}
            note={<>{fmtKm2(cleared25.value)} cleared and {fmtKm2(reduced25.value)} released by technical survey.</>}
          />
          <StatTile
            label="Anti-personnel mines destroyed"
            value={fmtInt(ap25)}
            period="2025 — clearance and dangerous-area tasks"
            confidence="HIGH"
            cite={<Cite id="iraq-art7-2026" locator="Tables 11 and 14" />}
            note={<>And {fmtInt(uxo25)} items of unexploded ordnance.</>}
          />
        </div>
      </Section>

      {/* Why */}
      <Section eyebrow="Background" title="Why are there mines in Kurdistan?">
        <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
          <div className="prose-atlas text-ink">
            <p>
              Most mines in the Kurdistan Region were laid during the <strong>Iran–Iraq War of 1980–1988</strong>, when both armies built
              defensive minefields along roughly 1,200 km of border. <Cite id="iraq-ext-request-2017" locator="p. 16" /> The most heavily
              mined districts today — Penjwin, Sharbazher, Soran, Choman and Halabja — all lie on that border.{" "}
              <Cite id="iraq-art7-2026" locator="Table 4" />
            </p>
            <p>
              Before the 1991 Gulf War the Iraqi army laid new minefields facing Türkiye, and after the March 1991 uprising a mined frontline —
              the <strong>&lsquo;Green Line&rsquo;</strong> — divided Kurdish-administered areas from government territory until 2003. Returning
              families walked into unmarked fields: one hospital in Sulaymaniyah treated 1,652 landmine patients in six months of 1991.{" "}
              <Cite id="hrw-1992-hidden-death" locator="Section 7.A" />
            </p>
            <p>
              The <strong>2014–2017 war against ISIS</strong> added improvised mines along new front lines.{" "}
              <Cite id="iraq-art7-2026" locator="Table 6" /> Humanitarian clearance, begun by
              NGOs in 1992 and led since 2007 by IKMAA, has reduced the recorded area from 776 km² in 2006 to about 205 km² today — but at
              current rates clearance will take decades. <Cite id="ikmaa-presentation-2017" />
            </p>
            <Link href="/history" className="link mt-4 inline-block font-medium">
              Read the full history →
            </Link>
          </div>
          <DiscrepancyNote id="mines-laid-estimate" compact />
        </div>
      </Section>

      {/* History preview */}
      <Section eyebrow="Timeline" title="Explore the history" intro={<p>Nine periods, from the first border minefields to today. Choose one to see the map for that time — generalised where no reliable geography exists.</p>}>
        <ol className="grid gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-3">
          {periods.map((p) => (
            <li key={p.id} className="bg-surface p-4">
              <p className="text-xs font-semibold tabular text-ink-3">{p.range}</p>
              <p className="mt-1 font-serif text-lg font-semibold leading-snug text-ink">{p.label}</p>
              <p className="mt-2 line-clamp-4 text-sm text-ink-2">{p.summary}</p>
              <div className="mt-3 flex gap-3 text-xs">
                <Link className="link" href={`/history#${p.id}`}>
                  Read
                </Link>
                {p.map.kind !== "none" && (
                  <Link className="link" href={p.id === "current" ? "/map" : `/map?view=${p.id}`}>
                    Map
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* Hazards preview */}
      <Section eyebrow="Hazard catalogue" title="Know the hazards" intro={<p>The mines and munitions documented in the Kurdistan Region, with photographs — several taken where the devices were found. Knowing what they can look like helps you stay away; never go closer to check.</p>}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((h) => (
            <li key={h.id}>
              <Link href={`/hazards/${h.id}`} className="block h-full overflow-hidden rounded-lg border border-rule bg-surface transition-colors hover:border-rule-strong">
                {h.images[0] ? (
                  <Image src={h.images[0].src} alt={h.images[0].alt} width={h.images[0].width} height={h.images[0].height} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className={`aspect-[4/3] w-full ${fitClass(h.images[0])}`} />
                ) : null}
                <div className="p-5">
                <p className="eyebrow">{h.type_label}</p>
                <p className="mt-2 font-serif text-xl font-semibold text-ink">{h.name}</p>
                <p className="mt-2 line-clamp-3 text-sm text-ink-2">{h.summary}</p>
                {h.destroyed_by_year["2025"] ? (
                  <p className="mt-3 text-xs text-ink-3">
                    <span className="font-semibold tabular text-ink">{fmtInt(h.destroyed_by_year["2025"])}</span> recorded in IKMAA clearance, 2025
                  </p>
                ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/hazards" className="link mt-6 inline-block font-medium">
          All {hazards.length} entries →
        </Link>
      </Section>

      {/* Clearance */}
      <Section eyebrow="Recovery" title="From contamination to clearance" intro={<p>How much land has been recorded as contaminated at different times. The figures come from different survey methods — community surveys overstate, technical survey refines — so the dots are deliberately not joined.</p>}>
        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <ChartFrame
            title="Recorded contaminated area, Kurdistan Region"
            subtitle="km² · hollow dots: early survey estimates · solid dots: official remaining area"
            legend={[
              { label: "Survey estimate", color: "#2a78d6", shape: "ring" },
              { label: "Official remaining area", color: "#2a78d6", shape: "dot" },
            ]}
            table={
              <table className="table-atlas">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th className="num">km²</th>
                    <th>Method</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshots.map((s) => (
                    <tr key={s.id}>
                      <td>{s.dateLabel}</td>
                      <td className="num">
                        {s.qualifier ?? ""}
                        {s.km2}
                      </td>
                      <td>{s.method}</td>
                      <td>{s.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
            source={
              <>
                Sources: <Cite id="iraq-ext-request-2017" locator="Tables 3–4" /> <Cite id="ikmaa-presentation-2017" /> <Cite id="iraq-art7-2024" /> <Cite id="iraq-art7-2025" /> <Cite id="iraq-art7-2026" />
              </>
            }
          >
            <SnapshotChart data={snapshots} />
          </ChartFrame>
          <div className="space-y-4">
            <div className="rounded-lg border border-rule bg-surface p-5">
              <p className="text-sm text-ink-2">In 2025 IKMAA and its partners cleared</p>
              <p className="mt-1 text-3xl font-semibold text-ink">{fmtKm2(cleared25.value)}</p>
              <p className="mt-2 text-sm text-ink-2">
                At that pace the {fmtKm2(t25.total_area_m2, { digits: 0 })} still recorded would take roughly{" "}
                <strong className="font-semibold text-ink">{Math.round(t25.total_area_m2 / cleared25.value / 10) * 10} years</strong> to clear by
                excavation alone — survey usually releases land faster, so this is an illustration, not a forecast.
              </p>
              <div className="mt-3">
                <Cite id="iraq-art7-2026" locator="Tables 4 and 10" />
              </div>
            </div>
            <DiscrepancyNote id="kri-cleared-cumulative" compact />
            <Link href="/clearance" className="link inline-block font-medium">
              Clearance statistics →
            </Link>
          </div>
        </div>
      </Section>

      {/* Safety */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="safety-cta">
        <div className="grid gap-8 rounded-xl bg-[var(--safety-bg)] p-6 text-white sm:p-10 lg:grid-cols-[2fr_3fr]">
          <div>
            <p className="eyebrow !text-white/70">Public safety</p>
            <h2 id="safety-cta" className="mt-2 font-serif text-3xl font-semibold">
              See something suspicious?
            </h2>
            <p className="mt-4 text-white/80">Report it to the Iraqi Kurdistan Mine Action Agency. The call is free.</p>
            <a href="tel:182" className="mt-5 inline-flex items-baseline gap-3 rounded-lg bg-[var(--safety-accent)] px-5 py-3 text-[var(--safety-bg)]">
              <span className="text-sm font-semibold">IKMAA hotline</span>
              <span className="text-3xl font-bold tracking-tight">182</span>
            </a>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2">
            {safety.key_messages.map((m, i) => (
              <li key={m.id} className="flex gap-3">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/40 text-sm font-semibold">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{m.title}</span>
                  <span className="mt-0.5 block text-sm text-white/75">{m.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
