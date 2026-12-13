import { GEO_LAYER_IDS, getGeo, getRelease, type GeoLayerId } from "@/lib/data";

export const dynamic = "force-static";

export function generateStaticParams() {
  return GEO_LAYER_IDS.map((layer) => ({ layer }));
}

/** GeoJSON layers of the current data release (EPSG:4326). District-level generalisation only. */
export async function GET(_req: Request, ctx: RouteContext<"/api/v1/geo/[layer]">) {
  const { layer } = await ctx.params;
  if (!GEO_LAYER_IDS.includes(layer as GeoLayerId)) return Response.json({ error: "unknown layer", layers: GEO_LAYER_IDS }, { status: 404 });
  return Response.json(getGeo(layer as GeoLayerId), {
    headers: {
      "Content-Type": "application/geo+json; charset=utf-8",
      "X-Data-Release": getRelease().release_id,
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
