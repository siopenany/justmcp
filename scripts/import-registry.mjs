/**
 * Import a deterministic batch from the official MCP Registry.
 *
 *   node scripts/import-registry.mjs --limit 40 --max-pages 25
 *
 * Writes src/data/imported-servers.json. Does not touch servers/ or workflows.
 * GitHub checks use GITHUB_TOKEN or GH_TOKEN when set.
 */
import fs from "node:fs";
import path from "node:path";
import { fetchGithubRepo } from "./lib/github.mjs";
import { ROOT, checkSummary, repoParts, walkListings } from "./lib/rules.mjs";

const limit = numberArg("--limit", 40);
const maxPages = numberArg("--max-pages", 25);
const OUT = path.join(ROOT, "src/data/imported-servers.json");
const REGISTRY = "https://registry.modelcontextprotocol.io/v0/servers";
const CUTOFF = Date.now() - 366 * 24 * 60 * 60 * 1000;
const PERMISSIVE = new Set(["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "0BSD", "Unlicense"]);

const CATEGORY_RULES = [
  [/postgres|mysql|sqlite|bigquery|snowflake|mongodb|database|\bsql\b/i, "databases-analytics"],
  [/playwright|puppeteer|browser automation|selenium|chrome devtools/i, "browser-automation"],
  [/scrap(e|ing)|crawler|firecrawl|webpage|web page|page content/i, "search-scraping"],
  [/web search|tavily|brave search|\bserp\b|search engine/i, "search-scraping"],
  [/\bseo\b|keyword research|backlink|lighthouse/i, "seo-keywords"],
  [/slack|notion|google calendar|gmail|jira|linear\b|todoist|obsidian|airtable/i, "productivity"],
  [/xiaohongshu|rednote|douyin|tiktok|bilibili|reddit|youtube|instagram|weibo/i, "social-content"],
  [/amazon|shopify|ebay|ecommerce|taobao|product listing/i, "ecommerce-sourcing"],
  [/hubspot|salesforce|linkedin|email finder|job listing|company data/i, "leads-companies-jobs"],
  [/crypto|bitcoin|ethereum|solana|defi|token price|stock market/i, "finance-crypto"],
  [/flight|hotel|airbnb|zillow|weather|google maps|mapbox/i, "travel-maps-property"],
  [/arxiv|pubmed|wikipedia|kaggle|scholarly|news api/i, "research-knowledge"],
  [/spotify|movie|recipe|game review|musicbrainz/i, "media-food-hobby"],
  [/github|gitlab|docker|kubernetes|npm package|pypi/i, "developer-tools"],
];

const TASKS = {
  "databases-analytics": ["database query", "sql"],
  "browser-automation": ["browser automation"],
  "search-scraping": ["web search", "page extraction"],
  "seo-keywords": ["keyword research"],
  "productivity": ["documents and calendar"],
  "social-content": ["social content research"],
  "ecommerce-sourcing": ["product research"],
  "leads-companies-jobs": ["company research"],
  "finance-crypto": ["market data"],
  "travel-maps-property": ["travel search"],
  "research-knowledge": ["reference lookup"],
  "media-food-hobby": ["media lookup"],
  "developer-tools": ["developer tools"],
  other: ["developer tools"],
};

const skips = {
  no_repo: 0,
  not_github: 0,
  duplicate: 0,
  no_description: 0,
  no_install: 0,
  github_missing: 0,
  private_or_archived: 0,
  no_license: 0,
  stale: 0,
  bad_summary: 0,
  own_org: 0,
  github_error: 0,
};

function numberArg(flag, fallback) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return fallback;
  const value = Number(process.argv[index + 1]);
  if (!Number.isFinite(value) || value < 1) {
    console.error(`Invalid ${flag}`);
    process.exit(1);
  }
  return value;
}

function strip(text) {
  return String(text || "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[`*_>#]/g, "")
    .replace(/\b(best|#1|number one|guaranteed|guarantee)\b/gi, "")
    .replace(/最好|第一|保证/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function clamp(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max).replace(/\s+\S*$/, "").replace(/[,\s]+$/, "");
  return cut.length >= 20 ? cut : text.slice(0, max);
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function classify(server) {
  const hay = `${server.title || ""} ${server.description || ""} ${server.name || ""}`;
  for (const [pattern, category] of CATEGORY_RULES) {
    if (pattern.test(hay)) return category;
  }
  return "other";
}

function collectionFor(category, text) {
  if (category === "seo-keywords") return "seo";
  if (category === "finance-crypto") return "crypto";
  if (category === "databases-analytics") return "databases";
  if (category === "browser-automation") return "browser";
  if (category === "ecommerce-sourcing") return "sourcing";
  if (category === "search-scraping") return /scrap|crawl|extract/i.test(text) ? "scraping" : "web-search";
  if (category === "social-content" && /xiaohongshu|rednote|小红书/i.test(text)) return "xiaohongshu";
  if (category === "social-content" && /douyin|tiktok/i.test(text)) return "douyin-tiktok";
  if (category === "leads-companies-jobs" && /email/i.test(text)) return "email";
  return "";
}

function cleanUrl(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    for (const key of [...url.searchParams.keys()]) {
      if (/^utm_|^fbclid$|^gclid$/i.test(key)) url.searchParams.delete(key);
    }
    return url.toString().replace(/\?$/, "");
  } catch {
    return null;
  }
}

function envList(variables) {
  if (!Array.isArray(variables) || variables.length === 0) return undefined;
  const env = [];
  for (const variable of variables) {
    if (!variable?.name || !/^[A-Z][A-Z0-9_]*$/.test(variable.name)) continue;
    env.push({
      name: variable.name,
      secret: Boolean(variable.isSecret),
      description: clamp(strip(variable.description) || "Set this in the client. Do not commit the value.", 240),
    });
  }
  return env.length ? env : undefined;
}

function buildInstall(server) {
  const pkg = (server.packages || []).find((item) => item?.identifier);
  const remote = (server.remotes || []).find((item) => item?.url);
  if (pkg?.registryType === "npm" && pkg.identifier) {
    const command = pkg.runtimeHint || "npx";
    return {
      transport: "stdio",
      install: {
        npm: pkg.identifier,
        command,
        args: command === "npx" ? ["-y", pkg.identifier] : [pkg.identifier],
        env: envList(pkg.environmentVariables),
      },
    };
  }
  if (pkg?.registryType === "pypi" && pkg.identifier) {
    return {
      transport: "stdio",
      install: {
        pypi: pkg.identifier,
        command: pkg.runtimeHint || "uvx",
        args: [pkg.identifier],
        env: envList(pkg.environmentVariables),
      },
    };
  }
  if (pkg?.registryType === "oci" && pkg.identifier) {
    return { transport: "stdio", install: { docker: pkg.identifier, env: envList(pkg.environmentVariables) } };
  }
  const remoteUrl = remote ? cleanUrl(remote.url) : null;
  if (remoteUrl) {
    const type = remote.type === "sse" ? "sse" : "streamable-http";
    return { transport: type, install: { url: remoteUrl } };
  }
  return null;
}

function ownCopy(title, description) {
  const topic = strip(description).replace(/[.]+$/, "");
  const short = clamp(topic, 90);
  let summary = `Read ${title} output: ${short.charAt(0).toLowerCase()}${short.slice(1)}.`;
  summary = clamp(summary, 159);
  if (!/[.!?]$/.test(summary)) summary += ".";
  const description_en = clamp(
    `${title} is a community MCP server from the official MCP Registry. The registry says it covers ${short.charAt(0).toLowerCase()}${short.slice(1)}. JustMCP has not run it. Use the install snippet on this page, then read the repository before you trust a result.`,
    500,
  );
  return { summary, description_en };
}

function githubHeaders() {
  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "justmcp-import",
  };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  if (token) headers.authorization = `Bearer ${token}`;
  return headers;
}

const existingRepos = new Set();
const existingNames = new Set();
for (const item of walkListings()) {
  if (!item.data) continue;
  const parts = repoParts(item.data.repo || "");
  if (parts) existingRepos.add(`https://github.com/${parts.owner}/${parts.name}`.toLowerCase());
  if (item.data.registry_name) existingNames.add(item.data.registry_name.toLowerCase());
  existingNames.add(`${item.owner}/${item.slug}`.toLowerCase());
  if (item.data.name) existingNames.add(item.data.name.toLowerCase());
}

let cursor = "";
let pages = 0;
let seen = 0;
const byName = new Map();

while (pages < maxPages) {
  const url = new URL(REGISTRY);
  url.searchParams.set("version", "latest");
  url.searchParams.set("limit", "100");
  if (cursor) url.searchParams.set("cursor", cursor);
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    console.error(`Registry request failed: ${response.status}`);
    process.exit(1);
  }
  const body = await response.json();
  const servers = body.servers || [];
  seen += servers.length;
  for (const row of servers) {
    const server = row.server;
    if (!server?.name) continue;
    const previous = byName.get(server.name);
    if (!previous || String(server.version || "") > String(previous.version || "")) byName.set(server.name, server);
  }
  cursor = body.metadata?.nextCursor || "";
  pages += 1;
  if (!cursor || servers.length === 0) break;
  await sleep(200);
}

const headers = githubHeaders();
const repoCache = new Map();
const accepted = [];

for (const server of [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))) {
  const description = strip(server.description);
  if (!description) {
    skips.no_description += 1;
    continue;
  }
  const repoUrl = server.repository?.url || "";
  if (!repoUrl) {
    skips.no_repo += 1;
    continue;
  }
  const parts = repoParts(repoUrl.replace(/\.git$/, "").replace(/\/$/, ""));
  if (!parts) {
    skips.not_github += 1;
    continue;
  }
  if (parts.owner.toLowerCase() === "siopenany") {
    skips.own_org += 1;
    continue;
  }
  const canonicalRepo = `https://github.com/${parts.owner}/${parts.name}`;
  if (existingRepos.has(canonicalRepo.toLowerCase()) || existingNames.has(server.name.toLowerCase())) {
    skips.duplicate += 1;
    continue;
  }
  const built = buildInstall(server);
  if (!built) {
    skips.no_install += 1;
    continue;
  }
  let repo = repoCache.get(canonicalRepo.toLowerCase());
  if (!repo) {
    await sleep(150);
    repo = await fetchGithubRepo(parts.owner, parts.name, headers);
    repoCache.set(canonicalRepo.toLowerCase(), repo);
  }
  if (repo.kind === "rate_limit") {
    console.error("GitHub rate limit. Stopped before writing a partial guess.");
    process.exit(1);
  }
  if (repo.kind !== "ok") {
    skips.github_missing += 1;
    continue;
  }
  const body = repo.body || {};
  if (body.private || body.archived) {
    skips.private_or_archived += 1;
    continue;
  }
  const spdx = body.license?.spdx_id || "";
  if (!spdx || spdx === "NOASSERTION" || !PERMISSIVE.has(spdx)) {
    skips.no_license += 1;
    continue;
  }
  const pushed = Date.parse(body.pushed_at || "");
  if (!Number.isFinite(pushed) || pushed < CUTOFF) {
    skips.stale += 1;
    continue;
  }
  const title = clamp(strip(server.title || parts.name), 60);
  const copy = ownCopy(title, description);
  if (checkSummary(copy.summary, "en").length) {
    skips.bad_summary += 1;
    continue;
  }
  const slugSource = server.repository?.subfolder?.split("/").filter(Boolean).pop() || server.name.split("/").pop();
  const slug = slugify(slugSource);
  const owner = parts.owner.toLowerCase();
  if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(owner)) {
    skips.not_github += 1;
    continue;
  }
  const category = classify(server);
  const hay = `${title} ${description}`;
  const collection = collectionFor(category, hay);
  const entry = {
    owner,
    slug,
    name: title,
    repo: canonicalRepo,
    summary_en: copy.summary,
    description_en: copy.description_en,
    categories: [category],
    tasks: TASKS[category],
    transport: built.transport,
    install: built.install,
    registry_name: server.name,
    source_url: `${REGISTRY}/${encodeURIComponent(server.name)}/versions/${encodeURIComponent(server.version || "latest")}`,
    license: spdx,
    last_updated: body.pushed_at.slice(0, 10),
    added: body.pushed_at.slice(0, 10),
    status: "active",
    source: "community",
    example_prompts: [
      `Use ${title} for this task and cite the repository with the answer.`,
      `Name the package or remote URL this page lists for ${title} before calling it.`,
    ],
    limits_en: [
      "JustMCP has not run this server.",
      "A package name or remote URL is not a review of what the server returns.",
      "Do not paste secret values into the chat.",
    ],
  };
  if (server.repository?.subfolder) entry.subfolder = server.repository.subfolder;
  if (collection) entry.collection = collection;
  accepted.push(entry);
}

const groups = new Map();
for (const entry of accepted) {
  const key = entry.categories[0];
  const list = groups.get(key) ?? [];
  list.push(entry);
  groups.set(key, list);
}
for (const list of groups.values()) {
  list.sort((a, b) => a.registry_name.localeCompare(b.registry_name) || a.slug.localeCompare(b.slug));
}
const batch = [];
const keys = [...groups.keys()].sort();
while (batch.length < limit) {
  let progressed = false;
  for (const key of keys) {
    const list = groups.get(key);
    if (!list?.length) continue;
    batch.push(list.shift());
    progressed = true;
    if (batch.length >= limit) break;
  }
  if (!progressed) break;
}
const seenPaths = new Set();
const unique = [];
for (const entry of batch) {
  const key = `${entry.owner}/${entry.slug}`;
  if (seenPaths.has(key)) continue;
  seenPaths.add(key);
  unique.push(entry);
}
fs.writeFileSync(OUT, `${JSON.stringify(unique, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      scanned_rows: seen,
      unique_names: byName.size,
      pages,
      passed_filters: accepted.length,
      written: unique.length,
      skips,
    },
    null,
    2,
  ),
);
