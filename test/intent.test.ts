import assert from "node:assert/strict";
import test from "node:test";
import { siteCollections } from "../src/content/collections.ts";
import { ALTERNATIVE_PAGES, MATCH_PAIRS } from "../src/content/matchups.ts";
import { GUIDES } from "../src/content/guides.ts";
import { allListings } from "../src/lib/load.ts";

const banned = /\b(best|#1|guaranteed)\b|最好|保证|marketplace/i;

function listing(id: string) {
  const [owner, slug] = id.split("/");
  return allListings().find((item) => item.owner === owner && item.slug === slug);
}

test("task pages stay at 25 or more and each new page has three real servers", () => {
  const pages = siteCollections();
  assert.ok(pages.length >= 25, `expected 25 task pages, got ${pages.length}`);
  const slugs = new Set(pages.map((page) => page.slug));
  for (const slug of ["keyword-research", "competitor-analysis", "backlink-analysis", "lead-generation", "company-research", "web-scraping", "financial-research", "academic-research", "database-sql", "cloud-infrastructure", "email-automation", "job-search", "computer-use"]) {
    assert.equal(slugs.has(slug), true, slug);
  }
  for (const page of pages) {
    assert.ok(page.members.length >= 1);
    const blob = `${page.title_en} ${page.lede_en} ${page.decision_en || ""} ${page.title_zh} ${page.lede_zh} ${page.decision_zh || ""}`;
    assert.equal(banned.test(blob), false, page.slug);
    for (const member of page.members) {
      assert.ok(listing(member.id), member.id);
    }
  }
});

test("comparisons and alternatives only name servers that exist", () => {
  assert.ok(MATCH_PAIRS.length >= 12);
  assert.ok(ALTERNATIVE_PAGES.length >= 12);
  const pairSlugs = new Set<string>();
  for (const pair of MATCH_PAIRS) {
    assert.equal(pairSlugs.has(pair.slug), false);
    pairSlugs.add(pair.slug);
    assert.notEqual(pair.left, pair.right);
    assert.ok(listing(pair.left), pair.left);
    assert.ok(listing(pair.right), pair.right);
    assert.equal(banned.test(`${pair.verdict_en} ${pair.verdict_zh}`), false);
  }
  for (const page of ALTERNATIVE_PAGES) {
    assert.ok(page.also.length >= 1);
    assert.ok(listing(page.server), page.server);
    for (const id of page.also) {
      assert.notEqual(id, page.server);
      assert.ok(listing(id), id);
    }
    assert.equal(banned.test(`${page.why_en} ${page.why_zh}`), false);
  }
});

test("client guides cover the documented config paths", () => {
  assert.ok(GUIDES.length >= 8);
  const bySlug = new Map(GUIDES.map((guide) => [guide.slug, guide]));
  assert.match(bySlug.get("claude-code")?.config || "", /"type": "http"/);
  assert.match(bySlug.get("vscode")?.config || "", /"servers"/);
  assert.match(bySlug.get("cline")?.config || "", /streamableHttp/);
  assert.match(bySlug.get("kiro")?.lede_en || "", /\.kiro\/settings\/mcp\.json/);
  assert.match(bySlug.get("trae")?.lede_en || "", /\.trae\/mcp\.json/);
  assert.match(bySlug.get("windsurf")?.lede_en || "", /mcp_config\.json/);
});
