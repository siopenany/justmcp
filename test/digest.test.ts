import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SKILLS } from "../src/data/skills.ts";
import {
  DIGEST_FORCE_NOINDEX,
  digestEntries,
  digestIndexable,
  FIRST_WEEK,
  isoWeekId,
  issueIndexable,
  issueSentence,
  issuesForSitemap,
  weekBounds,
  weeklyIssues,
  type DigestEntry,
  type WeeklyIssue,
} from "../src/lib/digest.ts";
import {
  ATOM_CONTENT_TYPE,
  FEED_CAP,
  feedEntries,
  newAtomFeed,
} from "../src/lib/new-archive.ts";
import { allListings } from "../src/lib/load.ts";
import { sitemapGroups } from "../src/lib/sitemap-build.ts";
import { GET } from "../src/pages/feeds/new.xml.ts";

const banned = /marketplace|市场|\bfirst\b|\bonly\b|\bstar|\brating\b|called|最好|第一|唯一/i;

function entry(partial: Pick<DigestEntry, "kind" | "added" | "status"> & Partial<DigestEntry>): DigestEntry {
  return {
    id: partial.id || `${partial.kind}-${partial.added}-${partial.status}`,
    name: partial.name || "Example",
    nameZh: partial.nameZh || "示例",
    summary: partial.summary || "Reads a public record.",
    summaryZh: partial.summaryZh || "读取一条公开记录。",
    path: partial.path || "/servers/acme/example/",
    hasZh: partial.hasZh ?? true,
    verified: partial.verified,
    badgePath: partial.badgePath,
    ...partial,
  };
}

function issue(entries: DigestEntry[], id = "2026-W51"): WeeklyIssue {
  return { id, start: "2026-12-14", end: "2026-12-20", lastmod: "2026-12-16", entries };
}

test("ISO weeks match the Monday-Sunday bounds from 2026-W50", () => {
  assert.equal(isoWeekId("2026-12-07"), "2026-W50");
  assert.equal(isoWeekId("2026-12-13"), "2026-W50");
  assert.equal(isoWeekId("2026-12-14"), "2026-W51");
  assert.equal(isoWeekId("2026-12-16"), "2026-W51");
  assert.equal(isoWeekId("2026-01-01"), "2026-W01");
  assert.equal(isoWeekId("2025-12-29"), "2026-W01");
  assert.equal(isoWeekId("not-a-day"), undefined);
  assert.deepEqual(weekBounds("2026-W50"), { start: "2026-12-07", end: "2026-12-13" });
  assert.deepEqual(weekBounds("2026-W51"), { start: "2026-12-14", end: "2026-12-20" });
  assert.deepEqual(weekBounds("2026-W01"), { start: "2025-12-29", end: "2026-01-04" });
});

test("an issue with fewer than 8 entries is noindex and absent from the sitemap", () => {
  assert.equal(issueIndexable(0, false), false);
  assert.equal(issueIndexable(7, false), false);
  assert.equal(issueIndexable(8, false), true);
  assert.equal(digestIndexable(false), true);
  const kept = issuesForSitemap(
    [
      { id: "2026-W50", count: 7, lastmod: "2026-12-13" },
      { id: "2026-W51", count: 8, lastmod: "2026-12-16" },
    ],
    false,
  );
  assert.deepEqual(kept.map((item) => item.id), ["2026-W51"]);
  const view = readFileSync(new URL("../src/views/Weekly.astro", import.meta.url), "utf8");
  assert.match(view, /indexable=\{issue \? issueIndexable\(issue\.entries\.length\) : digestIndexable\(\)\}/);
  const base = readFileSync(new URL("../src/layouts/Base.astro", import.meta.url), "utf8");
  assert.match(base, /indexable \? "index, follow" : "noindex, follow"/);
  assert.equal(weeklyIssues("2026-12-16").some((item) => item.id < FIRST_WEEK), false);
});

