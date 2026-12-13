import {
  getCasualties,
  getClearance,
  getContamination,
  getDeviceModels,
  getDiscrepancies,
  getHazardCatalogue,
  getMapLayers,
  getMapUnits,
  getRelease,
  getSafety,
  getSources,
  getTimeline,
} from "@/lib/data";

export const dynamic = "force-static";

const DATASETS = {
  release: getRelease,
  sources: getSources,
  discrepancies: getDiscrepancies,
  contamination: getContamination,
  casualties: getCasualties,
  clearance: getClearance,
  "device-models": getDeviceModels,
  hazards: getHazardCatalogue,
  timeline: getTimeline,
  "map-units": getMapUnits,
  "map-layers": getMapLayers,
  safety: getSafety,
} as const;

export function generateStaticParams() {
  return Object.keys(DATASETS).map((dataset) => ({ dataset }));
}

export async function GET(_req: Request, ctx: RouteContext<"/api/v1/[dataset]">) {
  const { dataset } = await ctx.params;
  const loader = DATASETS[dataset as keyof typeof DATASETS];
  if (!loader) return Response.json({ error: "unknown dataset", datasets: Object.keys(DATASETS) }, { status: 404 });
  return Response.json(
    { release: getRelease().release_id, dataset, data: loader() },
    { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } },
  );
}
