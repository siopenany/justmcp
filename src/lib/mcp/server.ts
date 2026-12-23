import { matchByText, prepareQuery, textStems, tokenHits } from "../search-text.ts";

export interface CatalogServer {
  id: string;
  name: string;
  name_zh?: string;
  summary: string;
  summary_zh?: string;
  categories: string[];
  tasks: string[];
  transport: string;
  auth: string;
  url: string;
  install_snippet?: string;
  added?: string;
  tools: { name: string; description: string }[];
  limits: string[];
  install: {
    npm?: string;
    pypi?: string;
    docker?: string;
    url?: string;
    command?: string;
    args?: string[];
    env?: { name: string; secret?: boolean }[];
  };
  verification?: {
    checked: boolean;
    install_verified: boolean | null;
    connection_verified: boolean | null;
    tools_discovered: boolean | null;
    tools_count: number | null;
    tool_names?: string[];
    function_tested: boolean | null;
    last_verified: string | null;
  };
}

export interface CatalogSkill {
  slug: string;
  name: string;
  summary: string;
  summary_zh?: string;
  category: string;
  repo: string;
  license: string;
  url: string;
  added?: string;
}

export interface McpCatalog {
  servers: CatalogServer[];
  skills: CatalogSkill[];
}

const PROTOCOL = "2025-03-26";

export const TOOLS = [
  {
    name: "search_mcp_servers",
    description: "Search JustMCP for MCP servers. Returns name, summary, install snippet, and URL.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to match against the name, task, or summary." },
        category: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
      required: ["query"],
    },
  },
  {
    name: "get_mcp_server",
    description: "Read one MCP server by id (owner/name) or by a unique slug.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    name: "search_mcp",
    description: "Search JustMCP for MCP servers. Returns a short list, not the whole catalog.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to match against the name, task, or summary." },
        category: { type: "string" },
        auth: { type: "string", enum: ["none", "secret"] },
        transport: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
      required: ["query"],
    },
  },
  {
    name: "get_mcp",
    description: "Read one MCP server by slug or owner/slug.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string" } },
      required: ["slug"],
    },
  },
  {
    name: "compare_mcp",
    description: "Compare two to five MCP servers side by side.",
    inputSchema: {
      type: "object",
      properties: { slugs: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 5 } },
      required: ["slugs"],
    },
  },
  {
    name: "find_alternatives",
    description: "Find other MCP servers that share a task or a server's tasks.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string" },
        task: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
    },
  },
  {
    name: "get_install_config",
    description: "Return a client install snippet for one MCP server. Secret values are left blank.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string" },
        client: { type: "string", enum: ["claude-code", "cursor", "codex", "generic"] },
      },
      required: ["slug"],
    },
  },
  {
    name: "search_skills",
    description: "Search JustMCP agent skills. Returns a short list.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        category: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
      required: ["query"],
    },
  },
];

function limitOf(value: unknown, fallback = 8): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(1, Math.min(20, Math.trunc(number)));
}

function hay(parts: Array<string | undefined>): string {
  return parts.filter(Boolean).join(" ").toLowerCase();
}

function serverText(server: CatalogServer): string {
  return hay([server.id, server.name, server.name_zh, server.summary, server.summary_zh, ...server.tasks, ...server.categories]);
}

function skillText(skill: CatalogSkill): string {
  return hay([skill.slug, skill.name, skill.summary, skill.summary_zh, skill.category, skill.repo]);
}

function rankServers(pool: CatalogServer[], query: string): CatalogServer[] {
  const prepared = prepareQuery(query);
  if (prepared.tokens.length === 0) return pool;
  return pool
    .map((server) => {
      const hits = tokenHits(textStems(serverText(server)), prepared.tokens);
      const nameHits = tokenHits(textStems(hay([server.id, server.name, server.name_zh])), prepared.tokens);
      const taskHits = tokenHits(textStems(hay(server.tasks)), prepared.tokens);
      return { server, hits, score: nameHits * 5 + taskHits * 3 + hits };
    })
    .filter((row) => row.hits > 0)
    .sort((a, b) => b.score - a.score || b.hits - a.hits || a.server.id.localeCompare(b.server.id))
    .map((row) => row.server);
}

