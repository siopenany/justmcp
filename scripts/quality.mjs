#!/usr/bin/env node
/**
 * Score server pages for the index gate and optionally refresh data/index-later.json.
 *
 *   node --experimental-strip-types scripts/quality.mjs
 *   node --experimental-strip-types scripts/quality.mjs --write-later
 *   node --experimental-strip-types scripts/quality.mjs --json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { qualityTier } from "../src/lib/quality.ts";
import { listingKey, pickAlternatives, scoreListing } from "../src/lib/page-gate.ts";
import { weekArchives } from "../src/lib/new-archive.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WRITE = process.argv.includes("--write-later");
const JSON_OUT = process.argv.includes("--json");

function loadListings() {
  const items = [];
  const root = path.join(ROOT, "servers");
  if (fs.existsSync(root)) {
    for (const owner of fs.readdirSync(root)) {
      const dir = path.join(root, owner);
      if (!fs.statSync(dir).isDirectory()) continue;
      for (const file of fs.readdirSync(dir)) {
        if (!file.endsWith(".json")) continue;
        const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
        items.push({ ...data, owner, slug: file.replace(/\.json$/, "") });
      }
    }
  }
  const importedPath = path.join(ROOT, "src/data/imported-servers.json");
  if (fs.existsSync(importedPath)) {
    const seen = new Set(items.map((item) => listingKey(item)));
    for (const data of JSON.parse(fs.readFileSync(importedPath, "utf8"))) {
      if (!data.owner || !data.slug || seen.has(listingKey(data))) continue;
      items.push(data);
    }
  }
  return items;
}

function currentlyIndexable(listing) {
  return qualityTier(listing) !== "L0";
}

function installKind(listing) {
  if (listing.install?.npm) return "npm";
  if (listing.install?.pypi) return "pypi";
  if (listing.install?.docker) return "docker";
  if (listing.install?.url) return "url";
  if (listing.install?.command) return "command";
  return "";
}

const listings = loadListings().filter((item) => item.status !== "deprecated");
const scored = listings.map((listing) => {
  const alternatives = pickAlternatives(listing, listings, 5);
  const gate = scoreListing(listing, alternatives.length);
  return {
    listing,
    gate,
    indexableNow: currentlyIndexable(listing),
  };
});

const passing = scored.filter((row) => row.gate.pass);
const noindexPassing = scored
  .filter((row) => row.gate.pass && !row.indexableNow)
  .sort((a, b) => b.gate.score - a.gate.score || listingKey(a.listing).localeCompare(listingKey(b.listing)));
const indexableFailing = scored.filter((row) => row.indexableNow && !row.gate.pass);

const report = {
  listings: scored.length,
  passing: passing.length,
  currentlyIndexable: scored.filter((row) => row.indexableNow).length,
  currentlyIndexableFailingGate: indexableFailing.length,
  noindexWouldPass: noindexPassing.length,
  failingIndexable: indexableFailing.map((row) => ({
    id: listingKey(row.listing),
    reasons: row.gate.reasons,
  })),
};

if (WRITE) {
  const laterPath = path.join(ROOT, "data/index-later.json");
  const existing = fs.existsSync(laterPath)
    ? JSON.parse(fs.readFileSync(laterPath, "utf8"))
    : { listings: [] };
  const previous = Array.isArray(existing.listings) ? existing.listings : [];
  const byId = new Map();
  for (const row of previous) {
    if (row?.id) byId.set(row.id, row);
  }
  for (const row of noindexPassing) {
    const id = listingKey(row.listing);
    if (byId.has(id)) continue;
    byId.set(id, {
      id,
      repo: row.listing.repo,
      install: installKind(row.listing),
      summary_en: row.listing.summary_en,
      score: row.gate.score,
    });
  }
  const existingIds = new Set(previous.map((row) => row.id).filter(Boolean));
  const kept = previous.filter((row) => row?.id && listings.some((item) => listingKey(item) === row.id));
  const added = [...byId.values()]
    .filter((row) => !existingIds.has(row.id) && listings.some((item) => listingKey(item) === row.id))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || String(a.id).localeCompare(String(b.id)));
  const merged = [...kept, ...added];
  const ranked = merged.map((row, index) => ({ ...row, rank: index + 1 }));
  const previousPages = Array.isArray(existing.pages) ? existing.pages : [];
  const pageByPath = new Map();
  for (const row of previousPages) {
    if (row?.path) pageByPath.set(row.path, row);
  }
  for (const archive of weekArchives()) {
    const pathName = `/new/${archive.slug}/`;
    if (pageByPath.has(pathName)) continue;
    pageByPath.set(pathName, {
      path: pathName,
      zh: `/zh/new/${archive.slug}/`,
      week: archive.slug,
      hold: true,
    });
  }
  const next = {
    note:
      existing.note ||
      "Noindex listings that pass the detail-page quality gate. Flip about 25 per day. This file does not change live indexability.",
    listings: ranked,
    pages: [...pageByPath.values()],
  };
  fs.writeFileSync(laterPath, `${JSON.stringify(next, null, 2)}\n`);
  report.wroteIndexLater = ranked.length;
  report.wroteArchivePages = next.pages.length;
}

if (JSON_OUT) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(
    `Quality gate: ${report.passing}/${report.listings} pages pass. ${report.noindexWouldPass} noindex pages would pass. ${report.currentlyIndexableFailingGate} currently indexable pages fail.`,
  );
  if (report.wroteIndexLater != null) console.log(`Wrote data/index-later.json (${report.wroteIndexLater} candidates).`);
}

export { report };
