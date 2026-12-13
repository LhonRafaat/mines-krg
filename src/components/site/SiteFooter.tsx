import Link from "next/link";
import { getRelease } from "@/lib/data";
import { fmtDate } from "@/lib/format";

export function SiteFooter() {
  const release = getRelease();
  return (
    <footer className="mt-24 border-t border-rule bg-surface-2/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 text-sm text-ink-2 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-3">
          <p className="font-serif text-lg text-ink">Landmine Atlas — Kurdistan Region of Iraq</p>
          <p className="max-w-prose">
            An independent public research archive. It is <strong className="font-semibold text-ink">not</strong> an official site of the
            Iraqi Kurdistan Mine Action Agency (IKMAA) or any government. Every figure links to its source; where sources disagree, both
            are shown.
          </p>
          <p className="max-w-prose">
            <strong className="font-semibold text-ink">Never use this site to decide that land is safe.</strong> Maps show recorded
            information only, generalised to district level.
          </p>
        </div>
        <div>
          <p className="eyebrow mb-3">Explore</p>
          <ul className="space-y-1.5">
            <li><Link className="hover:text-ink" href="/map">Interactive map</Link></li>
            <li><Link className="hover:text-ink" href="/hazards">Hazard catalogue</Link></li>
            <li><Link className="hover:text-ink" href="/history">History</Link></li>
            <li><Link className="hover:text-ink" href="/clearance">Clearance</Link></li>
            <li><Link className="hover:text-ink" href="/casualties">Casualties</Link></li>
            <li><Link className="hover:text-ink" href="/safety">Safety</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-3">Data</p>
          <ul className="space-y-1.5">
            <li><Link className="hover:text-ink" href="/sources">Sources &amp; discrepancies</Link></li>
            <li><Link className="hover:text-ink" href="/about">Methodology</Link></li>
            <li><Link className="hover:text-ink" href="/about#api">Open data API</Link></li>
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-ink-3">
            Data release <span className="tabular font-mono">{release.release_id}</span>
            <br />
            built {fmtDate(release.built_at.slice(0, 10))}
            <br />
            Boundaries: OCHA / Iraq CSO COD-AB (CC BY-IGO). Basemap © OpenStreetMap contributors, OpenFreeMap.
          </p>
        </div>
      </div>
    </footer>
  );
}