function installSnippet(server: CatalogServer): string {
  if (server.install_snippet) return server.install_snippet;
  if (server.install.command) return [server.install.command, ...(server.install.args || [])].join(" ");
  if (server.install.npm) return `npx -y ${server.install.npm}`;
  if (server.install.pypi) return `uvx ${server.install.pypi}`;
  if (server.install.docker) return `docker run -i --rm ${server.install.docker}`;
  if (server.install.url) return server.install.url;
  return "";
}

function searchHit(server: CatalogServer) {
  return {
    id: server.id,
    name: server.name,
    summary: server.summary,
    install: installSnippet(server),
    url: server.url,
    category: server.categories[0] || "",
    transport: server.transport,
  };
}

function findServer(catalog: McpCatalog, slug: string): CatalogServer | CatalogServer[] | undefined {
  const key = slug.trim().toLowerCase();
  const exact = catalog.servers.find((item) => item.id.toLowerCase() === key);
  if (exact) return exact;
  const matches = catalog.servers.filter((item) => item.id.split("/")[1]?.toLowerCase() === key);
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) return matches;
  return undefined;
}

const UNCHECKED = {
  checked: false,
  install_verified: null,
  connection_verified: null,
  tools_discovered: null,
  tools_count: null,
  function_tested: null,
  last_verified: null,
};

function card(server: CatalogServer) {
  return {
    id: server.id,
    name: server.name,
    summary: server.summary,
    categories: server.categories,
    tasks: server.tasks,
    transport: server.transport,
    auth: server.auth,
    url: server.url,
    verification: server.verification ?? UNCHECKED,
  };
}

function serverEntry(server: CatalogServer) {
  const slug = server.id.split("/")[1] || server.id;
  const entry: Record<string, unknown> = {};
  if (server.install.url && server.transport !== "stdio") entry.url = server.install.url;
  else if (server.install.command) {
    entry.command = server.install.command;
    entry.args = server.install.args || [];
  } else if (server.install.npm) {
    entry.command = "npx";
    entry.args = ["-y", server.install.npm];
  } else if (server.install.pypi) {
    entry.command = "uvx";
    entry.args = [server.install.pypi];
  } else if (server.install.docker) {
    entry.command = "docker";
    entry.args = ["run", "-i", "--rm", server.install.docker];
  }
  if (server.install.env?.length) {
    entry.env = Object.fromEntries(server.install.env.map((item) => [item.name, ""]));
  }
  return { slug, entry };
}

