import assert from "node:assert/strict";
import test from "node:test";
import { extractReadmeFacts } from "../scripts/lib/readme-extract.mjs";
import {
  detailUseCasesFromListing,
  hasInstallSnippet,
  listingUseCases,
  passesIndexGate,
  pickAlternatives,
  scoreListing,
  similarityScore,
} from "../src/lib/page-gate.ts";
import { allListings } from "../src/lib/load.ts";
import { qualityTier } from "../src/lib/quality.ts";

function listing(partial: Record<string, unknown> = {}) {
  return {
    owner: "acme",
    slug: "one",
    summary_en: "Return package metadata for a dependency check.",
    tasks: ["dependency check"],
    categories: ["developer-tools"],
    install: { npm: "example-mcp" },
    tools: [{ name: "lookup", description: "Look up a package." }],
    ...partial,
  };
}

test("README parser reads tool names and use-case bullets", () => {
  const facts = extractReadmeFacts(`
# Demo

## Tools
- \`search_docs\`: Find a publisher document.
- fetch_page: Extract one URL.

## Use cases
- Look up API docs while coding
- Compare two vendor guides
`);
  assert.equal(facts.tools[0]?.name, "search_docs");
  assert.match(facts.tools[0]?.description || "", /publisher document/);
  assert.equal(facts.tools[1]?.name, "fetch_page");
  assert.deepEqual(facts.useCases, ["Look up API docs while coding", "Compare two vendor guides"]);
});

test("quality gate needs summary, install, tools or use cases, and 3 alternatives", () => {
  const complete = listing();
  assert.equal(passesIndexGate(complete, 3), true);
  assert.equal(scoreListing(complete, 3).pass, true);
  assert.equal(passesIndexGate(listing({ summary_en: "Too short" }), 3), false);
  assert.equal(passesIndexGate(listing({ install: {} }), 3), false);
  assert.equal(hasInstallSnippet(listing({ install: { url: "https://example.com/mcp" } })), true);
  assert.equal(passesIndexGate(listing({ tools: [], tasks: [], example_prompts: [] }), 3), false);
  assert.equal(passesIndexGate(listing({ tools: [], tasks: ["keyword research"] }), 3), true);
  assert.equal(
    passesIndexGate(listing({ thin: true, tools: [], tasks: ["reference lookup"], readme_excerpt: "" }), 3),
    false,
  );
  assert.equal(
    passesIndexGate(
      listing({
        thin: true,
        tools: [],
        tasks: ["reference lookup"],
        readme_excerpt: "## Use cases\n- Find a publisher document for a coding task",
      }),
      3,
    ),
    true,
  );
  assert.equal(passesIndexGate(complete, 2), false);
  assert.equal(scoreListing(listing({ status: "deprecated" }), 5).pass, false);
});

test("canned registry prompts are not treated as use cases", () => {
  const uses = listingUseCases(
    listing({
      tasks: [],
      tools: [],
      example_prompts: [
        "Use Demo for this task and cite the repository with the answer.",
        "Name the package or remote URL this page lists for Demo before calling it.",
      ],
    }),
  );
  assert.deepEqual(uses, []);
});

test("alternatives prefer shared tasks and skip the current listing", () => {
  const catalog = [
    listing({ slug: "one", tasks: ["dependency check"], summary_en: "Return package metadata for a dependency check." }),
    listing({ slug: "two", tasks: ["dependency check"], summary_en: "Look up a package for a dependency check." }),
    listing({
      slug: "three",
      categories: ["productivity"],
      tasks: ["calendar"],
      summary_en: "Schedule a meeting on a calendar.",
    }),
    listing({ slug: "four", tasks: ["dependency check"], summary_en: "Read package metadata for a dependency check." }),
    listing({ slug: "five", status: "deprecated", tasks: ["dependency check"] }),
  ];
  const alts = pickAlternatives(catalog[0], catalog, 5);
  assert.equal(alts[0]?.slug === "two" || alts[0]?.slug === "four", true);
  assert.equal(alts[1]?.slug === "two" || alts[1]?.slug === "four", true);
  assert.equal(alts.some((item) => item.slug === "five"), false);
  assert.ok(alts.some((item) => item.slug === "two"));
  assert.ok(alts.some((item) => item.slug === "four"));
  assert.ok(similarityScore(catalog[0], catalog[1]) > similarityScore(catalog[0], catalog[2]));
});

test("detail use cases drop a lone project name and keep tool or README facts", () => {
  const uses = detailUseCasesFromListing(
    listing({
      name: "Demo",
      slug: "demo",
      tasks: ["demo"],
      tools: [
        { name: "search_docs", description: "Find a publisher document." },
        { name: "get_tool_info", description: "Read current parameters." },
      ],
      readme_excerpt: "## Use cases\n- Look up API docs while coding\n- Demo\n",
      example_prompts: [],
    }),
  );
  assert.ok(uses.length >= 2 && uses.length <= 6, uses.join(" | "));
  assert.equal(uses.some((item) => item.toLowerCase() === "demo"), false);
  assert.ok(uses.some((item) => /publisher document|API docs/i.test(item)));
});

test("live indexability does not flip noindex pages, and indexable pages stay unless the gate fails", () => {
  const listings = allListings();
  const thin = listings.find((item) => item.thin && item.status !== "deprecated");
  assert.ok(thin);
  assert.equal(thin?.indexable, false);
  const current = listings.filter((item) => qualityTier(item) !== "L0");
  assert.ok(current.length > 0);
  for (const item of current) {
    if (item.gate?.pass) assert.equal(item.indexable, true, `${item.owner}/${item.slug}`);
    else assert.equal(item.indexable, false, `${item.owner}/${item.slug}`);
  }
});
