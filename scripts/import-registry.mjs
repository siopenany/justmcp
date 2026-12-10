/**
 * Import latest servers from the official MCP Registry into servers/<owner>/<slug>.json.
 * Imported listings are thin (L0, noindex) until an author completes them.
 *
 *   node scripts/import-registry.mjs --limit 40 --max-pages 20
 *
 * The site build caps generated detail pages at 3,000. This script will not write
 * more than --limit files per run (default 3000, also the MVP page cap).
 */
import fs from "node:fs";
import path from "node:path";
import { fetchGithubReadme, fetchGithubRepo } from "./lib/github.mjs";
import { SERVERS_DIR, checkSummary, dedupeKeyRepo, repoParts, walkListings } from "./lib/rules.mjs";

const limit = numberArg("--limit", 3000);
const maxPages = numberArg("--max-pages", 400);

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

const CATEGORY_RULES = [
  [/postgres|mysql|sqlite|bigquery|snowflake|mongodb|database|sql server/i, "databases-analytics"],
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
};

const VERB =
  /^(Research|Search|Read|Discover|Look up|Retrieve|Check|Resolve|Pull|Fetch|Compare|Inspect|Decode|Extract|Return|Run|Load|Find|Get|Query|Track|List|Browse|Review|Scan|Parse|Convert|Monitor|Collect|Summarize|Identify|Verify|Validate|Explore|Audit|Use)\b/;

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

function summaryFrom(description, title) {
  let sentence = strip(description) || strip(title);
  sentence = sentence.replace(/^[:\-–—\s]+/, "");
  if (!VERB.test(sentence)) sentence = `Read ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
  else sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  sentence = clamp(sentence, 159);
  if (!/[.!?]$/.test(sentence) && sentence.length < 160) sentence += ".";
  if (sentence.length < 20) sentence = clamp(`Read ${strip(title) || "this MCP server"} documentation.`, 160);
  return sentence;
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function classify(server) {
  const hay = `${server.title || ""} ${server.description || ""} ${server.name || ""}`;
  for (const [pattern, category] of CATEGORY_RULES) {
    if (pattern.test(hay)) return category;
  }
  return null;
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

function envList(variables) {
  if (!Array.isArray(variables) || variables.length === 0) return undefined;
  const env = [];
  for (const variable of variables) {
    if (!variable?.name || !/^[A-Z][A-Z0-9_]*$/.test(variable.name)) continue;
    const description = clamp(strip(variable.description) || "Set this in the client. Do not commit the value.", 240);
    env.push({
      name: variable.name,
      secret: Boolean(variable.isSecret),
      description,
    });
  }
  return env.length ? env : undefined;
}

function toEntry(server, meta) {
  const repoUrl = server.repository?.url || "";
  const parts = repoParts(repoUrl.replace(/\.git$/, "").replace(/\/$/, ""));
  if (!parts) return null;
  if (parts.owner.toLowerCase() === "siopenany") return null;
  const official = meta?.["io.modelcontextprotocol.registry/official"];
  if (official?.status && official.status !== "active") return null;
  const category = classify(server);
  if (!category) return null;
  const built = buildInstall(server);
  if (!built) return null;
  const slugSource = server.repository?.subfolder?.split("/").filter(Boolean).pop() || server.name.split("/").pop();
  const slug = slugify(slugSource);
  const owner = parts.owner.toLowerCase();
  if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(owner)) return null;
  const summary = summaryFrom(server.description, server.title || slug);
  if (checkSummary(summary, "en").length) return null;
  const name = clamp(strip(server.title || slug), 60);
  if (!name) return null;
  const added = (official?.publishedAt || new Date().toISOString()).slice(0, 10);
  const entry = {
    name,
    repo: `https://github.com/${parts.owner}/${parts.name}`,
    summary_en: summary,
    categories: [category],
    tasks: TASKS[category],
    transport: built.transport,
    install: built.install,
    registry_name: server.name,
    thin: true,
    status: "active",
    added,
  };
  if (server.repository?.subfolder) entry.subfolder = server.repository.subfolder;
  const license = server.license || server.repository?.license;
  if (typeof license === "string" && /^[A-Za-z0-9.+-]+$/.test(license) && license.length <= 40) {
    entry.license = license;
  }
  return { owner, slug, entry };
}