export function callTool(catalog: McpCatalog, name: string, args: Record<string, unknown>) {
  if (name === "search_mcp_servers" || name === "search_mcp") {
    const query = String(args.query || "").trim();
    if (!query) return { isError: true, message: "query is required" };
    const category = String(args.category || "");
    const auth = String(args.auth || "");
    const transport = String(args.transport || "");
    const limit = limitOf(args.limit);
    const pool = catalog.servers
      .filter((server) => !category || server.categories.includes(category))
      .filter((server) => name === "search_mcp_servers" || !auth || server.auth === auth)
      .filter((server) => name === "search_mcp_servers" || !transport || server.transport === transport);
    const ranked = rankServers(pool, query).slice(0, limit);
    const hits = name === "search_mcp_servers" ? ranked.map(searchHit) : ranked.map(card);
    return { results: hits, count: hits.length };
  }
  if (name === "get_mcp_server" || name === "get_mcp") {
    const found = findServer(catalog, String(args.id || args.slug || ""));
    if (!found) return { isError: true, message: "No server matched that id." };
    if (Array.isArray(found)) return { isError: true, message: "Slug is shared. Pass owner/name.", matches: found.map((item) => item.id) };
    return { ...found, install_snippet: installSnippet(found), verification: found.verification ?? UNCHECKED };
  }
  if (name === "compare_mcp") {
    const slugs = Array.isArray(args.slugs) ? args.slugs.map((item) => String(item)) : [];
    if (slugs.length < 2 || slugs.length > 5) return { isError: true, message: "slugs must contain 2 to 5 ids." };
    const rows = [];
    const missing = [];
    for (const slug of slugs) {
      const found = findServer(catalog, slug);
      if (!found || Array.isArray(found)) missing.push(slug);
      else rows.push(found);
    }
    if (missing.length) return { isError: true, message: `Unknown slug: ${missing.join(", ")}` };
    return {
      columns: rows.map((server) => server.id),
      rows: ["name", "summary", "transport", "auth", "categories", "tasks", "tools", "limits", "url"].map((field) => ({
        field,
        values: rows.map((server) => {
          if (field === "tools") return server.tools.map((tool) => tool.name);
          return server[field as keyof CatalogServer];
        }),
      })),
    };
  }
  if (name === "find_alternatives") {
    const slug = String(args.slug || "").trim();
    const task = String(args.task || "").trim();
    if (!slug && !task) return { isError: true, message: "Pass slug or task." };
    const limit = limitOf(args.limit);
    const base = slug ? findServer(catalog, slug) : undefined;
    if (slug && !base) return { isError: true, message: "No server matched that slug." };
    if (slug && Array.isArray(base)) return { isError: true, message: "Slug is shared. Pass owner/slug.", matches: base.map((item) => item.id) };
    const tasks = new Set(base && !Array.isArray(base) ? base.tasks.map((item) => item.toLowerCase()) : []);
    const categories = new Set(base && !Array.isArray(base) ? base.categories : []);
    const needle = task.toLowerCase();
    const ranked = catalog.servers
      .filter((server) => !base || Array.isArray(base) || server.id !== base.id)
      .map((server) => {
        const sharedTasks = server.tasks.filter((item) => tasks.has(item.toLowerCase())).length;
        const sharedCategories = server.categories.filter((item) => categories.has(item)).length;
        const taskHit = needle && hay([server.summary, ...server.tasks, ...server.categories]).includes(needle) ? 2 : 0;
        return { server, score: sharedTasks * 3 + sharedCategories * 2 + taskHit };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.server.id.localeCompare(b.server.id))
      .slice(0, limit)
      .map((item) => card(item.server));
    return { results: ranked, count: ranked.length };
  }
  if (name === "get_install_config") {
    const found = findServer(catalog, String(args.slug || ""));
    if (!found) return { isError: true, message: "No server matched that slug." };
    if (Array.isArray(found)) return { isError: true, message: "Slug is shared. Pass owner/slug.", matches: found.map((item) => item.id) };
    const client = String(args.client || "generic");
    if (!["claude-code", "cursor", "codex", "generic"].includes(client)) return { isError: true, message: "Unknown client." };
    const { slug, entry } = serverEntry(found);
    if (!entry.command && !entry.url) return { isError: true, message: "This listing has no install command or URL." };
    const config = { mcpServers: { [slug]: entry } };
    const command = entry.command ? [entry.command, ...(entry.args as string[] | undefined || [])].join(" ") : "";
    const cli = client === "codex" && command
      ? `codex mcp add ${slug} -- ${command}`
      : client === "claude-code" && command
        ? `claude mcp add --transport stdio ${slug} -- ${command}`
        : "";
    return {
      client,
      config,
      cli: cli || undefined,
      note: "Secret values are blank. Fill them in the client, not in chat.",
      url: found.url,
    };
  }
  if (name === "search_skills") {
    const query = String(args.query || "").trim();
    if (!query) return { isError: true, message: "query is required" };
    const category = String(args.category || "");
    const limit = limitOf(args.limit);
    const pool = catalog.skills.filter((skill) => !category || skill.category === category);
    const hits = matchByText(pool, skillText, query).items
      .slice(0, limit)
      .map((skill) => ({
        slug: skill.slug,
        name: skill.name,
        summary: skill.summary,
        category: skill.category,
        license: skill.license,
        url: skill.url,
      }));
    return { results: hits, count: hits.length };
  }
  return { isError: true, message: `Unknown tool: ${name}` };
}

interface Rpc {
  jsonrpc?: string;
  id?: number | string | null;
  method?: string;
  params?: { name?: string; arguments?: Record<string, unknown>; protocolVersion?: string };
}

function error(id: number | string | null, code: number, message: string) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

function result(id: number | string | null, value: unknown) {
  return { jsonrpc: "2.0", id, result: value };
}

export function handleRpc(catalog: McpCatalog, message: Rpc): { status: number; body: unknown | null } {
  if (!message || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return { status: 400, body: error(message?.id ?? null, -32600, "Invalid request") };
  }
  const id = message.id ?? null;
  const notify = message.id === undefined;
  if (message.method === "notifications/initialized") return { status: 202, body: null };
  if (notify) return { status: 202, body: null };
  if (message.method === "initialize") {
    return {
      status: 200,
      body: result(id, {
        protocolVersion: message.params?.protocolVersion === "2024-11-05" ? "2024-11-05" : PROTOCOL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "JustMCP", version: "1.0.0" },
      }),
    };
  }
  if (message.method === "ping") return { status: 200, body: result(id, {}) };
  if (message.method === "tools/list") return { status: 200, body: result(id, { tools: TOOLS }) };
  if (message.method === "tools/call") {
    const name = message.params?.name || "";
    const args = message.params?.arguments || {};
    if (!TOOLS.some((tool) => tool.name === name)) {
      return { status: 200, body: result(id, { content: [{ type: "text", text: `Unknown tool: ${name}` }], isError: true }) };
    }
    const value = callTool(catalog, name, args);
    const isError = Boolean((value as { isError?: boolean }).isError);
    return {
      status: 200,
      body: result(id, { content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: value, isError }),
    };
  }
  return { status: 200, body: error(id, -32601, `Method not found: ${message.method}`) };
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-session-id, mcp-protocol-version",
  "access-control-max-age": "86400",
};

