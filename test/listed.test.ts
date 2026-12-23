import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CLAIM_TEMPLATE,
  LISTED_BADGE_ALT,
  LISTED_BADGE_PATH,
  claimIssueUrl,
  listedHtml,
  listedMarkdown,
  serverListingId,
  skillListingId,
  snippetId,
} from "../src/lib/listed.ts";

test("listed badge snippets point at the canonical listing and the site SVG", () => {
  const url = "https://justmcp.openany.si/servers/tavily-ai/tavily-mcp/";
  const markdown = listedMarkdown(url);
  const html = listedHtml(url);
  assert.equal(LISTED_BADGE_PATH, "/badge.svg");
  assert.match(markdown, /Listed on JustMCP/);
  assert.match(markdown, /https:\/\/justmcp\.openany\.si\/badge\.svg/);
  assert.match(markdown, /https:\/\/justmcp\.openany\.si\/servers\/tavily-ai\/tavily-mcp\//);
  assert.match(html, /<a href="https:\/\/justmcp\.openany\.si\/servers\/tavily-ai\/tavily-mcp\/">/);
  assert.match(html, /src="https:\/\/justmcp\.openany\.si\/badge\.svg"/);
  assert.match(html, new RegExp(`alt="${LISTED_BADGE_ALT}"`));
  assert.doesNotMatch(markdown + html, /marketplace|市场|\bbest\b|#1|最好|第一|唯一/i);
});

test("claim issue URLs prefill the listing id and page URL", () => {
  const href = claimIssueUrl(serverListingId("tavily-ai", "tavily-mcp"), "https://justmcp.openany.si/servers/tavily-ai/tavily-mcp/");
  const parsed = new URL(href);
  assert.equal(parsed.origin + parsed.pathname, "https://github.com/siopenany/justmcp/issues/new");
  assert.equal(parsed.searchParams.get("template"), CLAIM_TEMPLATE);
  assert.equal(parsed.searchParams.get("listing"), "tavily-ai/tavily-mcp");
  assert.equal(parsed.searchParams.get("url"), "https://justmcp.openany.si/servers/tavily-ai/tavily-mcp/");
  assert.equal(parsed.searchParams.get("title"), "Claim listing: tavily-ai/tavily-mcp");
  assert.equal(skillListingId("pdf"), "skills/pdf");
  assert.equal(snippetId("listed-md", "tavily-ai/tavily-mcp"), "listed-md-tavily-ai-tavily-mcp");
});

test("the claim issue template and generic badge file exist", () => {
  const template = readFileSync(".github/ISSUE_TEMPLATE/claim-listing.yml", "utf8");
  assert.match(template, /id: listing/);
  assert.match(template, /id: url/);
  assert.match(template, /Claim this listing/);
  assert.doesNotMatch(template, /marketplace|市场/);
  const svg = readFileSync("public/badge.svg", "utf8");
  assert.match(svg, /Listed on JustMCP/);
  assert.match(svg, /#145ec1/);
  const block = readFileSync("src/components/ListedOn.astro", "utf8");
  assert.match(block, /Add badge/);
  assert.match(block, /listedMarkdown/);
  assert.match(block, /listedHtml/);
});
