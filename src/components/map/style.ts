// MapLibre style pieces for the atlas: data-driven expressions, hatch textures and
// the ordered list of overlay layers. Pure functions — no React.

import type { ExpressionSpecification, LayerSpecification } from "maplibre-gl";
import { COLORS, classesFor, type Detail, type Metric } from "@/lib/classes";

export const BASEMAP_STYLE = "https://tiles.openfreemap.org/styles/positron";
export const KRI_BOUNDS: [[number, number], [number, number]] = [
  [42.3, 34.0],
  [46.4, 37.45],
];

export type StatusFilter = "all" | "cha" | "sha";

/** Property holding recorded AP-mine area (m²) for a year, status and level of detail. */
export function areaProperty(year: number, status: StatusFilter, detail: Detail = "district") {
  const pre = detail === "subdistrict" ? "sd" : "ap";
  return status === "cha" ? `${pre}_cha_${year}_m2` : status === "sha" ? `${pre}_sha_${year}_m2` : `${pre}_${year}_m2`;
}

/** km² or % of land, as an expression. */
export function metricExpression(year: number, status: StatusFilter, metric: Metric, detail: Detail = "district"): ExpressionSpecification {
  const km2: ExpressionSpecification = ["/", ["to-number", ["get", areaProperty(year, status, detail)], 0], 1e6];
  return metric === "area" ? km2 : ["*", 100, ["/", km2, ["max", ["to-number", ["get", "area_km2"], 1], 1]]];
}

export function fillColorExpression(year: number, status: StatusFilter, metric: Metric, detail: Detail = "district"): ExpressionSpecification {
  const [vh, h, m, l] = classesFor(metric, detail);
  const v = metricExpression(year, status, metric, detail);
  return ["case", ["<=", v, 0], "rgba(0,0,0,0)", ["step", v, l.color, m.min, m.color, h.min, h.color, vh.min, vh.color]];
}

/** AWS / Mapzen Terrain Tiles (terrarium encoding) for hillshading. */
export const TERRAIN_SOURCE = {
  type: "raster-dem" as const,
  tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
  encoding: "terrarium" as const,
  tileSize: 256,
  maxzoom: 12,
  attribution: 'Terrain: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen / AWS Terrain Tiles</a> (SRTM, GMTED2010)',
};

/** Historical governorate estimates use their own breaks (km²) and a scale legend. */
export const GOVERNORATE_CLASSES = [
  { label: "100 km² or more", color: "#5e0a14", min: 100 },
  { label: "50 – 100 km²", color: "#b9281f", min: 50 },
  { label: "20 – 50 km²", color: "#dc6a26", min: 20 },
  { label: "Less than 20 km²", color: "#e5a62f", min: 0.000001 },
];
export function governorateLabelExpression(properties: string[]): ExpressionSpecification {
  const values = properties.map((p) => ["get", p] as ExpressionSpecification);
  const v: ExpressionSpecification = ["to-number", ["coalesce", ...values, 0], 0];
  return ["case", ["<=", v, 0], "", ["concat", ["get", "name"], "\n", ["to-string", ["round", ["/", v, 1e6]]], " km²"]];
}

export function governorateFillExpression(properties: string[]): ExpressionSpecification {
  const values = properties.map((p) => ["get", p] as ExpressionSpecification);
  const v: ExpressionSpecification = ["/", ["to-number", ["coalesce", ...values, 0], 0], 1e6];
  const [vh, h, m, l] = GOVERNORATE_CLASSES;
  return ["case", ["<=", v, 0], "rgba(0,0,0,0)", ["step", v, l.color, m.min, m.color, h.min, h.color, vh.min, vh.color]];
}

