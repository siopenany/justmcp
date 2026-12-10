import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { compareServers, sortByAdded, sortServers } from "../src/lib/rank.ts";
import { qualityTier } from "../src/lib/quality.ts";

const rankSource = fs.readFileSync(path.join(import.meta.dirname, "../src/lib/rank.ts"), "utf8");
const qualitySource = fs.readFileSync(path.join(import.meta.dirname, "../src/lib/quality.ts"), "utf8");

test("ranking and quality source never read first_party", () => {
  assert.equal(/\bfirst_party\b/.test(rankSource), false);
  assert.equal(/\bfirst_party\b/.test(qualitySource), false);
});

function listing(partial: Record<string, unknown>) {
  return {
    owner: "acme",
    slug: "one",
    summary_en: "Read public package metadata for a dependency check.",
    tasks: ["dependency check"],
    categories: ["developer-tools"],
    install: { npm: "example" },
    tools: [{ name: "lookup" }],
    example_prompts: ["Check this package."],
    added: "2026-12-01",
    ...partial,
  };
}

test("flipping first_party does not change order", () => {
  const items = [
    listing({ slug: "thin", thin: true, tools: [], example_prompts: [], owner: "other" }),
    listing({ slug: "full", owner: "siopenany", first_party: true, faq: [{ q: "Q", a: "A" }] }),
    listing({ slug: "mid", tools: [], example_prompts: [], first_party: false, added: "2026-12-09" }),
    listing({ slug: "mid-older", tools: [], example_prompts: [], first_party: true, added: "2026-11-01" }),
  ];
  const before = sortServers(items).map((item) => item.slug);
  const flipped = sortServers(
    items.map((item) => ({ ...item, first_party: !item.first_party })),
  ).map((item) => item.slug);
  assert.deepEqual(flipped, before);
  assert.deepEqual(before[0], "full");
  assert.equal(
    compareServers(items[1], items[2]),
    compareServers({ ...items[1], first_party: false }, { ...items[2], first_party: true }),
  );
});

test("recent order uses the listed date only", () => {
  const items = [
    listing({ slug: "older", added: "2026-01-01", first_party: true, thin: true, tools: [], example_prompts: [] }),
    listing({ slug: "newer", added: "2026-12-01", first_party: false }),
  ];
  assert.deepEqual(sortByAdded(items).map((item) => item.slug), ["newer", "older"]);
  assert.deepEqual(
    sortByAdded(items.map((item) => ({ ...item, first_party: !item.first_party }))).map((item) => item.slug),
    ["newer", "older"],
  );
});

test("thin imports stay L0 even with the required fields filled", () => {
  assert.equal(qualityTier(listing({ thin: true })), "L0");
  assert.equal(qualityTier(listing({})), "L2");
  assert.equal(qualityTier(listing({ tools: [], example_prompts: [] })), "L1");
});
