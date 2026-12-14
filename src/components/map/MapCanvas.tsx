"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AttributionControl,
  Map as MapLibreMap,
  NavigationControl,
  ScaleControl,
  setWorkerUrl,
  type ExpressionSpecification,
  type GeoJSONSource,
  type LngLatBoundsLike,
  type MapLayerMouseEvent,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { COLORS, type Detail, type Metric } from "@/lib/classes";
import {
  BASEMAP_STYLE,
  KRI_BOUNDS,
  areaProperty,
  fillColorExpression,
  governorateFillExpression,
  governorateLabelExpression,
  hatchImage,
  overlayLayers,
  TERRAIN_SOURCE,
  type StatusFilter,
} from "./style";

// v6 loads its worker as an ES module by URL; served from public/ (scripts/copy-maplibre.mjs)
const MAPLIBRE_VERSION = "6.12.0";

export type MapView =
  | { kind: "year"; year: number }
  | { kind: "zones"; zoneIds: string[] }
  | { kind: "governorates"; properties: string[] };

export type Selection = { kind: "unit" | "sub"; id: string } | null;

export interface MapCanvasProps {
  view: MapView;
  metric: Metric;
  status: StatusFilter;
  detail: Detail;
  layers: Record<string, boolean>;
  governorate: string; // "all" | COD-AB governorate name | "outside"
  selected: Selection;
  onSelect: (sel: Selection) => void;
  onHover: (info: { kind: "unit" | "sub"; id: string; x: number; y: number } | null) => void;
  fitTo: { bounds: LngLatBoundsLike; key: number } | null;
  compact?: boolean;
  panelOpen?: boolean;
  shortLabels: Record<string, string>;
}

const GEO = {
  govs: "/api/v1/geo/governorates",
  units: "/api/v1/geo/map-units",
  points: "/api/v1/geo/map-unit-points",
  kri: "/api/v1/geo/kri-outline",
  zones: "/api/v1/geo/historical-zones",
  subs: "/api/v1/geo/subdistricts",
  subpts: "/api/v1/geo/subdistrict-points",
};
const PROMOTE: Record<string, string> = { units: "map_unit_id", points: "map_unit_id", subs: "pcode", subpts: "pcode" };

