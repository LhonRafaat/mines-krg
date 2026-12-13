"use client";

import { COLORS, classesFor, type Detail, type Metric } from "@/lib/classes";
import { fmtKm2 } from "@/lib/format";
import type { MapBundle } from "@/lib/data";
import type { MapView } from "./MapCanvas";
import { GOVERNORATE_CLASSES } from "./style";

const Swatch = ({ color, hatch, border = true }: { color?: string; hatch?: string; border?: boolean }) => (
  <span
    aria-hidden
    className={`inline-block h-3.5 w-5 shrink-0 rounded-[3px] ${border ? "ring-1 ring-black/25" : ""}`}
    style={{
      background: hatch ? `repeating-linear-gradient(45deg, ${hatch} 0 1.5px, transparent 1.5px 5px)${color ? `, ${color}` : ""}` : color,
    }}
  />
);

export function Legend({
  view,
  metric,
  layers,
  year,
  detail = "district",
  bundle,
}: {
  view: MapView;
  metric: Metric;
  layers: Record<string, boolean>;
  year: number | null;
  detail?: Detail;
  bundle?: MapBundle;
}) {
  if (view.kind === "zones") {
    return (
      <div className="space-y-2 text-xs text-ink-2">
        <p className="font-semibold text-ink">Historical context</p>
        <p className="flex items-center gap-2">
          <Swatch hatch={COLORS.history} color="rgba(37,106,191,0.10)" />
          Generalised zone named in historical sources
        </p>
        <p className="leading-relaxed text-ink-3">Whole districts or subdistricts are shaded. These are not minefield or contamination boundaries — no historical GIS data exists.</p>
      </div>
    );
  }
  if (view.kind === "governorates") {
    return (
      <div className="space-y-2 text-xs text-ink-2">
        <p className="font-semibold text-ink">Survey estimate by governorate</p>
        <ul className="space-y-1.5">
          {GOVERNORATE_CLASSES.map((c) => (
            <li key={c.label} className="flex items-center gap-2">
              <Swatch color={c.color} />
              {c.label}
            </li>
          ))}
        </ul>
        <p className="leading-relaxed text-ink-3">Historical figures from different survey methods; not comparable with today&apos;s district data.</p>
      </div>
    );
  }
  const classes = classesFor(metric, detail);
  const unit = detail === "subdistrict" ? "subdistrict" : "district";
  const unplaced =
    bundle && detail === "subdistrict" && year
      ? Object.values(bundle.subdistricts.unplaced).reduce((s, u) => s + (u[String(year)]?.total_area_m2 ?? 0), 0)
      : 0;
  return (
    <div className="space-y-3 text-xs text-ink-2">
      <div>
        <p className="font-semibold text-ink">{metric === "area" ? "Recorded AP-mine hazard area" : `Share of ${unit} land recorded as hazardous`}</p>
        <p className="mt-0.5 text-ink-3">
          per {unit}, end of {year}
        </p>
        <ul className="mt-2 space-y-1.5">
          {classes.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <Swatch color={c.color} />
              {c.label}
            </li>
          ))}
          <li className="flex items-center gap-2">
            <Swatch color="#fcfcfb" />
            None recorded — <em className="not-italic text-ink-3">not a safety guarantee</em>
          </li>
        </ul>
      </div>
      {layers["sha-presence"] !== false && (
        <p className="flex items-center gap-2">
          <Swatch hatch="#3d3a35" />
          Includes suspected (unconfirmed) areas
        </p>
      )}
      {layers["improvised-mines"] && year === 2025 && (
        <p className="flex items-center gap-2">
          <Swatch hatch={COLORS.improvised} />
          Improvised-mine (IED) areas recorded
        </p>
      )}
      {layers["casualties"] && (
        <div className="flex items-center gap-2">
          <span aria-hidden className="flex items-end gap-1">
            {[1, 4, 9].map((n) => (
              <span key={n} className="inline-block rounded-full bg-[#2d2c29]/80 ring-2 ring-[#fcfcfb]" style={{ width: 11 * Math.sqrt(n), height: 11 * Math.sqrt(n) }} />
            ))}
          </span>
          People killed or injured (1 · 4 · 9), drawn inside the district — not incident locations
        </div>
      )}
      {layers["handovers"] && year === 2025 && (
        <p className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-3.5 w-3.5 rounded-full border-[3px] border-[#1f7a3a] bg-[#fcfcfb]" />
          Cleared land handed over (announced by IKMAA, 2025)
        </p>
      )}
      {layers["terrain"] !== false && (
        <p className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-black/25" style={{ background: "linear-gradient(135deg,#d9d2c3 0%,#fcfcfb 45%,#8f8676 100%)" }} />
          <span>
            Shaded relief; <em className="text-[#5b4a33]">peak names</em> when zoomed in
          </span>
        </p>
      )}
      <p className="leading-relaxed text-ink-3">
        Colour shows recorded area, not the number of mines.
        {unplaced ? ` ${fmtKm2(unplaced)} could not be placed in a subdistrict and appears only in the district view.` : ""}
      </p>
    </div>
  );
}
