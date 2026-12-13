import type { Metadata } from "next";
import { MapExplorerLoader } from "@/components/map/MapExplorerLoader";
import { getMapBundle } from "@/lib/data";

export const metadata: Metadata = {
  title: "Map",
  description: "Interactive map of recorded landmine and explosive-hazard data by district in the Kurdistan Region of Iraq, 1980s to 2025, with sources.",
};

export default function MapPage() {
  const bundle = getMapBundle();
  return (
    <>
      <h1 className="sr-only">Map of recorded explosive contamination in the Kurdistan Region of Iraq</h1>
      <MapExplorerLoader bundle={bundle} variant="full" />
    </>
  );
}
