#!/usr/bin/env node
// Downloads catalogue images listed in data/curated/hazards/images.json from Wikimedia
// Commons. Licence, author and source come from the Commons API (extmetadata), never
// from hand-typed text. Images whose licence is not on the allow-list, or whose author
// or source is missing or only "assumed", are rejected and the script exits non-zero.
//
// Output: public/images/hazards/<id>.jpg (resized, ≤ 960 px wide) and
//         data/sources/image-manifest.json (licence, attribution, SHA-256).
//
// Usage: node scripts/fetch-images.mjs [--force]

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "public/images/hazards");
const manifestPath = path.join(root, "data/sources/image-manifest.json");
const UA = "mines-krg-research/0.1 (public research archive; image attribution pipeline)";
const force = process.argv.includes("--force");
const WIDTH = 960;

const ALLOWED = [/^Public domain$/i, /^CC0/i, /^CC BY(-SA)? \d(\.\d)?$/i, /^Copyrighted free use$/i];
const strip = (s = "") => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();

const { images } = JSON.parse(readFileSync(path.join(root, "data/curated/hazards/images.json"), "utf8"));
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : { images: {} };
mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** fetch with Wikimedia-friendly pacing: one request at a time, back off on 429/5xx. */
async function politeFetch(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    await sleep(1200);
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.status !== 429 && res.status < 500) return res;
    const wait = Number(res.headers.get("retry-after")) * 1000 || 4000 * 2 ** attempt;
    console.log(`       ${res.status} — waiting ${Math.round(wait / 1000)} s`);
    await sleep(wait);
  }
  throw new Error("gave up after repeated rate limiting");
}

async function commonsInfo(title) {
  const url = `https://commons.wikimedia.org/w/api.php?${new URLSearchParams({
    action: "query",
    titles: title,
    prop: "imageinfo",
    iiprop: "url|size|extmetadata|mime",
    iiurlwidth: String(WIDTH),
    format: "json",
  })}`;
  const res = await politeFetch(url);
  if (!res.ok) throw new Error(`Commons API ${res.status}`);
  const page = Object.values((await res.json()).query.pages)[0];
  if (!page.imageinfo) throw new Error(`not found on Commons: ${title}`);
  return page.imageinfo[0];
}

let failures = 0;
for (const img of images) {
  const target = path.join(outDir, `${img.id}.jpg`);
  if (existsSync(target) && manifest.images[img.id] && !force) {
    console.log(`skip   ${img.id}`);
    continue;
  }
  try {
    const ii = await commonsInfo(img.commons_title);
    const m = ii.extmetadata ?? {};
    const license = strip(m.LicenseShortName?.value);
    const artist = strip(m.Artist?.value);
    const credit = strip(m.Credit?.value);
    const problems = [];
    if (!ALLOWED.some((re) => re.test(license))) problems.push(`licence "${license}" not allowed`);
    const isPublicDomain = /^(Public domain|CC0)/i.test(license);
    if (/assumed/i.test(artist) || /assumed/i.test(credit)) problems.push("authorship only assumed");
    if (!isPublicDomain && (!artist || /unknown author/i.test(artist))) problems.push("no author for an attribution licence");
    if (isPublicDomain && !artist && !credit) problems.push("public-domain claim without any source");
    if (problems.length) throw new Error(problems.join("; "));

    const res = await politeFetch(ii.thumburl ?? ii.url);
    if (!res.ok) throw new Error(`download ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(target, buf);
    manifest.images[img.id] = {
      hazard_id: img.hazard_id,
      file: `/images/hazards/${img.id}.jpg`,
      commons_title: img.commons_title,
      source_page: ii.descriptionurl,
      original_url: ii.url,
      width: ii.thumbwidth ?? ii.width,
      height: ii.thumbheight ?? ii.height,
      license,
      license_url: strip(m.LicenseUrl?.value) || null,
      artist: artist || null,
      credit: credit || null,
      date: strip(m.DateTimeOriginal?.value) || null,
      modifications: ii.thumburl ? `Resized to ${ii.thumbwidth} px wide` : "None",
      sha256: createHash("sha256").update(buf).digest("hex"),
      retrieved_at: new Date().toISOString(),
    };
    console.log(`ok     ${img.id}  [${license}] ${artist || credit}`);
  } catch (err) {
    failures++;
    delete manifest.images[img.id];
    console.error(`REJECT ${img.id}: ${err.message}`);
  }
}

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`manifest → ${path.relative(root, manifestPath)}`);
process.exit(failures ? 1 : 0);
