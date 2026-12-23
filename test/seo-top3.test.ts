import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { directoryPageCount } from "../src/lib/directory-data.ts";
import { allListings } from "../src/lib/load.ts";
import { sitemapGroups } from "../src/lib/sitemap-build.ts";
import { serverPageDescription, serverPageTitle } from "../src/lib/titles.ts";

test("the Stack Overflow listing is marked unofficial and says so in the title", () => {
  const listing = allListings().find((item) => item.owner === "siopenany" && item.slug === "stackoverflow-question-research-mcp");
  assert.ok(listing);
  assert.equal(listing.publisher, "unofficial");
  const title = serverPageTitle("siopenany", "stackoverflow-question-research-mcp", listing.name, "en");
  assert.match(title, /^Stack Overflow MCP Server:/);
  assert.match(title, /Unofficial/);
  assert.match(title, /Tag Search/);
  const description = serverPageDescription("siopenany", "stackoverflow-question-research-mcp", "en") || "";
  assert.match(description, /Unofficial/);
  assert.match(description, /OpenAny/);
  assert.match(description, /siopenany/);
  const zhTitle = serverPageTitle("siopenany", "stackoverflow-question-research-mcp", listing.name_zh || listing.name, "zh");
  assert.match(zhTitle, /Stack Overflow MCP/);
  assert.match(zhTitle, /非官方/);
  const detail = fs.readFileSync("src/views/Detail.astro", "utf8");
  assert.match(detail, /Not published by Stack Overflow\./);
  assert.match(detail, /非 Stack Overflow 官方发布。/);
  assert.match(detail, /https:\/\/mcp\.stackoverflow\.com/);
  assert.match(detail, /metaDescription\(queryDescription \|\| answer\)/);
});

test("all-server pages are paginated and listed in the sitemap", () => {
  const pages = directoryPageCount("en");
  assert.ok(pages >= 2);
  const groups = sitemapGroups("2026-12-22");
  const core = groups.core.join("\n");
  assert.match(core, /https:\/\/justmcp\.openany\.si\/all\//);
  assert.match(core, /https:\/\/justmcp\.openany\.si\/all\/page\/2\//);
  assert.match(core, /https:\/\/justmcp\.openany\.si\/zh\/all\/page\/2\//);
  assert.equal(fs.existsSync("src/pages/all/page/[page].astro"), true);
  assert.equal(fs.existsSync("src/pages/zh/all/page/[page].astro"), true);
  const home = fs.readFileSync("src/views/Home.astro", "utf8");
  assert.doesNotMatch(home, /id="home-directory"/);
  assert.match(home, /View all servers/);
  assert.match(home, /QueryLinks/);
  const all = fs.readFileSync("src/views/Home.astro", "utf8");
  assert.match(all, /QueryLinks/);
  assert.match(home, /directoryJsonPath/);
});
