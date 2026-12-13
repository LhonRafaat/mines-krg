import type { Metadata } from "next";
import Link from "next/link";
import { Cite } from "@/components/ui/Cite";
import { ConfidenceBadge } from "@/components/ui/ConfidenceBadge";
import { PageHeader, Section } from "@/components/ui/PageHeader";
import { AREA_CLASSES, CONFIDENCE_TEXT, SHARE_CLASSES, SUB_AREA_CLASSES } from "@/lib/classes";
import { getHazardCatalogue, getMapLayers, getRelease, getSubdistricts } from "@/lib/data";
import { fmtInt, fmtKm2 } from "@/lib/format";
import { shortLabel } from "@/lib/labels";
import type { Confidence } from "@/lib/types";

export const metadata: Metadata = {
  title: "Methodology",
  description: "How the archive assigns confidence, traces provenance, generalises geography for safety, handles boundaries and conflicting sources, and what it deliberately does not publish.",
};

const PLACEMENT_METHODS: { id: string; label: string; text: string }[] = [
  { id: "village", label: "Village found", text: "The area's village name was found in the OCHA gazetteer, in the same district. The area is counted in the subdistrict that contains that village." },
  { id: "override", label: "Assigned by hand", text: "Eight IKMAA subdistricts, each with a written reason in the crosswalk file — for example Ain Sifne, the centre of Shekhan district." },
  { id: "only-subdistrict", label: "Only one possible", text: "The map unit has only one official subdistrict." },
  { id: "majority", label: "Most villages found", text: "The village itself was not found, but of the other villages IKMAA lists in the same subdistrict, at least two were found and at least 60% of those lie in one official subdistrict." },
  { id: "name", label: "Name match", text: "IKMAA's subdistrict name matches an official subdistrict, or a place in the gazetteer, in the same district." },
  { id: "majority-weak", label: "Few villages found", text: "Fewer village matches than the rule above requires; the most common subdistrict is used." },
  { id: "unplaced", label: "Not placed", text: "No reliable match. Counted in the district view only." },
];

const PIPELINE = [
  { step: "Source registry", text: "Every source is registered with publisher, date, coverage, precision, public-display status, limitations and citation." },
  { step: "Retrieval", text: "Downloadable documents are fetched by script and hashed (SHA-256), so extractions can be re-run against the identical file." },
  { step: "Extraction", text: "Tables are extracted by script. Each extracted table must match the total row printed in the report itself, or the run stops." },
  { step: "Curation", text: "Reviewed tables, statistics, events and discrepancies are kept as plain CSV/JSON under version control — every change is a reviewable diff." },
  { step: "Validation and release", text: "A build step rejects any record without a known source, any unknown discrepancy, any district missing from the boundary crosswalk, and any total that does not reconcile. The output is an immutable, versioned data release." },
  { step: "Publication", text: "The website and API read only the release. The same release loads into PostGIS for spatial work and future vector tiles." },
];

