// Contamination classes and the map's visual vocabulary.
//
// Classes describe RECORDED HAZARDOUS AREA per district (or its share of district land).
// They never imply a number of mines. The ramp is the "semantic heat" exception to
// single-hue sequential scales (requested yellow → dark red), with monotone lightness;
// its lightest step is 1.89:1 against the page, so every district also carries an
// outline, a label and a table view (see docs/research/04-map-design.md).

export type Metric = "area" | "share";

export interface ContaminationClass {
  id: "none" | "lower" | "moderate" | "high" | "very-high";
  label: string;
  color: string;
  ink: string; // text colour readable on the fill
  min: number; // inclusive lower bound (km² or %)
}

export const AREA_CLASSES: ContaminationClass[] = [
  { id: "very-high", label: "20 km² or more", color: "#5e0a14", ink: "#ffffff", min: 20 },
  { id: "high", label: "5 – 20 km²", color: "#b9281f", ink: "#ffffff", min: 5 },
  { id: "moderate", label: "1 – 5 km²", color: "#dc6a26", ink: "#1c1b19", min: 1 },
  { id: "lower", label: "Less than 1 km²", color: "#e5a62f", ink: "#1c1b19", min: Number.MIN_VALUE },
];

export const SHARE_CLASSES: ContaminationClass[] = [
  { id: "very-high", label: "2% of the land or more", color: "#5e0a14", ink: "#ffffff", min: 2 },
  { id: "high", label: "0.5 – 2%", color: "#b9281f", ink: "#ffffff", min: 0.5 },
  { id: "moderate", label: "0.1 – 0.5%", color: "#dc6a26", ink: "#1c1b19", min: 0.1 },
  { id: "lower", label: "Less than 0.1%", color: "#e5a62f", ink: "#1c1b19", min: Number.MIN_VALUE },
];

/** Subdistrict breaks (km²), chosen on the 2025 distribution of 61 contaminated subdistricts. */
export const SUB_AREA_CLASSES: ContaminationClass[] = [
  { id: "very-high", label: "10 km² or more", color: "#5e0a14", ink: "#ffffff", min: 10 },
  { id: "high", label: "3 – 10 km²", color: "#b9281f", ink: "#ffffff", min: 3 },
  { id: "moderate", label: "0.5 – 3 km²", color: "#dc6a26", ink: "#1c1b19", min: 0.5 },
  { id: "lower", label: "Less than 0.5 km²", color: "#e5a62f", ink: "#1c1b19", min: Number.MIN_VALUE },
];

export type Detail = "subdistrict" | "district";

export function classesFor(metric: Metric, detail: Detail) {
  if (metric === "share") return SHARE_CLASSES;
  return detail === "subdistrict" ? SUB_AREA_CLASSES : AREA_CLASSES;
}

export const CLASS_LEVEL_WORDS: Record<ContaminationClass["id"], string> = {
  "very-high": "Very high",
  high: "High",
  moderate: "Moderate",
  lower: "Lower",
  none: "None recorded",
};

export const NONE_RECORDED = {
  label: "No AP-mine area recorded in IKMAA's table — not a safety guarantee",
  color: "transparent",
};

export function classify(value: number, metric: Metric, detail: Detail = "district"): ContaminationClass | null {
  if (!(value > 0)) return null;
  const classes = classesFor(metric, detail);
  return classes.find((c) => value >= c.min) ?? classes[classes.length - 1];
}

// Other map colours (validated: see docs/research/04-map-design.md)
export const COLORS = {
  sha: "#3d3a35", // hatch over districts with suspected areas
  improvised: "#4a3aa7", // improvised-mine areas (violet; 7.59:1 on page)
  casualties: "#2d2c29", // proportional symbols — neutral ink, deliberately not "hazard red"
  handover: "#1f7a3a", // cleared land handed over (4.77:1 on page)
  history: "#256abf", // generalised historical zones (blue: distinct from the heat ramp)
  outline: "#3d3a35",
  kri: "#1c1b19",
};

export const CONFIDENCE_TEXT: Record<string, { label: string; description: string }> = {
  HIGH: { label: "High", description: "Official data from IKMAA/KRG or the Government of Iraq for the period it describes." },
  MEDIUM: { label: "Medium", description: "UN, treaty-body or reputable mine-action research data, or official historical survey results." },
  LOW: { label: "Low", description: "Historical reports, estimates or secondary/media sources; current status cannot be confirmed." },
  UNKNOWN: { label: "Unknown", description: "Unverified, or the identity/meaning of the record is unclear." },
};
