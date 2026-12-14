import { MapExplorerLoader } from "@/components/map/MapExplorerLoader";
import { getMapBundle } from "@/lib/data";
import { getDictionary, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = pageMetadata("map", "Interactive map of recorded landmine and explosive-hazard data by district in the Kurdistan Region of Iraq, 1980s to 2025, with sources.");

export default async function MapPage() {
  const t = await getDictionary();
  const bundle = getMapBundle();
  return (
    <>
      <h1 lang={t.lang} dir={t.dir} className="sr-only">
        {t.pages.map.srTitle}
      </h1>
      <MapExplorerLoader bundle={bundle} variant="full" />
    </>
  );
}
