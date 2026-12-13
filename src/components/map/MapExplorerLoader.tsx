"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import type { ExplorerProps } from "./MapExplorer";

// MapLibre needs the browser (WebGL, workers); render the explorer on the client only.
const MapExplorer = dynamic(() => import("./MapExplorer"), {
  ssr: false,
  loading: () => <div className="grid h-[72vh] min-h-[460px] place-items-center rounded-lg border border-rule bg-surface-2/60 text-sm text-ink-2">Loading map…</div>,
});

export function MapExplorerLoader(props: ExplorerProps) {
  return (
    <Suspense fallback={null}>
      <MapExplorer {...props} />
    </Suspense>
  );
}
