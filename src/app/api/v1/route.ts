import { GEO_LAYER_IDS, getRelease } from "@/lib/data";

export const dynamic = "force-static";

export function GET() {
  const release = getRelease();
  return Response.json({
    name: "Landmine Atlas — Kurdistan Region of Iraq: open data API",
    release: release.release_id,
    built_at: release.built_at,
    notes: [
      "Read-only. Every record carries source_id, locator and confidence; see /api/v1/sources.",
      "Geography is generalised to district level. Individual hazard locations are not published.",
      "Conflicting values are kept side by side; see /api/v1/discrepancies.",
    ],
    endpoints: {
      datasets: ["release", "sources", "discrepancies", "contamination", "casualties", "clearance", "device-models", "hazards", "timeline", "map-units", "map-layers", "safety"].map((d) => `/api/v1/${d}`),
      observations: "/api/v1/observations?metric=&scope=&hazard=&confidence=&source=&discrepancy=&as_of_from=&as_of_to=",
      geo: GEO_LAYER_IDS.map((l) => `/api/v1/geo/${l}`),
    },
    license: "Licence for the compiled dataset not yet set (proposed: CC BY 4.0, with attribution to the original sources listed for each record). Boundaries: OCHA/CSO COD-AB, CC BY-IGO.",
  });
}