export function handleMcp(request: Request, catalog: McpCatalog): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method === "GET") {
    const body = {
      name: "JustMCP",
      transport: "streamable-http",
      endpoint: "https://justmcp.openany.si/mcp",
      read_only: true,
      post: "Send JSON-RPC 2.0 to this URL. Methods: initialize, notifications/initialized, ping, tools/list, tools/call.",
      tools: TOOLS.map((tool) => tool.name),
      api: "https://justmcp.openany.si/api/",
    };
    return Response.json(body, { headers: { ...CORS, allow: "GET, POST, OPTIONS" } });
  }
  if (request.method !== "POST") {
    return Response.json(error(null, -32600, "Use POST"), { status: 405, headers: { ...CORS, allow: "GET, POST, OPTIONS" } });
  }
  return request.text().then(
    (raw) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return Response.json(error(null, -32700, "Parse error"), { status: 400, headers: CORS });
      }
      const messages = Array.isArray(parsed) ? parsed : [parsed];
      const replies = messages.map((item) => handleRpc(catalog, item as Rpc));
      if (replies.every((item) => item.body === null)) return new Response(null, { status: 202, headers: CORS });
      const bodies = replies.filter((item) => item.body).map((item) => item.body);
      const status = replies.some((item) => item.status === 400) ? 400 : 200;
      const payload = Array.isArray(parsed) ? bodies : bodies[0];
      return Response.json(payload, { status, headers: CORS });
    },
    () => Response.json(error(null, -32700, "Parse error"), { status: 400, headers: CORS }),
  );
}
