"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Detail, Metric } from "@/lib/classes";
import { fmtKm2, fmtInt } from "@/lib/format";
import { GOVERNORATE_FILTERS, SHORT_LABEL, shortLabel } from "@/lib/labels";
import type { MapBundle } from "@/lib/data";
import { DistrictTable } from "./DistrictTable";
import { InfoPanel } from "./InfoPanel";
import { DEFAULT_LAYERS, LayerPanel } from "./LayerPanel";
import { Legend } from "./Legend";
import { MapCanvas, type Selection } from "./MapCanvas";
import { SearchBox, type SearchPick } from "./SearchBox";
import type { StatusFilter } from "./style";
import { SubdistrictPanel } from "./SubdistrictPanel";
import { SubdistrictTable } from "./SubdistrictTable";
import { viewFor, YEARS } from "./views";

export interface ExplorerProps {
  bundle: MapBundle;
  variant: "full" | "embed";
}

const LAYER_PARAMS: Record<string, string> = { casualties: "casualties", "improvised-mines": "ied", handovers: "handovers" };

export default function MapExplorer({ bundle, variant }: ExplorerProps) {
  const full = variant === "full";
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [viewKey, setViewKey] = useState<string>(() => (full && params.get("view")) || "2025");
  const [selected, setSelected] = useState<Selection>(() => {
    if (!full) return null;
    if (params.get("sub") && bundle.subdistricts.by_pcode[params.get("sub")!]) return { kind: "sub", id: params.get("sub")! };
    if (params.get("unit")) return { kind: "unit", id: params.get("unit")! };
    return null;
  });
  const [detail, setDetail] = useState<Detail>(() => (full && params.get("detail") === "district" ? "district" : "subdistrict"));
  const [metric, setMetric] = useState<Metric>(() => (full && params.get("metric") === "share" ? "share" : "area"));
  const [status, setStatus] = useState<StatusFilter>(() => (full && (params.get("status") as StatusFilter)) || "all");
  const [governorate, setGovernorate] = useState<string>(() => (full && params.get("gov")) || "all");
  const [layers, setLayers] = useState<Record<string, boolean>>(() => {
    const l = { ...DEFAULT_LAYERS };
    if (full) for (const [id, p] of Object.entries(LAYER_PARAMS)) if (params.get(p) === "1") l[id] = true;
    return l;
  });
  const [hover, setHover] = useState<{ kind: "unit" | "sub"; id: string; x: number; y: number } | null>(null);
  const boundsOf = useCallback(
    (sel: Selection) => (sel ? (sel.kind === "sub" ? bundle.subBounds[sel.id] : bundle.unitBounds[sel.id]) : undefined),
    [bundle.subBounds, bundle.unitBounds],
  );
  // a selection made through the URL is brought into view on load
  const [fitTo, setFitTo] = useState<{ bounds: [[number, number], [number, number]]; key: number } | null>(() => {
    const b = boundsOf(selected);
    return b ? { bounds: b, key: 0 } : null;
  });

  const { view, period, year } = useMemo(() => viewFor(viewKey, bundle.periods), [viewKey, bundle.periods]);

  // Timeline strip: years and historical periods scroll together as one full-width row. Fades and
  // arrow buttons show on whichever side has more chips, and the selected chip is kept in view
  // (it may come from the URL, e.g. "View on the map" on the history page).
  const stripRef = useRef<HTMLDivElement>(null);
  const [stripMore, setStripMore] = useState({ back: false, forward: false });
  const updateStripMore = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    const back = el.scrollLeft > 4;
    const forward = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setStripMore((m) => (m.back === back && m.forward === forward ? m : { back, forward }));
  }, []);
  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateStripMore);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [updateStripMore]);
  const stripScrolled = useRef(false);
  useEffect(() => {
    const el = stripRef.current;
    const active = el?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]');
    if (!el || !active) return;
    const edge = 72; // keep the chip clear of the 64px fade and its arrow
    const left = active.offsetLeft - edge;
    const right = active.offsetLeft + active.offsetWidth + edge;
    const smooth = stripScrolled.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    stripScrolled.current = true;
    if (left < el.scrollLeft) el.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
    else if (right > el.scrollLeft + el.clientWidth) el.scrollTo({ left: right - el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  }, [viewKey]);
  const scrollStrip = (dir: 1 | -1) => {
    const el = stripRef.current;
    if (el) el.scrollBy({ left: dir * Math.max(160, el.clientWidth * 0.7), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  // keep the URL shareable (full map only)
  useEffect(() => {
    if (!full) return;
    const p = new URLSearchParams();
    if (viewKey !== "2025") p.set("view", viewKey);
    if (selected?.kind === "unit") p.set("unit", selected.id);
    if (selected?.kind === "sub") p.set("sub", selected.id);
    if (detail !== "subdistrict") p.set("detail", detail);
    if (metric !== "area") p.set("metric", metric);
    if (status !== "all") p.set("status", status);
    if (governorate !== "all") p.set("gov", governorate);
    for (const [id, key] of Object.entries(LAYER_PARAMS)) if (layers[id]) p.set(key, "1");
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [full, viewKey, selected, detail, metric, status, governorate, layers, pathname, router]);

  const select = useCallback(
    (sel: Selection, fly = false) => {
      setSelected(sel);
      const b = boundsOf(sel);
      if (sel && fly && b) setFitTo({ bounds: b, key: Date.now() });
    },
    [boundsOf],
  );
  const pick = (p: SearchPick) => {
    if (view.kind !== "year") setViewKey("2025");
    if (p.pcode) {
      setDetail("subdistrict");
      select({ kind: "sub", id: p.pcode }, true);
    } else select({ kind: "unit", id: p.map_unit_id }, true);
  };

  const chronological = bundle.periods.filter((p) => p.id !== "current");
  const yearNum = view.kind === "year" ? view.year : null;
  const hoverInfo = hover ? hoverText(bundle, hover, yearNum, status) : null;

  const chip = (active: boolean) =>
    `shrink-0 rounded-md border px-2.5 py-1.5 text-left text-xs leading-tight transition-colors ${active ? "border-ink bg-ink text-white" : "border-rule bg-surface text-ink-2 hover:border-rule-strong"}`;
  const timeline = (
    <div className="flex items-stretch gap-2">
      <div className="flex shrink-0 items-center gap-1" role="radiogroup" aria-label="Recorded data year">
        <span className="mr-1 hidden text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-ink-3 xl:inline">Recorded</span>
        {YEARS.map((y) => (
          <button key={y} type="button" role="radio" aria-checked={viewKey === String(y)} onClick={() => setViewKey(String(y))} className={chip(viewKey === String(y))}>
            <span className="block font-semibold">{y}</span>
            <span className="block opacity-80">official lists</span>
          </button>
        ))}
      </div>
      <span aria-hidden className="w-px shrink-0 bg-rule" />
      <div className="flex shrink-0 items-center gap-1" role="radiogroup" aria-label="Historical period">
        <span className="mr-1 hidden shrink-0 text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-ink-3 xl:inline">History</span>
        {chronological.map((p) => (
          <button key={p.id} type="button" role="radio" aria-checked={viewKey === p.id} onClick={() => setViewKey(p.id)} className={chip(viewKey === p.id)}>
            <span className="block font-semibold">{p.range}</span>
            <span className="block opacity-80">{p.label}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const detailToggle = (
    <div role="radiogroup" aria-label="Level of detail" className="inline-grid grid-cols-2 gap-1 text-xs">
      {(
        [
          ["subdistrict", "Subdistricts"],
          ["district", "Districts"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={detail === id}
          onClick={() => setDetail(id)}
          className={`rounded border px-2.5 py-1 font-medium ${detail === id ? "border-ink bg-ink text-white" : "border-rule bg-surface text-ink-2"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  const caption =
    period && view.kind !== "year"
      ? period.map.caption
      : year
        ? detail === "subdistrict"
          ? `Recorded by IKMAA at 31 December ${year}: every listed hazardous area, totalled by official subdistrict (Iraq Article 7 report, Annexes 4–5). No exact positions are published.`
          : `Recorded by IKMAA at 31 December ${year} (Iraq Article 7 report, Table 4), totalled by district. No exact positions are published.`
        : "";

  const panel =
    selected &&
    (selected.kind === "sub" ? (
      <SubdistrictPanel
        key={selected.id}
        bundle={bundle}
        pcode={selected.id}
        year={yearNum ?? 2025}
        metric={metric}
        onClose={() => select(null)}
        onSelectUnit={(id) => select({ kind: "unit", id }, true)}
      />
    ) : (
      <InfoPanel bundle={bundle} unitId={selected.id} year={year} period={period} metric={metric} onClose={() => select(null)} onSelectSub={(pc) => select({ kind: "sub", id: pc }, true)} />
    ));

  const mapBlock = (
    <div className={`relative ${full ? "h-[68vh] min-h-[480px] lg:h-full" : "h-[72vh] min-h-[460px]"} overflow-hidden ${full ? "" : "rounded-lg border border-rule"}`}>
      <MapCanvas
        view={view}
        metric={metric}
        status={status}
        detail={detail}
        layers={layers}
        governorate={governorate}
        selected={selected}
        onSelect={(sel) => select(sel)}
        onHover={setHover}
        fitTo={fitTo}
        compact={!full}
        panelOpen={!!selected}
        shortLabels={SHORT_LABEL}
      />
      {hover && hoverInfo && (
        <div className="pointer-events-none absolute z-10 max-w-64 rounded-md border border-rule bg-surface/95 px-2.5 py-1.5 text-xs shadow-md" style={{ left: hover.x + 14, top: hover.y + 14 }}>
          <p className="font-semibold text-ink">{hoverInfo.title}</p>
          {hoverInfo.sub ? <p className="text-ink-3">{hoverInfo.sub}</p> : null}
          <p className="text-ink-2">{hoverInfo.value}</p>
        </div>
      )}
      {!full && (
        // right-12 keeps the chips clear of the zoom buttons when they wrap on narrow screens
        <div className="absolute left-3 right-12 top-3 z-10 flex flex-wrap gap-1">
          {[...YEARS].reverse().map((y) => (
            <button
              key={y}
              type="button"
              aria-pressed={viewKey === String(y)}
              onClick={() => setViewKey(String(y))}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold shadow-sm ${viewKey === String(y) ? "border-ink bg-ink text-white" : "border-rule bg-surface/95 text-ink-2"}`}
            >
              {y}
            </button>
          ))}
          <span className="rounded-md bg-surface/95 p-0.5 shadow-sm">{detailToggle}</span>
          <label className="flex items-center gap-1.5 rounded-md border border-rule bg-surface/95 px-2.5 py-1 text-xs shadow-sm">
            <input type="checkbox" className="accent-[#1c1b19]" checked={!!layers.casualties} onChange={() => setLayers((l) => ({ ...l, casualties: !l.casualties }))} />
            Casualties
          </label>
        </div>
      )}
      {!full && (
        <div className="absolute bottom-8 left-3 z-10 hidden w-64 rounded-md border border-rule bg-surface/95 p-3 shadow-sm sm:block">
          <Legend view={view} metric={metric} layers={layers} year={year} detail={detail} bundle={bundle} />
        </div>
      )}
      {panel && (
        <div className="absolute inset-x-0 bottom-0 z-20 max-h-[72%] overflow-hidden rounded-t-xl border-t border-rule bg-surface shadow-2xl md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[400px] md:rounded-none md:border-l md:border-t-0">
          {panel}
        </div>
      )}
    </div>
  );

  if (!full) {
    return (
      <div className="space-y-3">
        {mapBlock}
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="max-w-3xl text-ink-3">{caption} Click an area for details.</p>
          <Link href="/map" className="rounded-md border border-ink px-3 py-1.5 font-medium text-ink hover:bg-ink hover:text-white">
            Open the full map →
          </Link>
        </div>
      </div>
    );
  }

  const latest = bundle.contamination.by_year[2025].totals;
  return (
    <div>
      <div className="grid border-b border-rule lg:h-[calc(100vh-7.5rem)] lg:grid-cols-[330px_1fr]">
        <aside className="order-2 min-w-0 space-y-6 overflow-y-auto border-rule bg-paper p-4 lg:order-1 lg:border-r" aria-label="Map controls">
          <SearchBox bundle={bundle} onPick={pick} />

          <div>
            <p className="eyebrow mb-2">Detail</p>
            {detailToggle}
            <p className="mt-1.5 text-xs text-ink-3">
              Subdistricts show where inside each district the recorded areas are; select one for its villages and named hazardous areas.
            </p>
          </div>

          <div>
            <p className="eyebrow mb-2">Filter</p>
            <label className="block text-xs text-ink-2" htmlFor="gov-filter">
              Area
            </label>
            <select
              id="gov-filter"
              value={governorate}
              onChange={(e) => setGovernorate(e.target.value)}
              className="mt-1 w-full rounded-md border border-rule-strong bg-surface px-2 py-1.5 text-sm"
            >
              {GOVERNORATE_FILTERS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
            <fieldset className="mt-3">
              <legend className="text-xs text-ink-2">Hazard status</legend>
              <div className="mt-1 grid grid-cols-3 gap-1 text-xs">
                {(
                  [
                    ["all", "All recorded"],
                    ["cha", "Confirmed"],
                    ["sha", "Suspected"],
                  ] as const
                ).map(([id, label]) => (
                  <label key={id} className={`cursor-pointer rounded border px-2 py-1 text-center ${status === id ? "border-ink bg-ink text-white" : "border-rule bg-surface"}`}>
                    <input type="radio" name="status" value={id} checked={status === id} onChange={() => setStatus(id)} className="sr-only" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-3">
              <legend className="text-xs text-ink-2">Colour areas by</legend>
              <div className="mt-1 grid grid-cols-2 gap-1 text-xs">
                {(
                  [
                    ["area", "Recorded area"],
                    ["share", "% of the land"],
                  ] as const
                ).map(([id, label]) => (
                  <label key={id} className={`cursor-pointer rounded border px-2 py-1 text-center ${metric === id ? "border-ink bg-ink text-white" : "border-rule bg-surface"}`}>
                    <input type="radio" name="metric" value={id} checked={metric === id} onChange={() => setMetric(id)} className="sr-only" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="rounded-md border border-rule bg-surface p-3">
            <Legend view={view} metric={metric} layers={layers} year={year} detail={detail} bundle={bundle} />
          </div>

          <div>
            <p className="eyebrow mb-2">Layers</p>
            <LayerPanel bundle={bundle} layers={layers} onToggle={(id) => setLayers((l) => ({ ...l, [id]: !l[id] }))} yearView={view.kind === "year"} />
          </div>
        </aside>

        <div className="order-1 flex min-h-0 min-w-0 flex-col lg:order-2">
          <div className="relative border-b border-rule bg-paper">
            <div
              ref={stripRef}
              onScroll={updateStripMore}
              className="relative overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="w-max px-3 py-2">{timeline}</div>
            </div>
            {(["back", "forward"] as const).map((side) =>
              stripMore[side] ? (
                <div
                  key={side}
                  aria-hidden
                  className={`pointer-events-none absolute inset-y-0 flex w-16 items-center from-paper from-40% to-transparent ${side === "back" ? "left-0 justify-start bg-linear-to-r pl-1.5" : "right-0 justify-end bg-linear-to-l pr-1.5"}`}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => scrollStrip(side === "back" ? -1 : 1)}
                    className="pointer-events-auto grid h-8 w-8 place-items-center rounded-full border border-rule-strong bg-surface text-ink-2 shadow-sm hover:border-ink hover:text-ink"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
                      <path d={side === "back" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
                    </svg>
                  </button>
                </div>
              ) : null,
            )}
          </div>
          <div className="relative min-h-0 flex-1">{mapBlock}</div>
          <p className="border-t border-rule bg-paper px-4 py-2 text-xs text-ink-3">
            {caption}
            {period?.id === "post-2017" ? " Showing outlines only." : ""}
          </p>
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-labelledby="sub-table-heading">
        <h2 id="sub-table-heading" className="font-serif text-2xl font-semibold text-ink">
          Subdistricts — table view
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-ink-2">
          Every listed hazardous area, totalled by official subdistrict. Select a name to show it on the map with its villages and named areas.
        </p>
        <div className="mt-6">
          <SubdistrictTable
            bundle={bundle}
            selectedPcode={selected?.kind === "sub" ? selected.id : null}
            onSelect={(pc) => {
              if (view.kind !== "year") setViewKey("2025");
              setDetail("subdistrict");
              select({ kind: "sub", id: pc }, true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6" aria-labelledby="district-table-heading">
        <h2 id="district-table-heading" className="font-serif text-2xl font-semibold text-ink">
          Districts — table view
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-ink-2">
          District totals from the reports&apos; district tables. Total recorded at the end of 2025:{" "}
          <strong className="font-semibold text-ink">{fmtKm2(latest.total_area_m2)}</strong> in {fmtInt(latest.cha_count + latest.sha_count)} hazardous areas.
        </p>
        <div className="mt-6">
          <DistrictTable
            bundle={bundle}
            selectedId={selected?.kind === "unit" ? selected.id : null}
            onSelect={(id) => {
              if (view.kind !== "year") setViewKey("2025");
              setDetail("district");
              select({ kind: "unit", id }, true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      </section>
    </div>
  );
}

function hoverText(bundle: MapBundle, hover: { kind: "unit" | "sub"; id: string }, year: number | null, status: StatusFilter) {
  if (hover.kind === "sub") {
    const s = bundle.subdistricts.by_pcode[hover.id];
    if (!s) return null;
    const title = s.name;
    const sub = `${shortLabel(s.map_unit_id)} district`;
    if (!year) return { title, sub, value: "Select for details" };
    const t = s.by_year[String(year)];
    if (!t) return { title, sub, value: `No hazardous area listed (${year})` };
    const m2 = status === "cha" ? t.cha_area_m2 : status === "sha" ? t.sha_area_m2 : t.total_area_m2;
    const n = status === "cha" ? t.cha_count : status === "sha" ? t.sha_count : t.cha_count + t.sha_count;
    return { title, sub, value: `${fmtKm2(m2)} ${status === "cha" ? "confirmed" : status === "sha" ? "suspected" : "recorded"} (${year}) · ${fmtInt(n)} areas` };
  }
  const title = shortLabel(hover.id);
  if (!year) return { title, sub: null, value: "Select for details" };
  const u = bundle.contamination.by_year[year]?.by_map_unit[hover.id];
  if (!u) return { title, sub: null, value: `No AP-mine area recorded (${year})` };
  const m2 = status === "cha" ? u.cha_area_m2 : status === "sha" ? u.sha_area_m2 : u.total_area_m2;
  const label = status === "cha" ? "confirmed" : status === "sha" ? "suspected" : "recorded";
  return { title, sub: null, value: `${fmtKm2(m2)} ${label} (${year}) · ${fmtInt(status === "sha" ? u.sha_count : status === "cha" ? u.cha_count : u.cha_count + u.sha_count)} areas` };
}
