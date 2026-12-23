import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  ARCHIVE_INDEX_MIN,
  archiveIndexable,
  catalogNewEntries,
  FEED_CAP,
  feedEntries,
  isoIdFromSlug,
  newAtomFeed,
  newPageEntries,
  newPageIndexable,
  newPageWindow,
  weekArchive,
  weekArchives,
  weekSlug,
} from "../src/lib/new-archive.ts";
import { GET as enFeed } from "../src/pages/feed.xml.ts";
import { GET as zhFeed } from "../src/pages/zh/feed.xml.ts";
import { sitemapGroups } from "../src/lib/sitemap-build.ts";

test("the new page window is the latest 7 UTC days", () => {
  assert.deepEqual(newPageWindow("2026-12-23"), { start: "2026-12-17", end: "2026-12-23" });
  const entries = newPageEntries("2026-12-23");
  assert.ok(entries.length > 0);
  for (const entry of entries) {
    assert.ok(entry.added >= "2026-12-17" && entry.added <= "2026-12-23", entry.id);
  }
  const older = catalogNewEntries("2026-12-23").filter((entry) => entry.added < "2026-12-17");
  assert.ok(older.length > 0);
});

test("weekly archive slugs use YYYY-wNN and keep ISO bounds", () => {
  assert.equal(weekSlug("2026-W52"), "2026-w52");
  assert.equal(isoIdFromSlug("2026-w52"), "2026-W52");
  assert.equal(isoIdFromSlug("2026-W52"), undefined);
  const archives = weekArchives("2026-12-23");
  assert.ok(archives.length > 0);
  for (const archive of archives) {
    assert.match(archive.slug, /^\d{4}-w\d{2}$/);
    assert.equal(archive.id, isoIdFromSlug(archive.slug));
    for (const entry of archive.entries) {
      assert.ok(entry.added >= archive.start && entry.added <= archive.end, `${archive.slug} ${entry.id}`);
    }
  }
  assert.ok(weekArchive("2026-w52", "2026-12-23"));
});

test("/new/ is indexable and held archives stay noindex", () => {
  assert.equal(newPageIndexable(), true);
  assert.equal(ARCHIVE_INDEX_MIN, 3);
  const small = weekArchives("2026-12-23").find((archive) => archive.entries.length < 3);
  if (small) assert.equal(archiveIndexable(small), false);
  for (const archive of weekArchives("2026-12-23")) {
    if (archive.entries.length < 3) assert.equal(archiveIndexable(archive), false, archive.slug);
    else assert.equal(archiveIndexable(archive), false, archive.slug);
  }
  const groups = sitemapGroups("2026-12-23");
  const blob = [...groups.core, ...groups.servers, ...groups.skills, ...groups.guides].join("\n");
  assert.match(blob, /https:\/\/justmcp\.openany\.si\/new\//);
  assert.doesNotMatch(blob, /https:\/\/justmcp\.openany\.si\/new\/\d{4}-w\d{2}\//);
  const later = JSON.parse(readFileSync(new URL("../data/index-later.json", import.meta.url), "utf8"));
  assert.ok(Array.isArray(later.pages));
  assert.ok(later.pages.length > 0);
  for (const archive of weekArchives("2026-12-23")) {
    const row = later.pages.find((item: { path?: string }) => item.path === `/new/${archive.slug}/`);
    assert.ok(row, archive.slug);
    assert.equal(row.hold, true, archive.slug);
  }
  const view = readFileSync(new URL("../src/views/New.astro", import.meta.url), "utf8");
  assert.match(view, /New this week/);
  assert.match(view, /href=\{feedHref\}/);
});

test("English and Chinese feeds list the latest 50 added listings", async () => {
  const en = await enFeed({} as never);
  const zh = await zhFeed({} as never);
  const enXml = await en.text();
  const zhXml = await zh.text();
  assert.equal(enXml, newAtomFeed("en"));
  assert.equal(zhXml, newAtomFeed("zh"));
  assert.match(enXml, /https:\/\/justmcp\.openany\.si\/feed\.xml/);
  assert.match(zhXml, /https:\/\/justmcp\.openany\.si\/zh\/feed\.xml/);
  assert.match(zhXml, /JustMCP 新收录/);
  const enCount = [...enXml.matchAll(/<entry>/g)].length;
  assert.equal(enCount, Math.min(FEED_CAP, feedEntries().length));
  assert.ok(enCount > 0 && enCount <= FEED_CAP);
  assert.equal(/marketplace/i.test(enXml + zhXml), false);
});