test("DIGEST_FORCE_NOINDEX keeps weekly digest pages out of the index and the sitemaps", () => {
  assert.equal(DIGEST_FORCE_NOINDEX, true);
  assert.equal(digestIndexable(), false);
  assert.equal(issueIndexable(0), false);
  assert.equal(issueIndexable(8), false);
  assert.equal(issueIndexable(100), false);
  assert.deepEqual(issuesForSitemap([{ id: "2026-W51", count: 94, lastmod: "2026-12-16" }]), []);

  const groups = sitemapGroups("2026-12-16");
  const blob = [...groups.core, ...groups.servers, ...groups.skills, ...groups.guides].join("\n");
  assert.match(blob, /justmcp\.openany\.si\/new\//);
  assert.match(blob, /justmcp\.openany\.si\/zh\/new\//);
  assert.doesNotMatch(blob, /justmcp\.openany\.si\/weekly\//);
  assert.doesNotMatch(blob, /justmcp\.openany\.si\/zh\/weekly\//);
  assert.doesNotMatch(blob, /\/feeds\/new\.xml/);
  assert.doesNotMatch(blob, /\/feed\.xml/);
  for (const item of weeklyIssues("2026-12-16")) {
    assert.equal(blob.includes(`/weekly/${item.id}/`), false, item.id);
  }
});

test("digest and feed leave out thin, noindex, and deprecated listings", () => {
  const ids = new Set(digestEntries("2026-12-16").map((item) => item.id));
  const thin = allListings().filter((server) => server.thin);
  const hidden = allListings().filter((server) => !server.indexable || server.status === "deprecated");
  assert.ok(thin.length > 0);
  assert.ok(hidden.length > 0);
  for (const server of [...thin, ...hidden]) {
    assert.equal(ids.has(`${server.owner}/${server.slug}`), false, `${server.owner}/${server.slug}`);
  }
  const quietSkills = SKILLS.filter((skill) => skill.indexable === false);
  assert.ok(quietSkills.length > 0);
  for (const skill of quietSkills) assert.equal(ids.has(skill.slug), false, skill.slug);
});

test("the weekly sentence is one factual line from the entries", () => {
  const plain = issue([
    entry({ kind: "server", added: "2026-12-15", status: "unverified", id: "s1" }),
    entry({ kind: "skill", added: "2026-12-16", status: "unverified", id: "k1" }),
  ]);
  assert.equal(plain && issueSentence(plain, false), "2026-W51 added 1 server and 1 skill, and no install check is dated this week.");
  assert.equal(issueSentence(plain, true), "2026-W51 新增 1 个服务器和 1 个技能，本周没有安装核对日期。");

  const checked = issue(
    [
      entry({ kind: "server", added: "2026-12-10", status: "install", verified: "2026-12-13", id: "a" }),
      entry({ kind: "server", added: "2026-12-11", status: "install-and-connection", verified: "2026-12-13", id: "b" }),
      entry({ kind: "skill", added: "2026-12-12", status: "unverified", id: "c" }),
    ],
    "2026-W50",
  );
  assert.equal(
    issueSentence(checked, false),
    "2026-W50 added 2 servers and 1 skill, and install checks dated this week cover 2 servers, 1 of them with a connection check as well.",
  );
  for (const item of weeklyIssues("2026-12-16")) {
    for (const locale of [false, true]) {
      const sentence = issueSentence(item, locale);
      assert.equal(sentence.endsWith(locale ? "。" : "."), true, sentence);
      assert.equal(banned.test(sentence), false, sentence);
      assert.equal(sentence.split(/[.。]/).filter(Boolean).length, 1, sentence);
    }
  }
});

test("the Atom feed is valid and capped", async () => {
  const response = GET({} as never);
  assert.equal(response.headers.get("content-type"), ATOM_CONTENT_TYPE);
  const xml = await response.text();
  assert.equal(xml, newAtomFeed("en"));
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/);
  assert.match(xml, /<author><name>JustMCP<\/name><\/author>/);
  assert.match(xml, /<link rel="self" type="application\/atom\+xml" href="https:\/\/justmcp\.openany\.si\/feed\.xml"\/>/);
  assert.match(xml, /<link rel="alternate" type="text\/html" href="https:\/\/justmcp\.openany\.si\/new\/"\/>/);
  assert.equal(xml.includes("<html"), false);
  assert.equal(/marketplace/i.test(xml), false);
  const stripped = xml.replace(/&(?:amp|lt|gt|quot|apos);/g, "");
  assert.equal(stripped.includes("&"), false);
  assert.equal(wellFormed(xml), true);

  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((match) => match[1] || "");
  const pool = feedEntries();
  assert.equal(entries.length, Math.min(FEED_CAP, pool.length));
  assert.ok(entries.length <= FEED_CAP);
  assert.ok(entries.length > 0);
  const ids = entries.map((block) => {
    assert.match(block || "", /<title>[^<]+<\/title>/);
    assert.match(block || "", /<updated>\d{4}-\d{2}-\d{2}T00:00:00Z<\/updated>/);
    assert.match(block || "", /<link rel="alternate" type="text\/html" href="https:\/\/justmcp\.openany\.si\/[^"]+"\/>/);
    const id = (block || "").match(/<id>([^<]+)<\/id>/)?.[1];
    assert.ok(id);
    return id;
  });
  assert.equal(new Set(ids).size, ids.length);
  const allowed = new Set(feedEntries().map((item) => `https://justmcp.openany.si${item.path}`));
  for (const id of ids) assert.equal(allowed.has(id || ""), true, id);
  const home = readFileSync(new URL("../src/views/Home.astro", import.meta.url), "utf8");
  const page = readFileSync(new URL("../src/views/New.astro", import.meta.url), "utf8");
  const base = readFileSync(new URL("../src/layouts/Base.astro", import.meta.url), "utf8");
  assert.match(home, /feed=\{variant === "home"/);
  assert.match(page, /feed=\{\{ href: absolute\(feedHref\)/);
  assert.match(base, /rel="alternate" type="application\/atom\+xml"/);
  assert.match(readFileSync(new URL("../scripts/postbuild.mjs", import.meta.url), "utf8"), /application\/atom\+xml/);
});

function wellFormed(xml: string): boolean {
  const body = xml.replace(/<\?xml[^?]*\?>/, "");
  const stack: string[] = [];
  const tags = body.matchAll(/<\/?([A-Za-z0-9:-]+)([^>]*)>/g);
  for (const tag of tags) {
    const name = tag[1] || "";
    const raw = tag[0] || "";
    const rest = tag[2] || "";
    if (raw.startsWith("</")) {
      if (stack.pop() !== name) return false;
    } else if (!rest.trimEnd().endsWith("/")) {
      stack.push(name);
    }
  }
  return stack.length === 0;
}
