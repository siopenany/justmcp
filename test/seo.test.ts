import assert from "node:assert/strict";
import test from "node:test";
import { robotsTxt } from "../src/lib/robots.ts";

test("robots.txt allows crawlers and publishes the sitemap", () => {
  const body = robotsTxt("https://justmcp.openany.si");
  assert.match(body, /User-agent: \*\nAllow: \/\n/);
  for (const agent of ["Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "PerplexityBot", "Google-Extended", "Applebot", "CCBot"]) {
    assert.match(body, new RegExp(`User-agent: ${agent}\\nAllow: /\\n`));
  }
  assert.equal(body.includes("Disallow:"), false);
  assert.match(body, /Sitemap: https:\/\/justmcp\.openany\.si\/sitemap\.xml\n/);
  assert.match(body, /Sitemap: https:\/\/justmcp\.openany\.si\/sitemap-index\.xml\n/);
});
