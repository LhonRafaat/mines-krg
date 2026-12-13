#!/usr/bin/env node
// Downloads every source in data/sources/sources.json that has a `retrieve`
// entry into data/raw/ (gitignored) and records a SHA-256 hash, size and
// retrieval time in data/sources/manifest.json. The manifest is committed so a
// reviewer can confirm that an extraction was made from the same document.
//
// Usage: node scripts/fetch-sources.mjs [--force]

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const rawDir = path.join(root, "data/raw");
const manifestPath = path.join(root, "data/sources/manifest.json");
const force = process.argv.includes("--force");
const UA = "mines-krg-research/0.1 (+public research archive; contact via repository)";

const { sources } = JSON.parse(await readFile(path.join(root, "data/sources/sources.json"), "utf8"));
const manifest = existsSync(manifestPath)
  ? JSON.parse(await readFile(manifestPath, "utf8"))
  : { files: {} };

await mkdir(rawDir, { recursive: true });

for (const source of sources) {
  if (!source.retrieve) continue;
  const { url, file } = source.retrieve;
  const target = path.join(rawDir, file);
  if (existsSync(target) && !force) {
    if (!manifest.files[file]) {
      // downloaded outside this script: record its hash now
      const buf = await readFile(target);
      manifest.files[file] = { source_id: source.id, url, sha256: createHash("sha256").update(buf).digest("hex"), bytes: buf.length, content_type: null, retrieved_at: new Date().toISOString() };
      console.log(`hash   ${file} (existing file)`);
    } else console.log(`skip   ${file} (exists)`);
    continue;
  }
  process.stdout.write(`fetch  ${file} … `);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) {
    console.log(`FAILED ${res.status}`);
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(target, buf);
  const sha256 = createHash("sha256").update(buf).digest("hex");
  const previous = manifest.files[file];
  if (previous && previous.sha256 !== sha256) {
    console.log(`CHANGED since ${previous.retrieved_at} — re-check extractions`);
  } else {
    console.log(`${(buf.length / 1024).toFixed(0)} KB`);
  }
  manifest.files[file] = {
    source_id: source.id,
    url,
    sha256,
    bytes: buf.length,
    content_type: res.headers.get("content-type"),
    retrieved_at: new Date().toISOString(),
  };
}

await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`manifest → ${path.relative(root, manifestPath)}`);
