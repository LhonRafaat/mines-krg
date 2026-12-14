import Link from "next/link";
import { getRelease } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function SiteFooter({ t }: { t: Pick<Dictionary, "footer" | "nav"> }) {
  const release = getRelease();
  const f = t.footer;
  return (
    <footer className="mt-24 border-t border-rule bg-surface-2/60">
      {/* bottom padding leaves room for the floating map button */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-24 pt-12 text-sm text-ink-2 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-3">
          <p className="font-serif text-lg text-ink">{f.name}</p>
          <p className="max-w-prose">{f.about}</p>
          <p className="max-w-prose">{f.warning}</p>
        </div>
        <div>
          <p className="eyebrow mb-3">{f.explore}</p>
          <ul className="space-y-1.5">
            <li><Link className="hover:text-ink" href="/map">{f.interactiveMap}</Link></li>
            <li><Link className="hover:text-ink" href="/hazards">{f.hazardCatalogue}</Link></li>
            <li><Link className="hover:text-ink" href="/history">{t.nav.history}</Link></li>
            <li><Link className="hover:text-ink" href="/clearance">{t.nav.clearance}</Link></li>
            <li><Link className="hover:text-ink" href="/casualties">{t.nav.casualties}</Link></li>
            <li><Link className="hover:text-ink" href="/safety">{t.nav.safety}</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-3">{f.data}</p>
          <ul className="space-y-1.5">
            <li><Link className="hover:text-ink" href="/sources">{f.sources}</Link></li>
            <li><Link className="hover:text-ink" href="/about">{f.methodology}</Link></li>
            <li><Link className="hover:text-ink" href="/about#api">{f.api}</Link></li>
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-ink-3">
            {f.release} <span className="tabular font-mono">{release.release_id}</span>
            <br />
            {f.built} <bdi>{fmtDate(release.built_at.slice(0, 10))}</bdi>
            <br />
            <span lang="en">Boundaries: OCHA / Iraq CSO COD-AB (CC BY-IGO). Basemap © OpenStreetMap contributors, OpenFreeMap.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
