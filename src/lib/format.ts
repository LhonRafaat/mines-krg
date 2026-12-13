// Formatting helpers shared by server and client components.

const nf = new Intl.NumberFormat("en-GB");

export const fmtInt = (n: number) => nf.format(Math.round(n));

/** Square metres → km² with sensible precision. */
export function fmtKm2(m2: number, opts: { digits?: number } = {}) {
  const km2 = m2 / 1e6;
  const digits = opts.digits ?? (km2 >= 100 ? 1 : km2 >= 1 ? 2 : 3);
  return `${km2.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits })} km²`;
}

/** Area as reported, keeping the reporting unit visible. */
export function fmtArea(m2: number) {
  if (m2 === 0) return "0 m²";
  if (m2 < 100_000) return `${fmtInt(m2)} m²`;
  return fmtKm2(m2);
}

/** Observation value in its own unit, with qualifiers ("about", "less than", ranges). */
export function fmtObservation(o: { value: number; value_max: number | null; qualifier: string | null; unit: string }) {
  const unit = { m2: "m²", km2: "km²", people: "people", devices: "items", mines: "mines", areas: "areas", minefields: "minefields" }[o.unit] ?? o.unit;
  let value: string;
  if (o.unit === "m2") value = fmtArea(o.value);
  else if (o.value_max != null) value = `${compact(o.value)}–${compact(o.value_max)} ${unit}`;
  else value = `${o.unit === "km2" ? o.value.toLocaleString("en-GB") : compact(o.value)} ${unit}`;
  const prefix = { approx: "about ", "less-than": "less than ", "more-than": "more than ", "up-to": "up to ", range: "" }[o.qualifier ?? ""] ?? "";
  return `${prefix}${value}`.trim();
}

export function compact(n: number) {
  if (n >= 1e6) return `${(n / 1e6).toLocaleString("en-GB", { maximumFractionDigits: 1 })} million`;
  return fmtInt(n);
}

export function fmtDate(iso: string | null | undefined, precision?: string) {
  if (!iso) return "undated";
  if (precision === "year" || /^\d{4}$/.test(iso)) return iso.slice(0, 4);
  if (precision === "month" || /^\d{4}-\d{2}$/.test(iso)) {
    return new Date(`${iso.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  }
  return new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export const pct = (part: number, whole: number, digits = 1) =>
  whole ? `${((part / whole) * 100).toLocaleString("en-GB", { maximumFractionDigits: digits })}%` : "—";
