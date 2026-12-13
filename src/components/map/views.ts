// Mapping between the timeline (periods / reporting years) and what the map draws.

import type { Period } from "@/lib/types";
import type { MapView } from "./MapCanvas";

export const YEARS = [2025, 2024, 2023] as const;

export type ViewKey = `${(typeof YEARS)[number]}` | string;

export function viewFor(key: ViewKey, periods: Period[]): { view: MapView; period: Period | null; year: number | null } {
  if (/^\d{4}$/.test(key)) {
    return { view: { kind: "year", year: Number(key) }, period: periods.find((p) => p.id === "current") ?? null, year: Number(key) };
  }
  const period = periods.find((p) => p.id === key) ?? null;
  if (!period) return { view: { kind: "year", year: 2025 }, period: null, year: 2025 };
  switch (period.map.kind) {
    case "zone":
      return { view: { kind: "zones", zoneIds: period.map.zone_ids ?? [] }, period, year: null };
    case "governorate-observations":
      return { view: { kind: "governorates", properties: GOVERNORATE_PROPERTIES[period.id] ?? [] }, period, year: null };
    case "district-contamination":
      return { view: { kind: "year", year: 2025 }, period, year: 2025 };
    default:
      return { view: { kind: "zones", zoneIds: [] }, period, year: null };
  }
}

/** Governorate-level historical estimates (property names written by build-release). */
export const GOVERNORATE_PROPERTIES: Record<string, string[]> = {
  "1990s-mine-action": ["contaminated_area_estimate_2003"],
  "2003-2013": ["contaminated_area_remaining_2011", "contaminated_area_remaining_2016"],
};
