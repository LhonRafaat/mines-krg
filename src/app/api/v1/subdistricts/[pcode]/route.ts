import { getRelease, getSubdistrictDetails } from "@/lib/data";

export const dynamic = "force-static";

export function generateStaticParams() {
  return Object.keys(getSubdistrictDetails()).map((pcode) => ({ pcode }));
}

/**
 * One subdistrict: recorded hazardous area by year, localities (village names as published in
 * Iraq's Article 7 annexes) and named hazardous areas from the 2023 list. No coordinates.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/v1/subdistricts/[pcode]">) {
  const { pcode } = await ctx.params;
  const detail = getSubdistrictDetails()[pcode];
  if (!detail) return Response.json({ error: "unknown subdistrict" }, { status: 404 });
  return Response.json({ release: getRelease().release_id, data: detail }, { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } });
}
