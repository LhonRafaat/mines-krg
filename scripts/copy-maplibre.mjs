#!/usr/bin/env node
// MapLibre GL v6 runs its tile parsing in a module Web Worker that it loads by URL.
// Bundlers rewrite the main module, so we serve the worker (and the shared chunk it
// imports) as static files from a version-pinned path and point setWorkerUrl() at it.
import { cpSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const pkgDir = path.join(root, "node_modules/maplibre-gl");
const { version } = JSON.parse(readFileSync(path.join(pkgDir, "package.json"), "utf8"));
const out = path.join(root, "public/vendor/maplibre-gl", version);
if (!existsSync(path.join(out, "maplibre-gl-worker.mjs"))) {
  mkdirSync(out, { recursive: true });
  for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs", "LICENSE.txt"]) {
    cpSync(path.join(pkgDir, f === "LICENSE.txt" ? f : `dist/${f}`), path.join(out, f));
  }
  console.log(`maplibre-gl ${version} worker → public/vendor/maplibre-gl/${version}/`);
}
