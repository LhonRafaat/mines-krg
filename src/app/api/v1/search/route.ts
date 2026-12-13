import type { NextRequest } from "next/server";
import { getSearchIndex, getSubdistrictDetails } from "@/lib/data";

type Hit = { label: string; kind: "district" | "subdistrict" | "locality" | "hazard-name"; context: string; map_unit_id: string; pcode: string | null };

let index: { key: string; hit: Hit }[] | null = null;
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();

function buildIndex() {
  const out: { key: string; hit: Hit }[] = [];
  const seen = new Set<string>();
  const push = (hit: Hit) => {
    const k = `${hit.kind}|${hit.label}|${hit.pcode ?? hit.map_unit_id}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ key: norm(hit.label), hit });
  };
  for (const s of getSearchIndex()) {
    for (const n of s.names) push({ label: n, kind: "district", context: "district", map_unit_id: s.map_unit_id, pcode: null });
  }
  for (const d of Object.values(getSubdistrictDetails())) {
    push({ label: d.name, kind: "subdistrict", context: `subdistrict`, map_unit_id: d.map_unit_id, pcode: d.pcode });
    if (d.name_ar) push({ label: d.name_ar, kind: "subdistrict", context: `subdistrict ${d.name}`, map_unit_id: d.map_unit_id, pcode: d.pcode });
    for (const p of d.placement) push({ label: p.ikmaa_subdistrict, kind: "subdistrict", context: `IKMAA subdistrict, in ${d.name}`, map_unit_id: d.map_unit_id, pcode: d.pcode });
    for (const l of d.localities) push({ label: l.locality, kind: "locality", context: `village/locality in ${d.name}`, map_unit_id: d.map_unit_id, pcode: d.pcode });
    for (const h of d.named_hazards) push({ label: h.name, kind: "hazard-name", context: `hazardous area named in the 2023 list · ${h.locality}, ${d.name}`, map_unit_id: d.map_unit_id, pcode: d.pcode });
  }
  return out;
}

/** Place-name search over districts, subdistricts, localities and named hazardous areas (text only). */
export function GET(req: NextRequest) {
  const q = norm(req.nextUrl.searchParams.get("q") ?? "");
  if (q.length < 2) return Response.json({ data: [] });
  index ??= buildIndex();
  const rank = { district: 0, subdistrict: 1, locality: 2, "hazard-name": 3 } as const;
  const hits = index
    .filter((e) => e.key.includes(q))
    .sort((a, b) => Number(!b.key.startsWith(q)) - Number(!a.key.startsWith(q)) || rank[a.hit.kind] - rank[b.hit.kind] || a.key.length - b.key.length)
    .slice(0, 12)
    .map((e) => e.hit);
  return Response.json({ data: hits });
}
