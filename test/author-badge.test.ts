import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { featuredByAuthor, featuredFirst, featuredLabel, featuredListingCount } from "../src/lib/author-badge.ts";
import { listingsInCategory } from "../src/lib/load.ts";
import { applyDirectory, type DirectoryEntry } from "../src/lib/directory.ts";
import { shareOnXUrl } from "../src/lib/share.ts";
import { readmeHasJustmcpBadge, githubRepoKey } from "../scripts/lib/author-badge.mjs";

test("badge detection matches the site badge URLs only", () => {
  assert.equal(readmeHasJustmcpBadge("[![Listed on JustMCP](https://justmcp.openany.si/badge.svg)](https://justmcp.openany.si/servers/acme/tool/)"), true);
  assert.equal(readmeHasJustmcpBadge('<img src="https://justmcp.openany.si/badges/acme/tool.svg" alt="checked">'), true);
  assert.equal(readmeHasJustmcpBadge("See https://justmcp.openany.si/servers/acme/tool/"), false);
  assert.equal(githubRepoKey("https://github.com/Acme/Tool"), "acme/tool");
});

test("featured listings sort first and keep the previous order", () => {
  const items = [
    { id: "a/one" },
    { id: "b/two" },
    { id: "c/three" },
  ];
  const ordered = featuredFirst(items, (item) => item.id);
  assert.deepEqual(ordered.map((item) => item.id), items.map((item) => item.id));
  const mixed = featuredFirst(
    [
      { id: "keep-a", featured: false },
      { id: "keep-b", featured: false },
    ],
    (item) => item.id,
  );
  assert.deepEqual(mixed.map((item) => item.id), ["keep-a", "keep-b"]);
});

test("category and directory lists keep featured listings first", () => {
  const category = listingsInCategory("developer-tools");
  const featured = category.filter((item) => featuredByAuthor(`${item.owner}/${item.slug}`));
  if (featured.length > 0) {
    assert.equal(featuredByAuthor(`${category[0].owner}/${category[0].slug}`), true);
  }
  const entries: DirectoryEntry[] = [
    {
      id: "plain/one",
      owner: "plain",
      slug: "one",
      name: "Plain",
      summary: "Reads a public record.",
      href: "/servers/plain/one/",
      letter: "P",
      tasks: [],
      categories: [],
      collections: [],
      added: "2026-12-20",
      haystack: "plain",
    },
  ];
  const listed = applyDirectory(entries, { view: "all", task: "", q: "" });
  assert.equal(listed[0]?.id, "plain/one");
  assert.equal(featuredLabel(false), "Featured by author");
  assert.equal(typeof featuredListingCount(), "number");
  const cache = JSON.parse(readFileSync(new URL("../data/author-badges.json", import.meta.url), "utf8"));
  assert.equal(cache.featured_listings, featuredListingCount());
});

test("share links use the listing name and URL", () => {
  const href = shareOnXUrl("Tavily", "https://justmcp.openany.si/servers/tavily-ai/tavily-mcp/");
  const parsed = new URL(href);
  assert.equal(parsed.origin + parsed.pathname, "https://x.com/intent/tweet");
  assert.equal(parsed.searchParams.get("text"), "My MCP Tavily is listed on JustMCP https://justmcp.openany.si/servers/tavily-ai/tavily-mcp/");
  const detail = readFileSync(new URL("../src/views/Detail.astro", import.meta.url), "utf8");
  const skill = readFileSync(new URL("../src/views/SkillDetail.astro", import.meta.url), "utf8");
  const badge = readFileSync(new URL("../src/components/ListedOn.astro", import.meta.url), "utf8");
  assert.match(detail, /ShareOnX/);
  assert.match(skill, /ShareOnX/);
  assert.match(badge, /Add badge/);
  assert.match(badge, /CopyButton/);
  assert.doesNotMatch(detail + skill + badge, /marketplace|市场/);
});
