/**
 * Collect unused public MCP servers for a noindex catalog batch.
 *
 *   GITHUB_TOKEN=$(gh auth token) node scripts/collect-noindex-batch.mjs
 *
 * Dedupes by repository, npm package, PyPI package, and remote URL.
 * Keeps public non-fork repos created at least 7 days ago (override with
 * --created-before or --age-hold-days), pushed within 12 months, with an
 * accepted license, a README, and a working install.
 */
import fs from "node:fs";
import path from "node:path";
import { intakeDates } from "./lib/intake-dates.mjs";
import { ROOT, repoParts, walkListings } from "./lib/rules.mjs";

const OUT = "/tmp/justmcp-noindex-candidates.json";
const REGISTRY = "https://registry.modelcontextprotocol.io/v0/servers";
const { createdBefore: CREATED_BEFORE, pushedAfter: PUSHED_AFTER } = intakeDates();
const LICENSES = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
  "Unlicense",
  "MPL-2.0",
  "CC-BY-4.0",
  "CC0-1.0",
  "GPL-2.0",
  "GPL-3.0",
  "AGPL-3.0",
  "LGPL-2.1",
  "LGPL-3.0",
  "EPL-2.0",
]);
const REACHABLE = new Set([200, 201, 204, 301, 302, 303, 307, 308, 401, 402, 403, 405]);

function headers() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  const value = { accept: "application/vnd.github+json", "user-agent": "justmcp-onboard" };
  if (token) value.authorization = `Bearer ${token}`;
  return value;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, init = {}) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(25_000) });
      if (response.status === 403 || response.status === 429) {
        await sleep(1200 * (attempt + 1));
        continue;
      }
      if (!response.ok) return null;
      return response.json();
    } catch {
      await sleep(600 * (attempt + 1));
    }
  }
  return null;
}

function parseRepo(url) {
  const match = String(url || "").match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i);
  if (!match) return null;
  return { owner: match[1], name: match[2].replace(/\.git$/i, "") };
}

function normUrl(url) {
  return String(url || "")
    .split("?")[0]
    .replace(/\/$/, "")
    .toLowerCase();
}

function loadExisting() {
  const repos = new Set();
  const npm = new Set();
  const pypi = new Set();
  const urls = new Set();
  const add = (data) => {
    const parts = repoParts(data.repo || "");
    if (parts) repos.add(`${parts.owner}/${parts.name}`.toLowerCase());
    if (data.install?.npm) npm.add(String(data.install.npm).toLowerCase());
    if (data.install?.pypi) pypi.add(String(data.install.pypi).toLowerCase());
    if (data.install?.url) urls.add(normUrl(data.install.url));
  };
  for (const item of walkListings()) if (item.data) add(item.data);
  const imported = path.join(ROOT, "src/data/imported-servers.json");
  if (fs.existsSync(imported)) {
    for (const item of JSON.parse(fs.readFileSync(imported, "utf8"))) add(item);
  }
  return { repos, npm, pypi, urls };
}

function installFromRegistry(server) {
  const pkg = (server.packages || []).find((item) => item?.identifier);
  const remote = (server.remotes || []).find((item) => item?.url && String(item.url).startsWith("https://"));
  if (pkg?.registryType === "npm") {
    return { transport: "stdio", install: { npm: pkg.identifier, command: "npx", args: ["-y", pkg.identifier] } };
  }
  if (pkg?.registryType === "pypi") {
    return { transport: "stdio", install: { pypi: pkg.identifier, command: "uvx", args: [pkg.identifier] } };
  }
  if (pkg?.registryType === "oci") {
    return { transport: "stdio", install: { docker: String(pkg.identifier).split("@")[0] } };
  }
  if (remote?.url && !/[?&](utm_|api_key|token|key)=/i.test(remote.url) && !/[{}\s]/.test(remote.url)) {
    return {
      transport: remote.type === "sse" ? "sse" : "streamable-http",
      install: { url: remote.url.split("?")[0] },
    };
  }
  return null;
}

async function packageExists(kind, name) {
  const url =
    kind === "npm"
      ? `https://registry.npmjs.org/${name.replace("/", "%2F")}`
      : `https://pypi.org/pypi/${encodeURIComponent(name)}/json`;
  try {
    const response = await fetch(url, { method: "GET", signal: AbortSignal.timeout(15_000) });
    return response.ok;
  } catch {
    return false;
  }
}

async function remoteOk(url) {
  if (!url?.startsWith("https://") || /[{}\s]/.test(url)) return false;
  try {
    const head = await fetch(url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(12_000) });
    if (REACHABLE.has(head.status)) return true;
    if (head.status === 404) return false;
    const get = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(12_000) });
    return REACHABLE.has(get.status);
  } catch {
    return false;
  }
}

