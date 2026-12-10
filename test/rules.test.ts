import assert from "node:assert/strict";
import test from "node:test";
import { classifyGithubResponse } from "../scripts/lib/github.mjs";
import { checkLinks, checkSummary, findDuplicates } from "../scripts/lib/rules.mjs";

test("a GitHub 404 is not a rate limit", () => {
  assert.equal(classifyGithubResponse({ status: 404, remaining: "50", message: "Not Found" }), "not_found");
  assert.equal(classifyGithubResponse({ status: 404, remaining: "0", message: "Not Found" }), "rate_limit");
  assert.equal(
    classifyGithubResponse({ status: 403, remaining: "12", message: "API rate limit exceeded" }),
    "rate_limit",
  );
  assert.equal(classifyGithubResponse({ status: 429, remaining: "40", message: "" }), "rate_limit");
  assert.equal(classifyGithubResponse({ status: 200, remaining: "40", message: "" }), "ok");
  assert.equal(classifyGithubResponse({ status: 502, remaining: "40", message: "Bad gateway" }), "transient");
});

test("summaries reject marketing and URLs", () => {
  assert.equal(checkSummary("Pull ranked keywords for a competitor gap analysis.", "en").length, 0);
  assert.ok(checkSummary("The best SEO tool for rankings.", "en").length > 0);
  assert.ok(checkSummary("Guaranteed keyword growth for your site.", "en").length > 0);
  assert.ok(checkSummary("Read docs at https://example.com for this task.", "en").length > 0);
  assert.ok(checkSummary("最好的关键词工具。", "zh").length > 0);
});

test("spammy and off-site links fail, repository links pass", () => {
  const listing = { repo: "https://github.com/acme/tool", docs_url: "https://docs.example.com/tool" };
  assert.deepEqual(checkLinks({ ...listing, description_en: "See https://github.com/acme/tool" }), []);
  assert.ok(checkLinks({ ...listing, description_en: "Go to https://bit.ly/deal" }).length > 0);
  assert.ok(checkLinks({ ...listing, description_en: "https://shop.example.com/?utm_source=x" }).length > 0);
  assert.ok(checkLinks({ ...listing, summary_en: "Buy via https://amzn.to/abc now please." }).length > 0);
});

test("duplicates are caught on repo, npm, and registry name", () => {
  const base = {
    owner: "acme",
    slug: "one",
    data: {
      repo: "https://github.com/acme/tool",
      subfolder: "packages/one",
      install: { npm: "@acme/one" },
      registry_name: "io.github.acme/one",
    },
  };
  const copy = {
    owner: "acme",
    slug: "two",
    data: {
      repo: "https://github.com/acme/tool",
      subfolder: "packages/one",
      install: { npm: "@acme/one" },
      registry_name: "io.github.acme/one",
    },
  };
  const errors = findDuplicates([base, copy]);
  assert.equal(errors.length, 3);
});