async function fetchTimed(url, options = {}, ms = 15_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function verifyPublicRepo(repoUrl) {
  const parts = repoParts(repoUrl);
  if (!parts) return "skip";
  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "justmcp-import",
  };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  if (token) headers.authorization = `Bearer ${token}`;
  const repo = await fetchGithubRepo(parts.owner, parts.name, headers);
  if (repo.kind === "timeout") return "timeout";
  if (repo.kind === "rate_limit" || repo.kind === "network" || repo.kind === "transient") {
    console.error(
      `\nGitHub ${repo.kind}${repo.status ? ` (${repo.status})` : ""} while checking ${parts.owner}/${parts.name}. Stopped so unverified listings are not written.`,
    );
    return "stop";
  }
  if (repo.kind !== "ok" || repo.body?.private || repo.body?.archived) return "skip";
  const readme = await fetchGithubReadme(parts.owner, parts.name, headers);
  if (readme.kind === "timeout") return "timeout";
  if (readme.kind === "rate_limit" || readme.kind === "network" || readme.kind === "transient") {
    console.error(
      `\nGitHub README check ${readme.kind}${readme.status ? ` (${readme.status})` : ""} for ${parts.owner}/${parts.name}. Stopped.`,
    );
    return "stop";
  }
  if (readme.kind !== "ok") return "skip";
  return "ok";
}

async function reachable(entry) {
  const npm = entry.install.npm;
  const pypi = entry.install.pypi;
  const url = entry.install.url;
  try {
    if (npm) {
      const response = await fetchTimed(`https://registry.npmjs.org/${npm.replace("/", "%2F")}`);
      return response.ok;
    }
    if (pypi) {
      const response = await fetchTimed(`https://pypi.org/pypi/${encodeURIComponent(pypi)}/json`);
      return response.ok;
    }
    if (url) {
      const response = await fetchTimed(url, { method: "HEAD", redirect: "follow" });
      return [200, 201, 204, 301, 302, 401, 403, 405].includes(response.status);
    }
  } catch {
    return false;
  }
  return false;
}

const existing = new Set();
const takenPaths = new Set();
for (const item of walkListings()) {
  if (!item.data) continue;
  existing.add(dedupeKeyRepo(item.data));
  if (item.data.install?.npm) existing.add(`npm:${item.data.install.npm.toLowerCase()}`);
  if (item.data.registry_name) existing.add(`reg:${item.data.registry_name}`);
  takenPaths.add(`${item.owner}/${item.slug}`);
}

let cursor = "";
let pages = 0;
let written = 0;
let seen = 0;
let stopped = false;
let timeouts = 0;

while (pages < maxPages && written < limit && !stopped) {
  const url = new URL("https://registry.modelcontextprotocol.io/v0/servers");
  url.searchParams.set("version", "latest");
  url.searchParams.set("limit", "100");
  if (cursor) url.searchParams.set("cursor", cursor);
  let response;
  try {
    response = await fetchTimed(url, {}, 30_000);
  } catch (error) {
    console.error(`Registry request failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
  if (!response.ok) {
    console.error(`Registry request failed: ${response.status}`);
    process.exit(1);
  }
  const body = await response.json();
  const servers = body.servers || [];
  seen += servers.length;
  for (const row of servers) {
    if (written >= limit) break;
    const built = toEntry(row.server, row._meta);
    if (!built) continue;
    const repoKey = dedupeKeyRepo(built.entry);
    const npmKey = built.entry.install.npm ? `npm:${built.entry.install.npm.toLowerCase()}` : "";
    const regKey = `reg:${built.entry.registry_name}`;
    const pathKey = `${built.owner}/${built.slug}`;
    if (existing.has(repoKey) || existing.has(regKey) || (npmKey && existing.has(npmKey)) || takenPaths.has(pathKey)) {
      continue;
    }
    const repoCheck = await verifyPublicRepo(built.entry.repo);
    if (repoCheck === "stop") {
      stopped = true;
      break;
    }
    if (repoCheck === "timeout") {
      timeouts += 1;
      console.error(`\nGitHub timed out for ${built.entry.repo}. Skipped.`);
      if (timeouts >= 5) {
        console.error("Five GitHub timeouts in a row. Stopped.");
        stopped = true;
        break;
      }
      continue;
    }
    timeouts = 0;
    if (repoCheck !== "ok") continue;
    if (!(await reachable(built.entry))) continue;
    const dir = path.join(SERVERS_DIR, built.owner);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${built.slug}.json`);
    fs.writeFileSync(file, `${JSON.stringify(built.entry, null, 2)}\n`);
    existing.add(repoKey);
    existing.add(regKey);
    if (npmKey) existing.add(npmKey);
    takenPaths.add(pathKey);
    written += 1;
  }
  cursor = body.metadata?.nextCursor || "";
  pages += 1;
  if (!cursor || servers.length === 0) break;
  fs.writeSync(1, `scanned ${seen} registry rows, wrote ${written}\n`);
}

console.log(`\nImported ${written} thin listings after scanning ${seen} registry rows (${pages} pages).`);
