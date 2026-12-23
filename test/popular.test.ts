import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { allListings } from "../src/lib/load.ts";
import { serverPath } from "../src/lib/paths.ts";
import {
  POPULAR_MCP_IDS,
  POPULAR_MCP_LIMIT,
  pickPopularListings,
  popularCards,
  popularListings,
} from "../src/lib/popular.ts";

test("popular picks keep curated order and skip missing or noindex listings", () => {
  const listings = [
    { owner: "supabase", slug: "mcp", indexable: true },
    { owner: "modelcontextprotocol", slug: "fetch", indexable: true },
    { owner: "github", slug: "github-mcp-server", indexable: false },
    { owner: "microsoft", slug: "playwright-mcp", indexable: true, status: "deprecated" },
    { owner: "modelcontextprotocol", slug: "filesystem", indexable: true },
    { owner: "firecrawl", slug: "firecrawl-mcp-server", indexable: true },
    { owner: "tavily-ai", slug: "tavily-mcp", indexable: true },
  ];
  const picked = pickPopularListings(listings).map((item) => `${item.owner}/${item.slug}`);
  assert.deepEqual(picked, [
    "modelcontextprotocol/fetch",
    "supabase/mcp",
    "modelcontextprotocol/filesystem",
    "firecrawl/firecrawl-mcp-server",
    "tavily-ai/tavily-mcp",
  ]);
});

test("homepage popular servers are indexable listings from the curated set", () => {
  const picked = popularListings();
  assert.equal(picked.length, POPULAR_MCP_LIMIT);
  const ids = picked.map((item) => `${item.owner}/${item.slug}`);
  assert.deepEqual(ids, [...POPULAR_MCP_IDS].slice(0, POPULAR_MCP_LIMIT));
  for (const item of picked) {
    assert.equal(item.indexable, true, `${item.owner}/${item.slug}`);
    assert.notEqual(item.status, "deprecated");
    const listing = allListings().find((row) => row.owner === item.owner && row.slug === item.slug);
    assert.ok(listing);
  }
});

test("popular cards link to locale detail pages when a Chinese page exists", () => {
  const en = popularCards("en");
  const zh = popularCards("zh");
  assert.equal(en.length, POPULAR_MCP_LIMIT);
  assert.equal(zh.length, POPULAR_MCP_LIMIT);
  for (const [index, card] of zh.entries()) {
    const listing = allListings().find((item) => item.owner === card.owner && item.slug === card.slug);
    assert.ok(listing);
    assert.equal(card.href, serverPath(listing.hasZh ? "zh" : "en", listing));
    assert.equal(en[index]?.href, serverPath("en", listing));
    assert.ok(card.name);
    assert.ok(card.summary);
  }
});

test("home pages drop the submit banner copy and categories heading", () => {
  const home = readFileSync(new URL("../src/views/Home.astro", import.meta.url), "utf8");
  const layout = readFileSync(new URL("../src/layouts/Base.astro", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8");
  assert.doesNotMatch(home, /home-submit"/);
  assert.doesNotMatch(home, /home-submit-heading/);
  assert.doesNotMatch(home, /A merged listing gets a task-focused page/);
  assert.doesNotMatch(home, /合并后会有按任务整理的页面/);
  assert.doesNotMatch(home, /Browse servers by the work they do/);
  assert.doesNotMatch(home, /按服务器能完成的工作浏览/);
  assert.match(home, /home-submit-cta/);
  assert.match(home, /Submit your MCP/);
  assert.match(home, /提交你的 MCP/);
  assert.match(home, /Popular MCPs/);
  assert.match(home, /热门 MCP/);
  assert.match(home, /View all →/);
  assert.match(home, /popularCards/);
  assert.match(home, /class="home-categories"/);
  assert.match(layout, /header-cta-plus/);
  assert.match(layout, /footer-submit/);
  assert.match(css, /\.header-cta \{[\s\S]*padding: 10px 18px;/);
  assert.match(css, /\.header-cta \{[\s\S]*font-size: 15px;/);
  assert.match(css, /\.header-cta \{[\s\S]*font-weight: 600;/);
  assert.match(css, /\.home-submit-cta \{[\s\S]*padding: 12px 22px;/);
  assert.match(css, /\.home-submit-cta \{[\s\S]*font-size: 16px;/);
  assert.match(css, /\.home-submit-cta \{[\s\S]*font-weight: 600;/);
  assert.match(css, /\.popular-grid \{[\s\S]*repeat\(3, minmax\(0, 1fr\)\)/);
});
