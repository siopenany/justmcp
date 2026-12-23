/**
 * Import a deterministic batch from the official MCP Registry.
 *
 *   node scripts/import-registry.mjs --limit 2000 --max-pages 25
 *
 * Writes src/data/imported-servers.json. Does not touch servers/ or workflows.
 * GitHub checks use GITHUB_TOKEN or GH_TOKEN when set.
 * Category overrides live in src/data/category-overrides.json.
 */
import fs from "node:fs";
import path from "node:path";
import { classifySignals, loadOverrides, readmeHeadings } from "./lib/classify.mjs";
import { extractReadmeFacts } from "./lib/readme-extract.mjs";
import { fetchGithubReadme, fetchGithubRepo } from "./lib/github.mjs";
import { ROOT, checkSummary, repoParts, walkListings } from "./lib/rules.mjs";

const limit = numberArg("--limit", 2000);
const maxPages = numberArg("--max-pages", 25);
const OUT = path.join(ROOT, "src/data/imported-servers.json");
const REGISTRY = "https://registry.modelcontextprotocol.io/v0/servers";
const CUTOFF = Date.now() - 366 * 24 * 60 * 60 * 1000;
const PERMISSIVE = new Set(["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "0BSD", "Unlicense"]);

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
    .replace(/\bmarketplace\b/gi, "directory")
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

function envDefault(variable) {
  if (typeof variable?.default === "string" && variable.default.trim()) return variable.default.trim();
  const match = String(variable?.description || "").match(/\bDefault:\s*(.+)$/i);
  if (!match) return "";
  return match[1].trim().replace(/[.\s]+$/, "");
}

function envList(variables) {
  if (!Array.isArray(variables) || variables.length === 0) return undefined;
  const env = [];
  for (const variable of variables) {
    if (!variable?.name || !/^[A-Z][A-Z0-9_]*$/.test(variable.name)) continue;
    const secret = Boolean(variable.isSecret);
    const description = clamp(
      strip(String(variable.description || "").replace(/\s*\bDefault:\s*.+$/i, "")) ||
        "Set this in the client. Do not commit the value.",
      240,
    );
    const item = {
      name: variable.name,
      secret,
      required: Boolean(variable.isRequired),
      description,
    };
    const fallback = envDefault(variable);
    if (!secret && fallback) item.default = fallback;
    env.push(item);
  }
  return env.length ? env : undefined;
}

function readmeExcerpt(markdown) {
  const chunks = [];
  let buffer = [];
  const flush = () => {
    if (buffer.length) chunks.push(buffer.join(" "));
    buffer = [];
  };
  for (const line of String(markdown || "").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || /^#{1,6}\s/.test(trimmed) || trimmed.startsWith("```") || trimmed.startsWith("|") || trimmed.startsWith("![")) {
      flush();
      continue;
    }
    if (/^[-*>]\s/.test(trimmed)) continue;
    buffer.push(trimmed);
  }
  flush();
  let text = chunks.find((item) => item.length > 40) || "";
  text = text
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/[`*_>#]/g, "")
    .replace(/\bmarketplace\b/gi, "directory")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length < 40) return "";
  if (text.length > 280) text = `${text.slice(0, 280).replace(/\s+\S*$/, "")}…`;
  return text;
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

function rateLimitWaitMs(result) {
  const retry = Number(result?.retryAfter);
  if (Number.isFinite(retry) && retry >= 0) return retry * 1000 + 250;
  const reset = Number(result?.reset);
  if (Number.isFinite(reset) && reset > 0) {
    const wait = reset * 1000 - Date.now() + 500;
    return wait < 1000 ? 1000 : wait;
  }
  return 5000;
}

function rateLimitStop(afterRetry) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  const suffix = afterRetry ? " after one retry" : "";
  if (token) {
    console.error(`GitHub rate limit${suffix}. Stopped before writing a partial guess.`);
  } else {
    console.error(
      `GitHub rate limit${suffix}. Stopped before writing a partial guess. No GITHUB_TOKEN or GH_TOKEN is set. The Import registry workflow sets GH_TOKEN only on the pull-request step, so this step uses the unauthenticated limit. Passing the token into the import step needs a workflow change.`,
    );
  }
  process.exit(1);
}

/** One wait-and-retry when GitHub asks us to back off for a short time. */
async function githubCall(fn) {
  let result = await fn();
  if (result.kind !== "rate_limit") return result;
  const wait = rateLimitWaitMs(result);
  // A primary unauthenticated window is about an hour. Waiting that out still
  // writes nothing useful; the import step has to receive a token.
  if (wait > 30_000) rateLimitStop(false);
  console.error(`GitHub rate limit. Waiting ${Math.ceil(wait / 1000)}s, then retrying once.`);
  await sleep(wait);
  result = await fn();
  if (result.kind === "rate_limit") rateLimitStop(true);
  return result;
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
    const official = row._meta?.["io.modelcontextprotocol.registry/official"] || {};
    const stamped = {
      ...server,
      _registryUpdated: official.updatedAt || official.publishedAt || "",
    };
    const previous = byName.get(server.name);
    if (!previous || String(server.version || "") > String(previous.version || "")) byName.set(server.name, stamped);
  }
  cursor = body.metadata?.nextCursor || "";
  pages += 1;
  if (!cursor || servers.length === 0) break;
  await sleep(200);
}

const headers = githubHeaders();
const repoCache = new Map();
const readmeCache = new Map();
const readmeNotes = new Map();
const readmeFacts = new Map();
const overrides = loadOverrides();
const previous = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : [];
const previousByName = new Map(previous.map((item) => [item.registry_name, item]));
const takenPaths = new Set(walkListings().map((item) => `${item.owner}/${item.slug}`.toLowerCase()));
const accepted = [];
const signalCache = [];

function iconUrls(server) {
  const icons = Array.isArray(server.icons) ? server.icons : [];
  const urls = [];
  for (const icon of icons) {
    const src = typeof icon === "string" ? icon : icon?.src || icon?.url || "";
    if (src.startsWith("https://")) urls.push(src);
  }
  return [...new Set(urls)].slice(0, 4);
}

function toolText(server) {
  const lists = [server.tools, server.capabilities?.tools].filter(Array.isArray);
  return lists
    .flat()
    .map((tool) => `${tool?.name || ""} ${tool?.title || ""} ${tool?.description || ""}`)
    .join(" ");
}

async function headingsFor(owner, name) {
  const key = `${owner}/${name}`.toLowerCase();
  if (readmeCache.has(key)) return readmeCache.get(key);
  await sleep(80);
  const readme = await githubCall(() => fetchGithubReadme(owner, name, headers));
  let text = "";
  if (readme.kind === "ok" && readme.body?.content) {
    const raw = Buffer.from(String(readme.body.content), "base64").toString("utf8");
    text = readmeHeadings(raw);
    const note = readmeExcerpt(raw);
    if (note) readmeNotes.set(key, note);
    readmeFacts.set(key, extractReadmeFacts(raw));
  }
  readmeCache.set(key, text);
  return text;
}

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
    repo = await githubCall(() => fetchGithubRepo(parts.owner, parts.name, headers));
    repoCache.set(canonicalRepo.toLowerCase(), repo);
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
  let slug = slugify(slugSource);
  const owner = parts.owner.toLowerCase();
  if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(owner)) {
    skips.not_github += 1;
    continue;
  }
  let pathKey = `${owner}/${slug}`;
  if (takenPaths.has(pathKey)) {
    slug = slugify(`${slug}-${server.name.split("/").pop()}`).slice(0, 80);
    pathKey = `${owner}/${slug}`;
  }
  if (!slug || takenPaths.has(pathKey)) {
    skips.duplicate += 1;
    continue;
  }
  takenPaths.add(pathKey);
  const headings = await headingsFor(parts.owner, parts.name);
  const packages = (server.packages || []).map((pkg) => pkg.identifier || "").join(" ");
  const website = server.websiteUrl || body.homepage || "";
  const text = [
    title,
    description,
    server.name,
    body.description,
    (body.topics || []).join(" "),
    headings,
    packages,
    toolText(server),
  ]
    .filter(Boolean)
    .join(" ");
  const primary = [title, description, server.name, body.description, (body.topics || []).join(" "), packages, toolText(server)]
    .filter(Boolean)
    .join(" ");
  signalCache.push({ registry_name: server.name, text, primary });
  const classified = classifySignals({ registryName: server.name, text, primary, overrides });
  const entry = {
    owner,
    slug,
    name: title,
    repo: canonicalRepo,
    summary_en: copy.summary,
    description_en: copy.description_en,
    categories: [classified.category],
    tasks: classified.tasks,
    transport: built.transport,
    install: built.install,
    registry_name: server.name,
    source_url: `${REGISTRY}/${encodeURIComponent(server.name)}/versions/${encodeURIComponent(server.version || "latest")}`,
    license: spdx,
    last_updated: body.pushed_at.slice(0, 10),
    added: new Date().toISOString().slice(0, 10),
    registry_updated: /^\d{4}-\d{2}-\d{2}/.test(String(server._registryUpdated || ""))
      ? String(server._registryUpdated)
      : undefined,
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
  if (classified.collection) entry.collection = classified.collection;
  const icons = iconUrls(server);
  if (icons.length) entry.icon_urls = icons;
  if (website && website.startsWith("https://")) entry.website = website;
  const prior = previousByName.get(server.name);
  const note = readmeNotes.get(`${parts.owner}/${parts.name}`.toLowerCase());
  if (note) {
    entry.readme_excerpt = note;
    entry.readme_url = `${canonicalRepo}#readme`;
  }
  const facts = readmeFacts.get(`${parts.owner}/${parts.name}`.toLowerCase());
  if (facts?.tools?.length && !entry.tools) entry.tools = facts.tools;
  if (prior?.logo) {
    entry.logo = prior.logo;
    if (prior.logo_webp) entry.logo_webp = prior.logo_webp;
    if (prior.logo_source) entry.logo_source = prior.logo_source;
  }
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
unique.sort((a, b) => a.registry_name.localeCompare(b.registry_name) || a.slug.localeCompare(b.slug));
const distribution = {};
for (const entry of unique) {
  const key = entry.categories[0];
  distribution[key] = (distribution[key] || 0) + 1;
}
fs.writeFileSync("/tmp/justmcp-classify-cache.json", `${JSON.stringify(signalCache)}\n`);
fs.writeFileSync(OUT, `${JSON.stringify(unique, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      scanned_rows: seen,
      unique_names: byName.size,
      pages,
      passed_filters: accepted.length,
      written: unique.length,
      distribution,
      skips,
    },
    null,
    2,
  ),
);
