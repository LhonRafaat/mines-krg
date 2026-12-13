import type { NextRequest } from "next/server";
import { getObservations, getRelease } from "@/lib/data";

/**
 * Every scalar statistic in the archive, with source, locator, reporting period and confidence.
 * Filters: metric, scope (scope id), hazard, confidence, source, discrepancy, as_of_from, as_of_to.
 */
export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  let rows = getObservations();
  const eq = (key: string, pick: (o: (typeof rows)[number]) => string | null) => {
    const v = q.get(key);
    if (v) rows = rows.filter((o) => pick(o) === v);
  };
  eq("metric", (o) => o.metric);
  eq("scope", (o) => o.scope.id);
  eq("hazard", (o) => o.hazard);
  eq("confidence", (o) => o.confidence);
  eq("source", (o) => o.source_id);
  eq("discrepancy", (o) => o.discrepancy_id);
  const from = q.get("as_of_from");
  const to = q.get("as_of_to");
  if (from) rows = rows.filter((o) => (o.period.as_of ?? o.period.end ?? "") >= from);
  if (to) rows = rows.filter((o) => (o.period.as_of ?? o.period.end ?? "") <= to);
  return Response.json({ release: getRelease().release_id, count: rows.length, data: rows });
}
