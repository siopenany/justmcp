import assert from "node:assert/strict";
import test from "node:test";
import { buildMcpCatalog } from "../scripts/lib/mcp-catalog.mjs";
import { handleMcp, type McpCatalog } from "../src/lib/mcp/server.ts";

const catalog: McpCatalog = {
  servers: [
    {
      id: "acme/seo",
      name: "Acme SEO",
      summary: "Pull ranked keywords and backlink summaries.",
      categories: ["seo-keywords"],
      tasks: ["keyword research"],
      transport: "stdio",
      auth: "secret",
      url: "https://justmcp.openany.si/servers/acme/seo/",
      tools: [{ name: "get_ranked_keywords", description: "Ranked keywords for a domain." }],
      limits: ["Does not publish pages."],
      install: { npm: "@acme/seo", command: "npx", args: ["-y", "@acme/seo"], env: [{ name: "ACME_KEY", secret: true }] },
    },
    {
      id: "acme/pages",
      name: "Page audit",
      summary: "Inspect one page.",
      categories: ["seo-keywords"],
      tasks: ["keyword research"],
      transport: "streamable-http",
      auth: "none",
      url: "https://justmcp.openany.si/servers/acme/pages/",
      tools: [{ name: "audit_page", description: "Read one page." }],
      limits: [],
      install: { url: "https://example.com/mcp" },
    },
    {
      id: "other/mail",
      name: "Mail check",
      summary: "Check an email address.",
      categories: ["leads-companies-jobs"],
      tasks: ["email verification"],
      transport: "stdio",
      auth: "none",
      url: "https://justmcp.openany.si/servers/other/mail/",
      tools: [],
      limits: [],
      install: { command: "mail-check", args: [] },
    },
  ],
  skills: [
    {
      slug: "react-email",
      name: "React Email",
      summary: "Build HTML email templates as React components.",
      category: "development",
      repo: "https://github.com/resend/resend-skills",
      license: "MIT",
      url: "https://justmcp.openany.si/skills/react-email/",
    },
  ],
};

async function rpc(method: string, params?: unknown, id: number | null = 1) {
  const body = params === undefined ? { jsonrpc: "2.0", id, method } : { jsonrpc: "2.0", id, method, params };
  const response = await handleMcp(
    new Request("https://justmcp.openany.si/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    }),
    catalog,
  );
  const json = response.status === 202 ? null : await response.json();
  return { status: response.status, json, cors: response.headers.get("access-control-allow-origin") };
}

function toolText(json: { result?: { content?: { text: string }[]; isError?: boolean } }) {
  return JSON.parse(json.result!.content![0].text);
}

test("initialize, ping, notifications, and tools/list", async () => {
  const init = await rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "0" } });
  assert.equal(init.status, 200);
  assert.equal(init.json.result.protocolVersion, "2025-03-26");
  assert.equal(init.json.result.serverInfo.name, "JustMCP");
  assert.equal(init.cors, "*");
  const ping = await rpc("ping");
  assert.deepEqual(ping.json.result, {});
  const note = await handleMcp(
    new Request("https://justmcp.openany.si/mcp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    }),
    catalog,
  );
  assert.equal(note.status, 202);
  const list = await rpc("tools/list");
  const names = list.json.result.tools.map((tool: { name: string }) => tool.name);
  assert.deepEqual(names, ["search_mcp_servers", "get_mcp_server", "search_mcp", "get_mcp", "compare_mcp", "find_alternatives", "get_install_config", "search_skills"]);
  const options = await handleMcp(new Request("https://justmcp.openany.si/mcp", { method: "OPTIONS" }), catalog);
  assert.equal(options.status, 204);
  const info = await handleMcp(new Request("https://justmcp.openany.si/mcp"), catalog);
  const described = await info.json();
  assert.equal(described.endpoint, "https://justmcp.openany.si/mcp");
  assert.equal(described.read_only, true);
});

test("directory lookup tools return compact structured results", async () => {
  const agentSearch = toolText((await rpc("tools/call", { name: "search_mcp_servers", arguments: { query: "keyword research", category: "seo-keywords", limit: 8 } })).json);
  const seo = agentSearch.results.find((item: { id: string }) => item.id === "acme/seo");
  assert.ok(seo);
  assert.equal(seo.name, "Acme SEO");
  assert.equal(seo.url, "https://justmcp.openany.si/servers/acme/seo/");
  assert.equal(typeof seo.install, "string");
  assert.ok(seo.summary);
  assert.equal(agentSearch.results.some((item: { id: string }) => item.id === "other/mail"), false);
  const oneById = toolText((await rpc("tools/call", { name: "get_mcp_server", arguments: { id: "acme/seo" } })).json);
  assert.equal(oneById.id, "acme/seo");
  const search = toolText((await rpc("tools/call", { name: "search_mcp", arguments: { query: "keyword research", limit: 8 } })).json);
    assert.equal(search.results.some((item: { id: string }) => item.id === "acme/seo"), true);
    assert.equal(search.results[0].verification.checked, false);
  assert.equal(search.results.some((item: { id: string }) => item.id === "other/mail"), false);
  assert.ok(JSON.stringify(search).length < 4000);
  const one = toolText((await rpc("tools/call", { name: "get_mcp", arguments: { slug: "acme/seo" } })).json);
  assert.equal(one.tools[0].name, "get_ranked_keywords");
  assert.equal(one.verification.checked, false);
  assert.equal(one.verification.function_tested, null);
  assert.deepEqual(one.install.env, [{ name: "ACME_KEY", secret: true }]);
  const compared = toolText((await rpc("tools/call", { name: "compare_mcp", arguments: { slugs: ["acme/seo", "pages"] } })).json);
  assert.deepEqual(compared.columns, ["acme/seo", "acme/pages"]);
  const alts = toolText((await rpc("tools/call", { name: "find_alternatives", arguments: { slug: "acme/seo", limit: 5 } })).json);
  assert.equal(alts.results[0].id, "acme/pages");
  const install = toolText((await rpc("tools/call", { name: "get_install_config", arguments: { slug: "seo", client: "cursor" } })).json);
  assert.equal(install.config.mcpServers.seo.command, "npx");
  assert.equal(install.config.mcpServers.seo.env.ACME_KEY, "");
  const skills = toolText((await rpc("tools/call", { name: "search_skills", arguments: { query: "react email", category: "development" } })).json);
  assert.equal(skills.results[0].slug, "react-email");
});

test("bad JSON and unknown methods fail cleanly", async () => {
  const bad = await handleMcp(
    new Request("https://justmcp.openany.si/mcp", { method: "POST", body: "{" }),
    catalog,
  );
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).error.code, -32700);
  const missing = await rpc("tools/nope");
  assert.equal(missing.json.error.code, -32601);
});

test("a live catalog search stays a few KB", () => {
  const live = buildMcpCatalog();
  assert.ok(live.servers.length > 100);
  assert.ok(live.skills.length > 20);
  return handleMcp(
    new Request("https://justmcp.openany.si/mcp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 7,
        method: "tools/call",
        params: { name: "search_mcp", arguments: { query: "keyword research", limit: 8 } },
      }),
    }),
    live,
  ).then(async (response) => {
    const json = await response.json();
    const text = json.result.content[0].text as string;
    assert.ok(text.length < 6000, `search payload was ${text.length} bytes`);
    assert.equal(json.result.isError, false);
    const parsed = JSON.parse(text);
    assert.ok(parsed.count >= 1 && parsed.count <= 8);
    assert.equal(typeof parsed.results[0].verification.checked, "boolean");
    assert.equal(parsed.results[0].verification.function_tested === true, false);
  });
});
