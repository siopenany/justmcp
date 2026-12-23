import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { ENGLISH_HUB_SKILLS } from "../src/content/english-skills.ts";
import { QUERY_LINKS } from "../src/content/query-links.ts";
import { GUIDES } from "../src/content/guides.ts";
import { siteCollections } from "../src/content/collections.ts";
import { SKILLS } from "../src/data/skills.ts";
import { allListings } from "../src/lib/load.ts";
import { primaryInstallCommand } from "../src/lib/install.ts";
import {
  clientTitle,
  collectionPageTitle,
  serverPageDescription,
  serverPageHeading,
  serverPageLead,
  serverPageTitle,
  skillPageDescription,
  skillPageHeading,
  skillPageLead,
  skillPageTitle,
} from "../src/lib/titles.ts";

const banned = /marketplace|市场/;
const superlative = /\b(first|only|best)\b/i;

const servers = [
  ["outset-ai", "mcp"],
  ["oathbreaker-ai", "oathbreaker"],
  ["codecarversdev", "owlray"],
  ["twelvetake-studios", "reaper-mcp"],
  ["khwanlabs", "khwan-mcp"],
  ["siopenany", "china-company-risk-mcp"],
  ["siopenany", "xiaohongshu-research-mcp"],
  ["smartbear", "smartbear-mcp"],
  ["easydeploy-ai", "easydeploy-ai-mcp"],
  ["razzant", "claudexor"],
] as const;

const skills = [
  "writing-skills",
  "implement",
  "research",
  "accessibility-engineering",
  "writing-plans",
  "firecrawl-build",
  "impeccable",
  "pdf",
] as const;

test("daily Search Console pages keep query-aligned titles, leads, and listing facts", () => {
  const listings = allListings();
  for (const [owner, slug] of servers) {
    const listing = listings.find((item) => item.owner === owner && item.slug === slug);
    assert.ok(listing, `${owner}/${slug}`);
    assert.equal(listing.indexable, true, `${owner}/${slug}`);
    const title = serverPageTitle(owner, slug, listing.name, "en");
    const heading = serverPageHeading(owner, slug, listing.name, listing.summary_en);
    const description = serverPageDescription(owner, slug, "en") || "";
    const lead = serverPageLead({ owner, slug, locale: "en", command: primaryInstallCommand(listing) }) || "";
    assert.ok(title.length <= 60, title);
    assert.match(title, /MCP/);
    assert.match(heading, /MCP/);
    assert.ok(description.length > 0 && description.length <= 155, description);
    assert.equal(lead, description, `${owner}/${slug}`);
    assert.equal(banned.test(`${title} ${heading} ${description}`), false, title);
    assert.equal(superlative.test(`${title} ${heading} ${description}`), false, title);
  }

  for (const slug of skills) {
    const skill = SKILLS.find((item) => item.slug === slug);
    assert.ok(skill, slug);
    const title = skillPageTitle(slug, skill.name, "en");
    const heading = skillPageHeading(slug, skill.name, "en");
    const description = skillPageDescription(slug, skill.summary_en, "en");
    const lead = skillPageLead(slug, "en") || "";
    assert.ok(title.length <= 60, title);
    assert.match(title, /MCP/);
    assert.ok(heading.length > 0, slug);
    assert.ok(description.length <= 155, description);
    assert.equal(lead, description, slug);
    assert.match(description, /not an MCP server|not a PDF MCP server|not a .* MCP server/i);
    assert.equal(banned.test(`${title} ${heading} ${description}`), false, title);
    assert.equal(superlative.test(`${title} ${heading}`), false, title);
    assert.ok(ENGLISH_HUB_SKILLS.includes(slug), slug);
  }

  assert.equal(serverPageTitle("outset-ai", "mcp", "Outset", "en"), "Outset MCP Server: AI-Moderated Studies | JustMCP");
  assert.match(serverPageDescription("khwanlabs", "khwan-mcp", "en") || "", /KHWAN_API_KEY/);
  assert.match(serverPageDescription("siopenany", "xiaohongshu-research-mcp", "en") || "", /without cookies/);
  assert.match(serverPageDescription("easydeploy-ai", "easydeploy-ai-mcp", "en") || "", /EDA_API_KEY/);
  assert.match(skillPageTitle("implement", "Implement", "en"), /Implement Skill/);
  assert.match(skillPageTitle("pdf", "PDF", "en"), /PDF MCP/);
  assert.equal(skillPageHeading("pdf", "PDF", "en"), "PDF skill, not a PDF MCP server");
});

test("Codex, sourcing, and PDF hub copy stay within snippet limits", () => {
  const title = clientTitle("codex", "en", "Codex");
  assert.equal(title, "OpenAI Codex MCP Server Setup: Add MCP | JustMCP");
  assert.ok(title.length <= 60, title);
  const codex = GUIDES.find((guide) => guide.slug === "codex");
  assert.ok(codex);
  assert.equal(codex.title_en, "OpenAI Codex MCP Server Setup");
  assert.ok(codex.lede_en.length <= 155, codex.lede_en);
  assert.match(codex.lede_en, /Add MCP to Codex/);
  const sourcingTitle = collectionPageTitle("sourcing", "Sourcing", "en");
  assert.equal(sourcingTitle, "Sourcing MCP: Taobao, 1688, Amazon, Walmart | JustMCP");
  const sourcing = siteCollections().find((item) => item.slug === "sourcing");
  assert.ok(sourcing);
  assert.ok(sourcing.lede_en.length <= 155, sourcing.lede_en);
  assert.match(sourcing.title_en, /Sourcing MCP servers/);
  const pdf = siteCollections().find((item) => item.slug === "pdf");
  assert.ok(pdf);
  assert.equal(pdf.lead_links?.[0]?.href, "/skills/pdf/");
  const hrefs = QUERY_LINKS.map((item) => item.href);
  for (const href of [
    "/use-with/codex/",
    "/best/sourcing/",
    "/skills/pdf/",
    "/servers/outset-ai/mcp/",
    "/servers/smartbear/smartbear-mcp/",
    "/servers/siopenany/xiaohongshu-research-mcp/",
  ]) {
    assert.ok(hrefs.includes(href), href);
  }
  const guide = readFileSync(new URL("../src/views/Guide.astro", import.meta.url), "utf8");
  assert.match(guide, /OpenAI Codex MCP Server Setup/);
  assert.match(guide, /What is OpenAI Codex MCP Server Setup\?/);
  const detail = readFileSync(new URL("../src/views/Detail.astro", import.meta.url), "utf8");
  assert.match(detail, /What does Outset MCP do\?/);
  assert.match(detail, /Does Xiaohongshu MCP need a cookie\?/);
  const skillView = readFileSync(new URL("../src/views/SkillDetail.astro", import.meta.url), "utf8");
  assert.match(skillView, /Is this a PDF MCP server\?/);
  assert.match(skillView, /skillDetailPath\("en", skill\.slug\)/);
});
