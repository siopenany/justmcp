import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { ENGLISH_HUB_SKILLS } from "../src/content/english-skills.ts";
import { siteCollections } from "../src/content/collections.ts";
import { comparesFor, MATCH_PAIRS, pairsTouching } from "../src/content/matchups.ts";
import { SKILLS } from "../src/data/skills.ts";
import { allListings } from "../src/lib/load.ts";
import { skillDetailPath } from "../src/lib/paths.ts";
import { alternatesFor, canonicalFor } from "../src/lib/seo.ts";
import { urlEntry } from "../src/lib/sitemap.ts";

function expectPair(path: string, hasZh: boolean) {
  const alts = alternatesFor(path, hasZh);
  const langs = alts.map((item) => item.hreflang);
  assert.deepEqual(langs, hasZh ? ["en", "zh-Hans", "x-default"] : ["en", "x-default"], path);
  const en = alts.find((item) => item.hreflang === "en");
  const fallback = alts.find((item) => item.hreflang === "x-default");
  assert.ok(en && fallback, path);
  assert.equal(en.href, fallback.href, path);
  assert.equal(en.href, canonicalFor("en", path), path);
  assert.equal(en.href.includes("/zh/"), false, path);
  const xml = urlEntry(path, hasZh, "2026-12-16");
  assert.match(xml, new RegExp(`hreflang="en" href="${en.href}"`));
  assert.match(xml, new RegExp(`hreflang="x-default" href="${en.href}"`));
  if (!hasZh) {
    assert.equal(xml.includes("zh-Hans"), false, path);
    assert.equal(xml.split("<loc>").length - 1, 1, path);
    return;
  }
  const zh = alts.find((item) => item.hreflang === "zh-Hans");
  assert.ok(zh, path);
  assert.equal(zh.href, canonicalFor("zh", path), path);
  assert.match(zh.href, /\/zh\//, path);
  assert.match(xml, new RegExp(`hreflang="zh-Hans" href="${zh.href}"`));
  assert.equal(xml.split("<loc>").length - 1, 2, path);
  const zhAlts = alternatesFor(zh.href.replace("https://justmcp.openany.si", ""), true);
  assert.equal(zhAlts.find((item) => item.hreflang === "en")?.href, en.href, path);
}

test("server, skill, and best pages emit reciprocal hreflang", () => {
  for (const server of allListings()) {
    expectPair(`/servers/${server.owner}/${server.slug}/`, server.hasZh);
  }
  for (const skill of SKILLS) {
    expectPair(`/skills/${skill.slug}/`, Boolean(skill.summary_zh));
  }
  for (const collection of siteCollections()) {
    expectPair(`/best/${collection.slug}/`, true);
  }
});

test("english hubs link english skill urls for the query pages", () => {
  const component = readFileSync(new URL("../src/components/EnglishSkills.astro", import.meta.url), "utf8");
  const skillsPage = readFileSync(new URL("../src/views/Skills.astro", import.meta.url), "utf8");
  assert.match(component, /ENGLISH_HUB_SKILLS/);
  assert.match(component, /skillDetailPath\("en"/);
  assert.doesNotMatch(component, /skillDetailPath\(locale/);
  assert.match(skillsPage, /ExploreMore/);
  assert.match(skillsPage, /skills/);
  for (const slug of ["stripe-docs", "expo-native-ui", "spec-driven-development", "docx", "frameworks-on-cloudflare", "cloudflare-one", "pdf", "writing-skills", "implement", "research", "accessibility-engineering", "writing-plans", "firecrawl-build", "impeccable"]) {
    assert.ok(ENGLISH_HUB_SKILLS.includes(slug), slug);
    const href = skillDetailPath("en", slug);
    assert.equal(href, `/skills/${slug}/`);
    assert.equal(SKILLS.some((skill) => skill.slug === slug), true, slug);
  }
});

test("each compare page is linked from both servers and from a best or alternatives surface", () => {
  const detail = readFileSync(new URL("../src/views/Detail.astro", import.meta.url), "utf8");
  const collection = readFileSync(new URL("../src/views/Collection.astro", import.meta.url), "utf8");
  const alternatives = readFileSync(new URL("../src/views/Alternatives.astro", import.meta.url), "utf8");
  assert.match(detail, /Compare \$\{name\} with/);
  assert.match(collection, /pairsTouching/);
  assert.match(alternatives, /Side-by-side comparisons/);
  for (const pair of MATCH_PAIRS) {
    assert.ok(comparesFor(pair.left).some((item) => item.slug === pair.slug), pair.slug);
    assert.ok(comparesFor(pair.right).some((item) => item.slug === pair.slug), pair.slug);
  }
  const web = siteCollections().find((page) => page.slug === "web-search");
  assert.ok(web);
  assert.match(web.lede_en, /web search MCP servers/i);
  assert.match(web.title_en, /Web search MCP servers/);
  const touched = pairsTouching(web.members.map((member) => member.id)).map((pair) => pair.slug);
  assert.ok(touched.includes("exa-vs-brave-search"), touched.join(","));
  assert.ok(touched.includes("firecrawl-vs-tavily"), touched.join(","));
});
