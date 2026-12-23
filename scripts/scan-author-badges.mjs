#!/usr/bin/env node
/**
 * Check public GitHub READMEs for a JustMCP badge and write data/author-badges.json.
 *
 *   node scripts/scan-author-badges.mjs
 *   node scripts/scan-author-badges.mjs --limit 20
 *
 * Uses GITHUB_TOKEN or GH_TOKEN when set. Does not run during page requests.
 * A failed or skipped fetch is stored as unchecked, not as a badge.
 */
import fs from "node:fs";
import path from "node:path";
import { fetchGithubReadme } from "./lib/github.mjs";
import { githubRepoKey, readmeHasJustmcpBadge } from "./lib/author-badge.mjs";
import { ROOT, walkListings } from "./lib/rules.mjs";

const OUT = path.join(ROOT, "data/author-badges.json");
const limitArg = process.argv.indexOf("--limit");
const LIMIT = limitArg >= 0 ? Number(process.argv[limitArg + 1]) : 0;
const CONCURRENCY = 8;

function headers() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  const out = {
    Accept: "application/vnd.github+json",
    "User-Agent": "justmcp-author-badges",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) out.Authorization = `Bearer ${token}`;
  return out;
}

function loadJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function collectRepos() {
  const repos = new Map();
  const add = (repo, id) => {
    const key = githubRepoKey(repo);
    if (!key) return;
    const row = repos.get(key) ?? { repo: key, listings: [] };
    if (!row.listings.includes(id)) row.listings.push(id);
    repos.set(key, row);
  };
  for (const item of walkListings()) {
    if (!item.data?.repo) continue;
    add(item.data.repo, `${item.owner}/${item.slug}`);
  }
  const imported = loadJson(path.join(ROOT, "src/data/imported-servers.json"), []);
  for (const item of imported) {
    if (!item?.owner || !item?.slug || !item.repo) continue;
    add(item.repo, `${item.owner}/${item.slug}`);
  }
  const skills = loadJson(path.join(ROOT, "src/data/skills.json"), []);
  for (const skill of skills) {
    if (!skill?.slug || !skill.repo) continue;
    add(skill.repo, `skills/${skill.slug}`);
  }
  return [...repos.values()].sort((a, b) => a.repo.localeCompare(b.repo));
}

function decodeReadme(body) {
  if (!body) return "";
  if (typeof body === "string") return body;
  if (body.encoding === "base64" && body.content) {
    return Buffer.from(String(body.content).replace(/\n/g, ""), "base64").toString("utf8");
  }
  return String(body.content || "");
}

async function scanRepo(row, auth) {
  const [owner, name] = row.repo.split("/");
  const result = await fetchGithubReadme(owner, name, auth);
  if (result.kind === "rate_limit") return { ...row, status: "rate_limit", featured: false };
  if (result.kind !== "ok") return { ...row, status: result.kind || "error", featured: false };
  const text = decodeReadme(result.body);
  return { ...row, status: "ok", featured: readmeHasJustmcpBadge(text) };
}

async function mapPool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      out[index] = await fn(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, () => worker()));
  return out;
}

const previous = loadJson(OUT, { repos: {} });
const previousRepos = previous.repos && typeof previous.repos === "object" ? previous.repos : {};
const catalog = collectRepos();
const todo = (LIMIT > 0 ? catalog.slice(0, LIMIT) : catalog).filter((row) => previousRepos[row.repo]?.status !== "ok");
const auth = headers();
let stopped = false;

const scanned = await mapPool(todo, CONCURRENCY, async (row) => {
  if (stopped) return { ...row, status: "skipped", featured: false };
  const result = await scanRepo(row, auth);
  if (result.status === "rate_limit") stopped = true;
  return result;
});

const repos = { ...previousRepos };
for (const row of scanned) {
  if (row.status === "skipped") continue;
  repos[row.repo] = {
    status: row.status,
    featured: row.featured === true,
    listings: row.listings,
  };
}
for (const row of catalog) {
  if (!repos[row.repo]) continue;
  repos[row.repo] = { ...repos[row.repo], listings: row.listings };
}

const listings = {};
for (const row of catalog) {
  const hit = repos[row.repo];
  const featured = hit?.status === "ok" && hit.featured === true;
  for (const id of row.listings) listings[id] = featured;
}

const featuredCount = Object.values(listings).filter(Boolean).length;
const checked = Object.values(repos).filter((row) => row.status === "ok").length;
const payload = {
  note: "GitHub README badge scan. featured is true only when the README contains justmcp.openany.si/badge or a /badges/ link. Unchecked repos stay false.",
  checked_at: new Date().toISOString().slice(0, 10),
  checked_repos: checked,
  featured_listings: featuredCount,
  repos,
  listings,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, `${JSON.stringify(payload, null, 2)}\n`);
console.log(JSON.stringify({ checked_repos: checked, featured_listings: featuredCount, scanned: scanned.length, stopped }, null, 2));
if (stopped) process.exitCode = 2;