export function MapCanvas(props: MapCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const handlers = useRef({ onSelect: props.onSelect, onHover: props.onHover });
  useLayoutEffect(() => {
    handlers.current = { onSelect: props.onSelect, onHover: props.onHover };
  });

  // --- create the map once -------------------------------------------------------------
  useEffect(() => {
    if (!container.current) return;
    setWorkerUrl(`${window.location.origin}/vendor/maplibre-gl/${MAPLIBRE_VERSION}/maplibre-gl-worker.mjs`);
    const map = new MapLibreMap({
      container: container.current,
      style: BASEMAP_STYLE,
      bounds: KRI_BOUNDS,
      fitBoundsOptions: { padding: 24 },
      minZoom: 5,
      maxZoom: 12, // subdistrict-level data: deeper zoom adds false precision
      maxBounds: [
        [38, 31],
        [50, 39.5],
      ],
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      cooperativeGestures: props.compact ? true : undefined,
      attributionControl: false,
    });
    mapRef.current = map;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __atlasMap: MapLibreMap }).__atlasMap = map;
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new ScaleControl({ unit: "metric" }), "bottom-left");
    map.addControl(
      new AttributionControl({
        compact: true,
        customAttribution: 'Boundaries: OCHA/CSO COD-AB (CC BY-IGO) · Data: <a href="/sources">see Sources</a>',
      }),
      "bottom-right",
    );
    // MapLibre opens the compact attribution until the first drag; on a narrow map the open
    // box covers a large part of it, so start it collapsed there (the ⓘ button opens it).
    if (container.current.clientWidth < 768) map.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
    map.on("error", (e) => {
      // basemap tile hiccups are non-fatal; only report failures of our own data
      const msg = String(e.error?.message ?? "");
      if (process.env.NODE_ENV !== "production") console.warn("[map]", msg);
      if (msg.includes("/api/v1/geo")) setFailed("The map data could not be loaded.");
    });

    map.on("load", () => {
      map.addImage("hatch-sha", hatchImage("#3d3a35", { angle: 45, spacing: 7, width: 1.4 }), { pixelRatio: 2 });
      map.addImage("hatch-ied", hatchImage(COLORS.improvised, { angle: 135, spacing: 7, width: 1.8 }), { pixelRatio: 2 });
      map.addImage("hatch-history", hatchImage(COLORS.history, { angle: 45, spacing: 9, width: 1.6, background: "rgba(37,106,191,0.10)" }), { pixelRatio: 2 });
      for (const [id, url] of Object.entries(GEO)) {
        map.addSource(id, { type: "geojson", data: url, promoteId: PROMOTE[id] });
      }
      map.addSource("terrain", TERRAIN_SOURCE);
      // overlays go beneath the basemap's place labels so town names stay legible
      const styleLayers = map.getStyle().layers;
      const firstLabel = styleLayers.find((l) => l.type === "symbol" && /^label_|place/.test(l.id))?.id;
      // region/state names compete with district labels; town and city names stay for orientation
      for (const l of styleLayers) if (/^label_(state|other)$/.test(l.id)) map.setLayoutProperty(l.id, "visibility", "none");
      for (const layer of overlayLayers()) map.addLayer(layer, layer.type === "symbol" ? undefined : firstLabel);

      // hover + click work on whichever level of detail is showing
      let hovered: { source: string; id: string } | null = null;
      const setHover = (h: { source: string; id: string } | null) => {
        if (hovered) map.setFeatureState(hovered, { hover: false });
        hovered = h;
        if (h) map.setFeatureState(h, { hover: true });
      };
      for (const [layer, source, kind, prop] of [
        ["units-fill", "units", "unit", "map_unit_id"],
        ["subs-fill", "subs", "sub", "pcode"],
      ] as const) {
        map.on("mousemove", layer, (e: MapLayerMouseEvent) => {
          const id = e.features?.[0]?.properties?.[prop] as string | undefined;
          map.getCanvas().style.cursor = id ? "pointer" : "";
          setHover(id ? { source, id } : null);
          handlers.current.onHover(id ? { kind, id, x: e.point.x, y: e.point.y } : null);
        });
        map.on("mouseleave", layer, () => {
          map.getCanvas().style.cursor = "";
          setHover(null);
          handlers.current.onHover(null);
        });
      }
      map.on("click", (e) => {
        const sub = map.getLayoutProperty("subs-fill", "visibility") === "visible" ? map.queryRenderedFeatures(e.point, { layers: ["subs-fill"] })[0] : undefined;
        if (sub) return handlers.current.onSelect({ kind: "sub", id: sub.properties.pcode as string });
        const unit = map.queryRenderedFeatures(e.point, { layers: ["units-fill"] })[0];
        handlers.current.onSelect(unit ? { kind: "unit", id: unit.properties.map_unit_id as string } : null);
      });
      setReady(true);
    });
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- apply view state ------------------------------------------------------------------
  const { view, metric, status, detail, layers, governorate, selected, shortLabels } = props;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const vis = (id: string, on: boolean) => map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    const yearView = view.kind === "year";
    const year = yearView ? view.year : 2025;

    // contamination choropleth — subdistricts (default) or districts
    const choropleth = yearView && layers["ap-contamination"] !== false;
    const subs = detail === "subdistrict";
    vis("units-fill", choropleth && !subs);
    vis("subs-fill", choropleth && subs);
    vis("subs-line", yearView && subs);
    vis("sub-labels", yearView && subs);
    map.setPaintProperty("units-fill", "fill-color", fillColorExpression(year, status, metric, "district"));
    map.setPaintProperty("subs-fill", "fill-color", fillColorExpression(year, status, metric, "subdistrict"));
    const dim: ExpressionSpecification =
      governorate === "all"
        ? ["literal", 0.84]
        : governorate === "outside"
          ? ["case", ["==", ["get", "role"], "ikmaa-outside-kri-governorates"], 0.84, 0.18]
          : ["case", ["==", ["get", "cod_ab_governorate"], governorate], 0.84, 0.18];
    map.setPaintProperty("units-fill", "fill-opacity", dim);
    map.setPaintProperty("subs-fill", "fill-opacity", dim);
    // district borders stay on top, heavier, when subdistricts are shown
    map.setPaintProperty("units-line", "line-width", ["case", ["boolean", ["feature-state", "hover"], false], 2.2, subs && yearView ? 1.5 : 0.8]);
    map.setPaintProperty("units-line", "line-opacity", subs && yearView ? 0.85 : 0.7);

    const shaOn = yearView && layers["sha-presence"] !== false && status !== "cha";
    vis("units-sha", shaOn && !subs);
    vis("subs-sha", shaOn && subs);
    map.setFilter("units-sha", [">", ["to-number", ["get", areaProperty(year, "sha")], 0], 0]);
    map.setFilter("subs-sha", [">", ["to-number", ["get", areaProperty(year, "sha", "subdistrict")], 0], 0]);
    vis("terrain-hillshade", layers["terrain"] !== false);
    vis("peaks", layers["terrain"] !== false);

    const iedOn = yearView && year === 2025 && !!layers["improvised-mines"];
    vis("units-ied", iedOn);
    vis("units-ied-line", iedOn);

    // casualties: area-true proportional symbols (radius ∝ √count)
    const casOn = yearView && !!layers["casualties"];
    vis("casualties", casOn);
    vis("casualty-labels", casOn);
    const casProp = `victims_${year}`;
    map.setPaintProperty("casualties", "circle-radius", ["*", 5.5, ["sqrt", ["to-number", ["get", casProp], 0]]]);
    map.setFilter("casualties", [">", ["to-number", ["get", casProp], 0], 0]);
    map.setFilter("casualty-labels", [">", ["to-number", ["get", casProp], 0], 0]);
    map.setLayoutProperty("casualty-labels", "text-field", ["to-string", ["get", casProp]]);

    vis("handovers", yearView && year === 2025 && !!layers["handovers"]);

    // historical views
    const zoneIds = view.kind === "zones" ? view.zoneIds : [];
    vis("zones-fill", zoneIds.length > 0);
    vis("zones-line", zoneIds.length > 0);
    map.setFilter("zones-fill", ["in", ["get", "zone_id"], ["literal", zoneIds]]);
    map.setFilter("zones-line", ["in", ["get", "zone_id"], ["literal", zoneIds]]);
    vis("govs-hist-fill", view.kind === "governorates");
    vis("govs-hist-label", view.kind === "governorates");
    if (view.kind === "governorates") {
      map.setPaintProperty("govs-hist-fill", "fill-color", governorateFillExpression(view.properties));
      map.setLayoutProperty("govs-hist-label", "text-field", governorateLabelExpression(view.properties));
    }

    vis("units-line", layers["districts"] !== false);
    vis("kri-line", layers["kri-outline"] !== false);
    vis("govs-line", layers["governorates"] !== false);
    map.setFilter("units-selected", ["==", ["get", "map_unit_id"], selected?.kind === "unit" ? selected.id : "__none__"]);
    map.setFilter("subs-selected", ["==", ["get", "pcode"], selected?.kind === "sub" ? selected.id : "__none__"]);
  }, [ready, view, metric, status, detail, layers, governorate, selected]);

  // short labels are injected into the point source once
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource("points") as GeoJSONSource | undefined;
    if (!src) return;
    fetch(GEO.points)
      .then((r) => r.json())
      .then((fc: GeoJSON.FeatureCollection) => {
        for (const f of fc.features) f.properties = { ...f.properties, label: shortLabels[f.properties?.map_unit_id] ?? f.properties?.name };
        src.setData(fc);
      })
      .catch(() => undefined);
  }, [ready, shortLabels]);

  // keep the selected district clear of the side panel (desktop) or bottom sheet (mobile)
  const panelPadding = () => {
    const el = container.current;
    const wide = (el?.clientWidth ?? 0) >= 768; // matches the md: side-panel breakpoint in MapExplorer
    return props.panelOpen ? (wide ? { top: 40, bottom: 40, left: 40, right: 420 } : { top: 30, bottom: (el?.clientHeight ?? 0) * 0.7, left: 30, right: 30 }) : 40;
  };
  useEffect(() => {
    if (props.fitTo && mapRef.current && ready) mapRef.current.fitBounds(props.fitTo.bounds, { padding: panelPadding(), maxZoom: 9, duration: 600 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.fitTo, ready]);

  return (
    <div className="relative h-full w-full">
      <div ref={container} style={{ position: "absolute", inset: 0 }} role="region" aria-label="Interactive map of recorded explosive-hazard data by subdistrict and district. Tables with the same data follow the map." />
      {!ready && !failed && (
        <div className="absolute inset-0 grid place-items-center bg-surface-2/70 text-sm text-ink-2">Loading map…</div>
      )}
      {failed && (
        <div className="absolute inset-0 grid place-items-center bg-surface-2 p-6 text-center text-sm text-ink-2">
          {failed} The same data is available in the table below the map.
        </div>
      )}
    </div>
  );
}
