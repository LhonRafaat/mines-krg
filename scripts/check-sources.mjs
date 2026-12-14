#!/usr/bin/env node
// Daily watch on the source documents (run by deploy/data-refresh.sh on the server).
//
// 1. Downloads every registered source that has a `retrieve` entry and compares it with
//    the SHA-256 recorded in data/sources/manifest.json. A changed document is saved to
//    the incoming directory; nothing under data/ is modified, because the manifest records
//    which exact document each curated extraction was reviewed against.
// 2. Looks for the next edition of the annual reports (Iraq's Article 7 report, Mine
//    Action Review) at their predictable URLs and saves any it finds.
//
// New figures still go through the reviewed pipeline (README → "Rebuild the data"):
// register the source, `pnpm data:fetch`, `pnpm data:extract`, review, curate, release.
//
// Usage: node scripts/check-sources.mjs [--incoming DIR] [--status FILE]
// Writes: DIR/<file> for changed/new documents, FILE (JSON status), and next to FILE
// attention.txt (one line per finding that needs a person) and alert.json (a ready-made
// Discord webhook payload). Exit code 0 even when there are findings; 1 on a crash.

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const incomingDir = path.resolve(arg("--incoming", path.join(root, "data/incoming")));
const statusPath = path.resolve(arg("--status", path.join(incomingDir, "status.json")));
const UA = "mines-krg-research/0.1 (+public research archive; contact via repository)";
const SITE = "https://kurdistanlandmines.lhon.site";

const { sources } = JSON.parse(await readFile(path.join(root, "data/sources/sources.json"), "utf8"));
const { files } = JSON.parse(await readFile(path.join(root, "data/sources/manifest.json"), "utf8"));
await mkdir(incomingDir, { recursive: true });

async function download(url, retries = 1) {
  let res;
  try {
    res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(120_000) });
  } catch (e) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 10_000));
      return download(url, retries - 1);
    }
    throw e;
  }
  if (!res.ok) return { ok: false, status: res.status };
  const buf = Buffer.from(await res.arrayBuffer());
  return { ok: true, buf, sha256: createHash("sha256").update(buf).digest("hex"), type: res.headers.get("content-type") };
}

const results = [];
const attention = [];

// 1. registered documents ----------------------------------------------------------------
for (const s of sources) {
  if (!s.retrieve) continue;
  const { url, file } = s.retrieve;
  const known = files[file]?.sha256;
  let r;
  try {
    r = await download(url);
  } catch (e) {
    r = { ok: false, status: e.name === "TimeoutError" ? "timeout" : e.message };
  }
  if (!r.ok) {
    results.push({ source_id: s.id, file, state: "unreachable", detail: String(r.status) });
    attention.push(`UNREACHABLE ${s.id}: ${url} (${r.status})`);
  } else if (known && r.sha256 === known) {
    results.push({ source_id: s.id, file, state: "unchanged" });
  } else {
    await writeFile(path.join(incomingDir, file), r.buf);
    results.push({ source_id: s.id, file, state: known ? "changed" : "unrecorded", sha256: r.sha256, bytes: r.buf.length });
    attention.push(`CHANGED ${s.id}: the publisher's copy differs from the one the curated data was extracted from (${url})`);
  }
}

// 2. next editions of the annual reports --------------------------------------------------
const latest = (re) => Math.max(0, ...sources.map((s) => +(s.id.match(re)?.[1] ?? 0)));
const art7 = latest(/^iraq-art7-(\d{4})$/); // report year; it covers the previous calendar year
const cmr = latest(/^mar-cmr-(\d{4})-iraq$/);
const ctm = latest(/^mar-ctm-(\d{4})-iraq$/);
const candidates = [
  ...(art7
    ? [
        { family: `iraq-art7-${art7 + 1}`, url: `https://www.apminebanconvention.org/fileadmin/_APMBC-DOCUMENTS/Art7Reports/${art7 + 1}-Iraq-Art7Report-for${art7}.pdf` },
        { family: `iraq-art7-${art7 + 1}`, url: `https://geneva-s3.unoda.org/artvii-database-dump/Iraq/Iraq%20${art7}.pdf` },
      ]
    : []),
  ...(cmr ? [{ family: `mar-cmr-${cmr + 1}-iraq`, url: `https://www.mineactionreview.org/assets/downloads/Clearing_CMR_${cmr + 1}_Iraq.pdf` }] : []),
  ...(ctm ? [{ family: `mar-ctm-${ctm + 1}-iraq`, url: `https://www.mineactionreview.org/assets/downloads/Iraq_Mines_${ctm + 1}.pdf` }] : []),
];
const found = new Set();
for (const c of candidates) {
  if (found.has(c.family)) continue;
  let r;
  try {
    r = await download(c.url);
  } catch {
    continue; // not published yet / host down: try again tomorrow
  }
  if (!r.ok || r.buf.subarray(0, 4).toString() !== "%PDF") continue;
  const file = `${c.family}.pdf`;
  await writeFile(path.join(incomingDir, file), r.buf);
  found.add(c.family);
  results.push({ source_id: c.family, file, state: "new", url: c.url, sha256: r.sha256, bytes: r.buf.length });
  attention.push(`NEW ${c.family}: a new edition is published at ${c.url} — register it in data/sources/sources.json and run the extraction`);
}

// 3. report ----------------------------------------------------------------------------------
const counts = results.reduce((m, r) => ((m[r.state] = (m[r.state] ?? 0) + 1), m), {});
const status = { checked_at: new Date().toISOString(), counts, needs_attention: attention.length > 0, attention, results };
await writeFile(statusPath, JSON.stringify(status, null, 2) + "\n");
const dir = path.dirname(statusPath);
await writeFile(path.join(dir, "attention.txt"), attention.sort().join("\n") + (attention.length ? "\n" : ""));
const content = `**Landmine Atlas — source check** (${SITE})\n${attention.map((a) => `• ${a}`).join("\n")}`.slice(0, 1990);
await writeFile(path.join(dir, "alert.json"), JSON.stringify({ content }) + "\n");

console.log(`${status.checked_at} ${Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(" ")}`);
for (const a of attention) console.log(`  ${a}`);