export default function AboutPage() {
  const release = getRelease();
  const { layers } = getMapLayers();
  const withheld = layers.filter((l) => l.status !== "available");
  const images = getHazardCatalogue().hazards.flatMap((h) => h.images.map((img) => ({ ...img, hazard: h.name, hazardId: h.id })));
  const subs = getSubdistricts();
  const latest = String(subs.years[subs.years.length - 1]);
  const placement = subs.placement_summary[latest] ?? {};
  const placedTotal = Object.values(placement).reduce((t, m) => t + m.area_m2, 0);
  const placedRecords = Object.values(placement).reduce((t, m) => t + m.records, 0);
  const unplacedShare = placedTotal ? ((placement.unplaced?.area_m2 ?? 0) / placedTotal) * 100 : 0;
  const unplacedList = Object.entries(subs.unplaced)
    .filter(([, y]) => y[latest])
    .map(([unit, y]) => ({ unit, area: y[latest].total_area_m2, names: y[latest].ikmaa_subdistricts.map((n) => n.replace(/ \(.*\)$/, "")) }))
    .sort((a, b) => b.area - a.area);
  const inconsistent = Object.values(subs.reconciliation).filter((r) => !r.reconciles_with_table4);
  const withData = Object.values(subs.by_pcode).filter((p) => p.by_year[latest]?.total_area_m2).length;

  return (
    <>
      <PageHeader eyebrow="Methodology" title="How this archive works">
        <p>
          The Landmine Atlas is an independent research archive. It is not an official site of the Iraqi Kurdistan Mine Action Agency
          (IKMAA), the Kurdistan Regional Government or the Government of Iraq, and it does not replace their information. Its rules are
          simple: every figure has a source, conflicting sources are shown side by side, and nothing is published that could make anyone
          less safe.
        </p>
      </PageHeader>

      <Section id="confidence" eyebrow="1" title="Data confidence">
        <div className="grid gap-4 md:grid-cols-2">
          {(Object.keys(CONFIDENCE_TEXT) as Confidence[]).map((k) => (
            <div key={k} className="rounded-lg border border-rule bg-surface p-5">
              <ConfidenceBadge level={k} />
              <p className="mt-3 text-sm text-ink">{CONFIDENCE_TEXT[k].description}</p>
            </div>
          ))}
        </div>
        <div className="prose-atlas mt-6 max-w-3xl text-ink-2">
          <p>
            Confidence describes how reliable a record is <em>for the period it describes</em>. Every record also shows its reporting date, so a
            reliable 2006 figure is never mistaken for a current one. Official figures reported second-hand (for example by Mine Action
            Review) take the confidence of the reporting source. Media reports of officials&apos; statements are rated low and are used only
            where no official figure exists or to document a disagreement.
          </p>
        </div>
      </Section>

      <Section id="provenance" eyebrow="2" title="Provenance — from document to map">
        <ol className="grid gap-px overflow-hidden rounded-lg border border-rule bg-rule md:grid-cols-3">
          {PIPELINE.map((p, i) => (
            <li key={p.step} className="bg-surface p-5">
              <p className="text-xs font-semibold tabular text-ink-3">Step {i + 1}</p>
              <p className="mt-1 font-semibold text-ink">{p.step}</p>
              <p className="mt-2 text-sm text-ink-2">{p.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-ink-2">
          Current release: <span className="font-mono">{release.release_id}</span> — {release.counts.observations} statistics,{" "}
          {release.counts.sources} sources, {release.counts.discrepancies} recorded discrepancies.
        </p>
      </Section>

      <Section id="withheld" eyebrow="3" title="What we show — and what we deliberately do not">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="prose-atlas text-ink">
            <p>
              <strong>Areas, not sites.</strong> Contamination is shown as the total area IKMAA records in each subdistrict, or each district.
              Iraq&apos;s treaty reports list every hazardous area by village or locality name, and the 2023 list also gives the name of each
              area — usually a hill, peak or valley. Because these lists are already public in the official report, the subdistrict panel shows
              the names and sizes as text. It never shows an area&apos;s position, outline or point, or IKMAA&apos;s hazard ID numbers. You can
              zoom the basemap in for orientation, but hazard data is never drawn below subdistrict level.{" "}
              <a href="#subdistricts" className="link">
                How subdistrict figures are made
              </a>
            </p>
            <p>
              <strong>No mine points.</strong> Individual mine positions are never shown. Historical reports that include minefield coordinates
              (such as the 1992 HRW survey) are cited but not plotted: their current status is unknown and the sites may still be dangerous.
            </p>
            <p>
              <strong>No personal data.</strong> Casualties are counted by district and year. No names, ages, exact dates or incident locations
              are published.
            </p>
            <p>
              <strong>Generalised history.</strong> Where no historical GIS exists, the map shades whole districts or subdistricts named by the
              sources, labelled as generalised. It never draws invented minefield or front-line boundaries.
            </p>
            <p>
              <strong>Absence is not safety.</strong> A district with no recorded hazard area is shown as &ldquo;none recorded&rdquo;, never as
              safe.
            </p>
          </div>
          <div>
            <p className="font-semibold text-ink">Layers designed for but not published</p>
            <ul className="mt-3 space-y-3">
              {withheld.map((l) => (
                <li key={l.id} className="rounded-lg border border-rule bg-surface p-4 text-sm">
                  <p className="font-semibold text-ink">{l.title}</p>
                  <p className="mt-1 text-ink-2">{l.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section id="subdistricts" eyebrow="4" title="Subdistrict and village figures">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="prose-atlas text-ink">
            <p>
              <strong>The lists.</strong> Annexes 4 and 5 of each Article 7 report list every suspected (SHA) and confirmed (CHA) hazardous
              area in IKMAA&apos;s database: directorate, district, IKMAA subdistrict, village or locality, and area in square metres. The
              report covering {latest} lists {fmtInt(placedRecords)} areas totalling {fmtKm2(placedTotal)}. <Cite id="iraq-art7-2026" />{" "}
              <Cite id="iraq-art7-2025" /> <Cite id="iraq-art7-2024" /> Rows are extracted by script from the word positions on each PDF
              page. The run fails if any row number is missing, and each district is compared with the report&apos;s district table.
            </p>
            <p>
              <strong>Different subdistricts.</strong> IKMAA uses Kurdistan Region subdistricts. The map uses the official federal subdistricts
              in COD-AB, which often have different names and sometimes different boundaries. There is no published table linking the two, so
              each area is placed by the first method in the table that applies. Village names are matched against the OCHA populated-places
              gazetteer <Cite id="ocha-populated-places" /> within the same district, allowing for different spellings of the same Kurdish
              name.
            </p>
            <p>
              <strong>What a match means.</strong> Matching a village name tells us the area is listed under that village. It does not tell
              us where the area is. Minefields often lie on the hills and valleys around a village and can cross a subdistrict line. Gazetteer
              positions are used only to choose a subdistrict and are never displayed. {fmtKm2(placement.unplaced?.area_m2 ?? 0)} (
              {unplacedShare.toLocaleString("en-GB", { maximumFractionDigits: 1 })}% of the {latest} total) could not be placed reliably. It
              appears in the district view and in each district&apos;s panel, but in no subdistrict.
            </p>
            <p>
              <strong>Named areas.</strong> The 2023 list names each hazardous area, often after a landform: <em>Gre Gorga</em> (gre: hill),{" "}
              <em>Qope Dizay</em> (qope: peak), <em>Chiyay Bole</em> (chiya: mountain), <em>Dara Jula</em> (dara: valley) or{" "}
              <em>Se Kanian</em> (kani: spring). Later lists
              give only the village. An area is marked &ldquo;still listed&rdquo; when the latest list has the same district, the same
              locality and exactly the same area. &ldquo;Not found&rdquo; can mean the area was cleared, but also re-surveyed, re-measured or
              renamed. It is not evidence of clearance.
            </p>
            {inconsistent.length ? (
              <p>
                <strong>Inconsistent years.</strong> In the reports covering {inconsistent.map((r) => r.year).join(" and ")}, the lists do not
                add up to the district tables of the same report. Subdistrict figures for those years are marked with an asterisk.{" "}
                <Link href="/sources#discrepancy-ikmaa-annex-vs-table4" className="link">
                  See the discrepancy register
                </Link>
                . In the {latest} report they match in every district.
              </p>
            ) : null}
            <p>
              Of {Object.keys(subs.by_pcode).length} official subdistricts in the districts IKMAA reports on, {withData} have hazardous area
              listed at the end of {latest}. &ldquo;None listed&rdquo; is never a safety guarantee.
            </p>
          </div>
          <div className="space-y-6">
            <div className="overflow-x-auto rounded-lg border border-rule bg-surface p-5">
              <p className="font-semibold text-ink">How the {latest} areas were placed</p>
              <table className="table-atlas mt-3">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th className="num">Areas</th>
                    <th className="num">km²</th>
                  </tr>
                </thead>
                <tbody>
                  {PLACEMENT_METHODS.filter((m) => placement[m.id]).map((m) => (
                    <tr key={m.id}>
                      <td>
                        <span className="font-medium text-ink">{m.label}</span>
                        <span className="block text-xs text-ink-3">{m.text}</span>
                      </td>
                      <td className="num align-top">{fmtInt(placement[m.id].records)}</td>
                      <td className="num align-top">{fmtKm2(placement[m.id].area_m2, { digits: 2 }).replace(" km²", "")}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="font-semibold">Total</td>
                    <td className="num font-semibold">{fmtInt(placedRecords)}</td>
                    <td className="num font-semibold">{fmtKm2(placedTotal, { digits: 2 }).replace(" km²", "")}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {unplacedList.length ? (
              <div className="rounded-lg border border-rule bg-surface p-5 text-sm">
                <p className="font-semibold text-ink">Not placed in a subdistrict ({latest})</p>
                <ul className="mt-2 space-y-1.5 text-ink-2">
                  {unplacedList.map((u) => (
                    <li key={u.unit}>
                      <span className="font-medium text-ink">{shortLabel(u.unit)}</span> — {fmtKm2(u.area)}: IKMAA {u.names.length > 1 ? "subdistricts" : "subdistrict"}{" "}
                      {u.names.join(", ")}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </Section>

      <Section id="classes" eyebrow="5" title="Map colours">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { title: "Recorded area per subdistrict", classes: SUB_AREA_CLASSES },
            { title: "Recorded area per district", classes: AREA_CLASSES },
            { title: "Share of land (both views)", classes: SHARE_CLASSES },
          ].map((g) => (
            <div key={g.title} className="rounded-lg border border-rule bg-surface p-5">
              <p className="font-semibold text-ink">{g.title}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {g.classes.map((c) => (
                  <li key={c.id} className="flex items-center gap-3">
                    <span aria-hidden className="inline-block h-4 w-6 rounded-[3px] ring-1 ring-black/25" style={{ background: c.color }} />
                    {c.label}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="prose-atlas mt-4 max-w-3xl text-ink-2">
          Colours describe recorded <em>area</em>, not the number of mines — a small, dense minefield and a large, sparse one can have the
          same area. Subdistricts are smaller than districts, so they use their own steps. Hatching marks places where part of the area is only suspected. Improvised-mine areas use a separate violet hatch;
          historical generalised zones use blue.
        </p>
      </Section>

      <Section id="boundaries" eyebrow="6" title="Boundaries">
        <div className="prose-atlas max-w-3xl text-ink">
          <p>
            Administrative boundaries come from the OCHA / Iraq Central Statistics Office COD-AB dataset (CC BY-IGO).{" "}
            <Cite id="ocha-cod-ab-irq" /> It is a federal frame: it shows 18 governorates, so Halabja — recognised as Iraq&apos;s 19th
            governorate in 2025 — appears as a district of Al-Sulaymaniyah. <Cite id="pukmedia-halabja-2025" /> KRG administrative units such
            as Soran, Choman and Garmiyan are not represented.
          </p>
          <p>
            IKMAA reports some districts that COD-AB does not have. Where they cannot be separated without official KRG boundaries, they are
            combined into a composite map unit (Soran, Choman and Mergasur; Halabja, Sharazur and Said Sadiq) and itemised in the district
            panel. IKMAA also reports areas that COD-AB places in Ninewa, Kirkuk and Diyala governorates; these are marked as outside the three
            KRI governorates.
          </p>
          <p>
            Subdistricts are COD-AB&apos;s federal subdistricts (admin level 3). Where COD-AB calls a district&apos;s central subdistrict
            &ldquo;Markaz&rdquo;, the map labels it &ldquo;(centre)&rdquo;, for example &ldquo;Halabja (centre)&rdquo;.
          </p>
          <p>Boundaries are shown for reference only and imply no position on disputed territories.</p>
        </div>
      </Section>

      <Section id="images" eyebrow="7" title="Images of mines and munitions">
        <div className="prose-atlas max-w-3xl text-ink">
          <p>
            Seeing what mines and munitions look like — especially as they are found, half-buried and weathered — is part of staying away from
            them, so the catalogue includes photographs. The rules:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              Licence, author and source are read from the Wikimedia Commons API by script, not typed by hand. Only public domain, CC0, CC BY
              and CC BY-SA images are accepted, and only with a stated author or source; images whose authorship Commons marks as
              &ldquo;assumed&rdquo; are rejected.
            </li>
            <li>Each photograph was checked visually against its label. Where the exact model could not be confirmed, the image was left out.</li>
            <li>No photographs of people holding, handling or disarming devices, and no cutaway diagrams of their insides.</li>
            <li>Every photo states where and when it was taken. Most are not from the Kurdistan Region; those that are from Iraq are labelled.</li>
            <li>Every photo appears with the same message: never go closer to check — call 182.</li>
          </ul>
          <p className="mt-3">
            Photographs of the warning signs and markers used in the Kurdistan Region, and IKMAA&apos;s own risk-education images, are part of
            the data request below.
          </p>
        </div>
        <div className="mt-6 overflow-x-auto rounded-lg border border-rule bg-surface p-5">
          <p className="font-semibold text-ink">Image credits ({images.length})</p>
          <table className="table-atlas mt-3">
            <thead>
              <tr>
                <th>Catalogue entry</th>
                <th>Photograph</th>
                <th>Credit</th>
                <th>Licence</th>
              </tr>
            </thead>
            <tbody>
              {images.map((img) => (
                <tr key={img.id}>
                  <td>
                    <Link href={`/hazards/${img.hazardId}`} className="link">
                      {img.hazard}
                    </Link>
                  </td>
                  <td className="text-ink-2">{img.location_note}</td>
                  <td>
                    <a href={img.source_page} className="link" rel="noopener noreferrer" target="_blank">
                      {img.credit}
                    </a>
                  </td>
                  <td>
                    {img.license_url ? (
                      <a href={img.license_url} className="link" rel="license noopener noreferrer" target="_blank">
                        {img.license}
                      </a>
                    ) : (
                      img.license
                    )}
                    {img.modifications !== "None" ? <span className="block text-xs text-ink-3">{img.modifications}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="ikmaa-request" eyebrow="8" title="Data to request from IKMAA">
        <div className="prose-atlas max-w-3xl text-ink">
          <p>
            IKMAA&apos;s database holds far more than it publishes; its stated services include providing maps and information on dangerous
            areas to institutions and NGOs. <Cite id="ikmaa-website" /> A draft request — not yet sent — covers: confirmed and suspected hazardous-area polygons
            (with the precision IKMAA considers safe to publish), released-land polygons and dates, district-level clearance and device data
            for every year, historical contamination snapshots, casualty statistics by district since 1991, and IKMAA&apos;s preferred public
            reporting channels. The full draft, and the data we would not publish even if provided, is set out in the project&apos;s research
            documentation.
          </p>
        </div>
      </Section>

      <Section id="api" eyebrow="9" title="Open data API">
        <div className="prose-atlas max-w-3xl text-ink">
          <p>The data behind every page is available as JSON and GeoJSON, tagged with the release id.</p>
        </div>
        <ul className="mt-4 grid gap-2 font-mono text-sm sm:grid-cols-2">
          {["/api/v1", "/api/v1/sources", "/api/v1/observations?metric=hazard_area_remaining", "/api/v1/contamination", "/api/v1/casualties", "/api/v1/clearance", "/api/v1/hazards", "/api/v1/timeline", "/api/v1/discrepancies", "/api/v1/geo/map-units", "/api/v1/subdistricts/IQG06Q05N02", "/api/v1/search?q=khurmal"].map((u) => (
            <li key={u}>
              <Link href={u} className="link break-all">
                {u}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-3xl text-sm text-ink-2">
          When reusing the data, cite the original source given with each record. Boundary data: OCHA / Iraq CSO COD-AB, CC BY-IGO. The licence
          for the compiled dataset has not yet been set.
        </p>
      </Section>
    </>
  );
}
