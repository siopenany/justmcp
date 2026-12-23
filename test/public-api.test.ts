import assert from "node:assert/strict";
import test from "node:test";
import { handlePublicApi } from "../src/lib/public-api-http.ts";
import {
  categoriesIndex,
  compactServer,
  publicServer,
  serversIndex,
  skillsIndex,
} from "../src/lib/public-api.ts";
import { allListings } from "../src/lib/load.ts";
import { workerRoute } from "../src/lib/worker-route.ts";

test("compact server index exposes the public lookup fields", () => {
  const index = serversIndex();
  assert.ok(index.servers.length > 10);
  const sample = index.servers.find((item) => item.id === "siopenany/competitor-seo-research-mcp");
  assert.ok(sample);
  for (const key of ["id", "name", "summary", "category", "tags", "transport", "install", "repo", "url"] as const) {
    assert.ok(sample[key], key);
  }
  assert.equal(sample.url, "https://justmcp.openany.si/servers/siopenany/competitor-seo-research-mcp/");
  const blob = JSON.stringify(index);
  assert.equal(blob.includes("OPENANY_API_KEY") && blob.includes("secret-value"), false);
});

test("full listing JSON stays on public fields", () => {
  const listing = allListings().find((item) => item.owner === "siopenany" && item.slug === "competitor-seo-research-mcp");
  assert.ok(listing);
  const full = publicServer(listing);
  assert.equal(full.id, "siopenany/competitor-seo-research-mcp");
  assert.equal(typeof (full.install as { snippet: string }).snippet, "string");
  const env = (full.install as { env: { name: string; secret: boolean }[] }).env;
  assert.ok(env.some((item) => item.name === "OPENANY_API_KEY" && item.secret));
  assert.equal(JSON.stringify(full).includes("Bearer "), false);
  const compact = compactServer(listing);
  assert.equal(compact.category, listing.categories[0]);
});

test("skills and categories indexes are public lists", () => {
  const skills = skillsIndex();
  const categories = categoriesIndex();
  assert.ok(skills.skills.length > 5);
  assert.ok(skills.skills[0].slug);
  assert.ok(skills.skills[0].url.startsWith("https://justmcp.openany.si/skills/"));
  assert.ok(categories.categories.length >= 5);
  assert.ok(categories.categories[0].slug);
  assert.ok(categories.categories[0].url.includes("/category/"));
});

test("worker routes docs and JSON through the public API handler", () => {
  assert.equal(workerRoute("/api"), "public-api");
  assert.equal(workerRoute("/api/"), "public-api");
  assert.equal(workerRoute("/api/v1/servers.json"), "public-api");
  assert.equal(workerRoute("/api/v1/servers/siopenany/competitor-seo-research-mcp.json"), "public-api");
  assert.equal(workerRoute("/api/views"), "views");
  assert.equal(workerRoute("/api/unknown"), "api");
});

test("JSON API responses carry CORS headers", async () => {
  const env = {
    ASSETS: {
      fetch: async (request: Request) => {
        const url = new URL(request.url);
        if (url.pathname === "/api/v1/servers.json") {
          return new Response('{"servers":[]}\n', { headers: { "content-type": "application/json; charset=utf-8" } });
        }
        if (url.pathname === "/api/" || url.pathname === "/api") {
          return new Response("<html>docs</html>", { headers: { "content-type": "text/html; charset=utf-8" } });
        }
        return new Response("missing", { status: 404 });
      },
    },
  };
  const options = await handlePublicApi(new Request("https://justmcp.openany.si/api/v1/servers.json", { method: "OPTIONS" }), env);
  assert.equal(options.status, 204);
  assert.equal(options.headers.get("access-control-allow-origin"), "*");
  const json = await handlePublicApi(new Request("https://justmcp.openany.si/api/v1/servers.json"), env);
  assert.equal(json.status, 200);
  assert.equal(json.headers.get("access-control-allow-origin"), "*");
  assert.match(json.headers.get("content-type") || "", /json/);
  const missing = await handlePublicApi(new Request("https://justmcp.openany.si/api/v1/servers/nope/missing.json"), env);
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get("access-control-allow-origin"), "*");
  const docs = await handlePublicApi(new Request("https://justmcp.openany.si/api/"), env);
  assert.equal(docs.status, 200);
  assert.match(await docs.text(), /docs/);
});