/** A 45° (or 135°) line texture, drawn tone-on-tone. Returned as raw RGBA for map.addImage. */
export function hatchImage(color: string, { angle = 45, spacing = 8, width = 1.5, background = "rgba(0,0,0,0)" } = {}) {
  const size = spacing * 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "square";
  ctx.beginPath();
  for (let o = -size; o <= size * 2; o += spacing) {
    if (angle === 45) {
      ctx.moveTo(o, size);
      ctx.lineTo(o + size, 0);
    } else {
      ctx.moveTo(o, 0);
      ctx.lineTo(o + size, size);
    }
  }
  ctx.stroke();
  const { data } = ctx.getImageData(0, 0, size, size);
  return { width: size, height: size, data: new Uint8Array(data.buffer) };
}

export const SOURCES = ["govs", "units", "points", "kri", "zones", "subs", "subpts"] as const;

/** Overlay layers, bottom to top. Visibility and data-driven paint are set by MapCanvas. */
export function overlayLayers(): LayerSpecification[] {
  return [
    {
      id: "govs-hist-fill",
      type: "fill",
      source: "govs",
      layout: { visibility: "none" },
      paint: { "fill-color": "rgba(0,0,0,0)", "fill-opacity": 0.82 },
    },
    {
      id: "govs-line",
      type: "line",
      source: "govs",
      paint: { "line-color": "#8c877b", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.6, 9, 1.2], "line-dasharray": [3, 2] },
    },
    {
      id: "zones-fill",
      type: "fill",
      source: "zones",
      layout: { visibility: "none" },
      paint: { "fill-pattern": "hatch-history", "fill-opacity": 0.9 },
    },
    {
      id: "units-fill",
      type: "fill",
      source: "units",
      paint: { "fill-color": "rgba(0,0,0,0)", "fill-opacity": 0.84 },
    },
    {
      id: "subs-fill",
      type: "fill",
      source: "subs",
      layout: { visibility: "none" },
      paint: { "fill-color": "rgba(0,0,0,0)", "fill-opacity": 0.84 },
    },
    {
      id: "units-sha",
      type: "fill",
      source: "units",
      paint: { "fill-pattern": "hatch-sha" },
      filter: ["==", ["get", "map_unit_id"], "__none__"],
    },
    {
      id: "subs-sha",
      type: "fill",
      source: "subs",
      layout: { visibility: "none" },
      paint: { "fill-pattern": "hatch-sha" },
      filter: ["==", ["get", "pcode"], "__none__"],
    },
    {
      id: "units-ied",
      type: "fill",
      source: "units",
      layout: { visibility: "none" },
      paint: { "fill-pattern": "hatch-ied" },
      filter: [">", ["to-number", ["get", "ied_2025_m2"], 0], 0],
    },
    {
      // relief drawn over the colours so mountains stay visible inside contaminated areas
      id: "terrain-hillshade",
      type: "hillshade",
      source: "terrain",
      paint: {
        "hillshade-exaggeration": 0.55,
        "hillshade-shadow-color": "rgba(40, 30, 20, 0.42)",
        "hillshade-highlight-color": "rgba(255, 255, 255, 0.18)",
        "hillshade-accent-color": "rgba(40, 30, 20, 0.25)",
      },
    },
    {
      id: "units-ied-line",
      type: "line",
      source: "units",
      layout: { visibility: "none" },
      paint: { "line-color": COLORS.improvised, "line-width": 2 },
      filter: [">", ["to-number", ["get", "ied_2025_m2"], 0], 0],
    },
    {
      id: "subs-line",
      type: "line",
      source: "subs",
      layout: { visibility: "none" },
      paint: {
        "line-color": COLORS.outline,
        "line-opacity": 0.55,
        "line-width": ["case", ["boolean", ["feature-state", "hover"], false], 1.8, 0.5],
      },
    },
    {
      id: "units-line",
      type: "line",
      source: "units",
      paint: {
        "line-color": COLORS.outline,
        "line-opacity": 0.7,
        "line-width": ["case", ["boolean", ["feature-state", "hover"], false], 2, 0.8],
      },
    },
    {
      id: "zones-line",
      type: "line",
      source: "zones",
      layout: { visibility: "none" },
      paint: { "line-color": COLORS.history, "line-width": 1.6, "line-dasharray": [2, 1.5] },
    },
    {
      id: "kri-line",
      type: "line",
      source: "kri",
      paint: { "line-color": COLORS.kri, "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1.4, 9, 2.4] },
    },
    {
      id: "subs-selected",
      type: "line",
      source: "subs",
      paint: { "line-color": "#1c1b19", "line-width": 2.6 },
      filter: ["==", ["get", "pcode"], "__none__"],
    },
    {
      id: "units-selected",
      type: "line",
      source: "units",
      paint: { "line-color": "#1c1b19", "line-width": 3.2 },
      filter: ["==", ["get", "map_unit_id"], "__none__"],
    },
    {
      id: "casualties",
      type: "circle",
      source: "points",
      layout: { visibility: "none" },
      paint: {
        "circle-color": COLORS.casualties,
        "circle-opacity": 0.78,
        "circle-stroke-color": "#fcfcfb",
        "circle-stroke-width": 2,
        "circle-radius": 0,
      },
    },
    {
      id: "handovers",
      type: "circle",
      source: "points",
      layout: { visibility: "none" },
      filter: [">", ["to-number", ["get", "handovers"], 0], 0],
      paint: {
        "circle-color": "#fcfcfb",
        "circle-stroke-color": COLORS.handover,
        "circle-stroke-width": 3,
        "circle-radius": 7,
        "circle-translate": [14, -10],
      },
    },
    {
      id: "peaks",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "mountain_peak",
      minzoom: 8.5,
      filter: ["has", "name"],
      layout: {
        "text-field": [
          "case",
          ["has", "ele"],
          ["concat", ["coalesce", ["get", "name:en"], ["get", "name_en"], ["get", "name"]], "\n", ["to-string", ["get", "ele"]], " m"],
          ["coalesce", ["get", "name:en"], ["get", "name_en"], ["get", "name"]],
        ],
        "text-font": ["Noto Sans Italic"],
        "text-size": 10.5,
        "text-max-width": 7,
        "text-optional": true,
      },
      paint: { "text-color": "#5b4a33", "text-halo-color": "#fcfcfbdd", "text-halo-width": 1.4 },
    },
    {
      id: "sub-labels",
      type: "symbol",
      source: "subpts",
      minzoom: 7.6,
      layout: {
        visibility: "none",
        "text-field": ["get", "name"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 7.6, 10, 10, 12.5],
        "text-font": ["Noto Sans Regular"],
        "text-max-width": 8,
        "text-optional": true,
      },
      paint: { "text-color": "#1c1b19", "text-halo-color": "#fcfcfbdd", "text-halo-width": 1.5 },
    },
    {
      id: "unit-labels",
      type: "symbol",
      source: "points",
      layout: {
        "text-field": ["get", "label"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 6, 10.5, 9, 13],
        "text-font": ["Noto Sans Regular"],
        "text-max-width": 8,
        "text-allow-overlap": false,
        "text-optional": true,
        "text-offset": [0, 1.4],
      },
      minzoom: 6.4,
      paint: { "text-color": "#1c1b19", "text-halo-color": "#fcfcfbdd", "text-halo-width": 1.6 },
    },
    {
      id: "govs-hist-label",
      type: "symbol",
      source: "govs",
      layout: {
        visibility: "none",
        "text-field": "",
        "text-size": 13,
        "text-font": ["Noto Sans Bold"],
        "text-max-width": 9,
      },
      paint: { "text-color": "#1c1b19", "text-halo-color": "#fcfcfb", "text-halo-width": 2 },
    },
    {
      id: "casualty-labels",
      type: "symbol",
      source: "points",
      layout: {
        visibility: "none",
        "text-field": "",
        "text-size": 11,
        "text-font": ["Noto Sans Bold"],
        "text-allow-overlap": true,
      },
      paint: { "text-color": "#ffffff" },
    },
  ];
}