async function mapPool(items, size, fn) {
  let index = 0;
  const out = [];
  async function worker() {
    while (index < items.length) {
      const at = index;
      index += 1;
      out[at] = await fn(items[at], at);
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, Math.max(items.length, 1)) }, () => worker()));
  return out;
}

const existing = loadExisting();
const raw = [];
let cursor = "";
for (let page = 0; page < 1200; page += 1) {
  const url = new URL(REGISTRY);
  url.searchParams.set("version", "latest");
  url.searchParams.set("limit", "100");
  if (cursor) url.searchParams.set("cursor", cursor);
  const body = await fetchJson(url);
  if (!body) break;
  for (const row of body.servers || []) {
    const server = row.server;
    const repo = parseRepo(server?.repository?.url || "");
    const chosen = server ? installFromRegistry(server) : null;
    if (!server?.name || !repo || !chosen) continue;
    raw.push({
      registry_name: server.name,
      title: server.title || repo.name,
      description: server.description || "",
      repo,
      subfolder: server.repository?.subfolder || "",
      chosen,
    });
  }
  cursor = body.metadata?.nextCursor || "";
  process.stdout.write(`registry page ${page + 1} raw ${raw.length}\n`);
  if (!cursor) break;
}

const seen = new Set();
const pending = [];
for (const item of raw) {
  const key = `${item.repo.owner}/${item.repo.name}`.toLowerCase();
  if (existing.repos.has(key) || seen.has(key)) continue;
  const install = item.chosen.install;
  if (install.npm && existing.npm.has(install.npm.toLowerCase())) continue;
  if (install.pypi && existing.pypi.has(install.pypi.toLowerCase())) continue;
  if (install.url && existing.urls.has(normUrl(install.url))) continue;
  seen.add(key);
  pending.push(item);
}
process.stdout.write(`pending unique ${pending.length}\n`);

const skips = {};
function skip(reason) {
  skips[reason] = (skips[reason] || 0) + 1;
}

const kept = [];
await mapPool(pending, 8, async (item) => {
  const repo = await fetchJson(`https://api.github.com/repos/${item.repo.owner}/${item.repo.name}`, { headers: headers() });
  if (!repo) {
    skip("repo");
    return;
  }
  if (repo.private || repo.fork || repo.archived || repo.disabled) {
    skip("state");
    return;
  }
  const created = Date.parse(repo.created_at || "");
  const pushed = Date.parse(repo.pushed_at || "");
  if (!Number.isFinite(created) || created >= CREATED_BEFORE) {
    skip("too_new");
    return;
  }
  if (!Number.isFinite(pushed) || pushed < PUSHED_AFTER) {
    skip("stale");
    return;
  }
  const license = repo.license?.spdx_id || "";
  if (!LICENSES.has(license)) {
    skip("license");
    return;
  }
  if ((repo.size || 0) === 0) {
    skip("empty");
    return;
  }
  const readmeRes = await fetch(`https://api.github.com/repos/${repo.owner.login}/${repo.name}/readme`, {
    headers: { ...headers(), accept: "application/vnd.github.raw" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!readmeRes.ok) {
    skip("readme");
    return;
  }
  const readme = await readmeRes.text();
  if (readme.trim().length < 80) {
    skip("stub");
    return;
  }
  const description = String(item.description || repo.description || "").replace(/\s+/g, " ").trim();
  if (description.length < 24) {
    skip("short");
    return;
  }
  if (/\b(template|hello world|sample mcp|todo app)\b/i.test(`${repo.name} ${description}`)) {
    skip("stub");
    return;
  }
  const install = item.chosen.install;
  if (install.npm && !(await packageExists("npm", install.npm))) {
    skip("npm");
    return;
  }
  if (install.pypi && !(await packageExists("pypi", install.pypi))) {
    skip("pypi");
    return;
  }
  if (install.url && !(await remoteOk(install.url))) {
    skip("remote");
    return;
  }
  kept.push({
    owner: repo.owner.login,
    repoName: repo.name,
    repo: `https://github.com/${repo.owner.login}/${repo.name}`,
    title: item.title || repo.name,
    description,
    license,
    stars: repo.stargazers_count || 0,
    pushed: repo.pushed_at,
    created: repo.created_at,
    registry_name: item.registry_name,
    subfolder: item.subfolder || "",
    transport: item.chosen.transport,
    install,
    readmeExcerpt: readme.replace(/\s+/g, " ").trim().slice(0, 280),
  });
  if (kept.length % 25 === 0) process.stdout.write(`kept ${kept.length}\n`);
});

kept.sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo));
fs.writeFileSync(OUT, JSON.stringify({ servers: kept, skips, pending: pending.length, raw: raw.length }, null, 2));
console.log(JSON.stringify({ servers: kept.length, skips, pending: pending.length }, null, 2));
