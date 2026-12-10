/**
 * Refresh env defaults from the registry and store a short README excerpt.
 * One-off companion to scripts/import-registry.mjs. Does not rewrite curated servers/.
 */
import fs from "node:fs";
import path from "node:path";
import { fetchGithubReadme } from "./lib/github.mjs";
import { ROOT, repoParts } from "./lib/rules.mjs";

const file = path.join(ROOT, "src/data/imported-servers.json");
const rows = JSON.parse(fs.readFileSync(file, "utf8"));

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function excerpt(markdown) {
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

function envFrom(variables) {
  if (!Array.isArray(variables)) return [];
  const env = [];
  for (const variable of variables) {
    if (!variable?.name || !/^[A-Z][A-Z0-9_]*$/.test(variable.name)) continue;
    const secret = Boolean(variable.isSecret);
    const match = String(variable.description || "").match(/\bDefault:\s*(.+)$/i);
    const fallback = (typeof variable.default === "string" && variable.default.trim()) || (match ? match[1].trim().replace(/[.\s]+$/, "") : "");
    const description = String(variable.description || "")
      .replace(/\s*\bDefault:\s*.+$/i, "")
      .replace(/\s+/g, " ")
      .trim();
    const item = {
      name: variable.name,
      secret,
      required: Boolean(variable.isRequired),
      description: description || "Set this in the client. Do not commit the value.",
    };
    if (!secret && fallback) item.default = fallback;
    env.push(item);
  }
  return env;
}

let envUpdated = 0;
for (const row of rows) {
  if (!row.install?.env?.length || !row.source_url) continue;
  await sleep(40);
  try {
    const response = await fetch(row.source_url, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) continue;
    const body = await response.json();
    const server = body.server || body;
    const pkg = (server.packages || []).find((item) => Array.isArray(item.environmentVariables) && item.environmentVariables.length);
    const next = envFrom(pkg?.environmentVariables);
    if (!next.length) continue;
    row.install.env = next;
    envUpdated += 1;
  } catch {
    /* keep the existing env list */
  }
}

const headers = { accept: "application/vnd.github+json", "user-agent": "justmcp-import" };
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
if (token) headers.authorization = `Bearer ${token}`;

const byRepo = new Map();
for (const row of rows) {
  const parts = repoParts(row.repo || "");
  if (!parts) continue;
  const key = `${parts.owner}/${parts.name}`.toLowerCase();
  if (!byRepo.has(key)) byRepo.set(key, { owner: parts.owner, name: parts.name, rows: [] });
  byRepo.get(key).rows.push(row);
}

let readmes = 0;
for (const group of byRepo.values()) {
  await sleep(60);
  const readme = await fetchGithubReadme(group.owner, group.name, headers);
  if (readme.kind === "rate_limit") {
    console.error("GitHub rate limit");
    break;
  }
  if (readme.kind !== "ok" || !readme.body?.content) continue;
  const raw = Buffer.from(String(readme.body.content), "base64").toString("utf8");
  const note = excerpt(raw);
  if (!note) continue;
  const url = `https://github.com/${group.owner}/${group.name}#readme`;
  for (const row of group.rows) {
    row.readme_excerpt = note;
    row.readme_url = url;
  }
  readmes += 1;
}

fs.writeFileSync(file, `${JSON.stringify(rows, null, 2)}\n`);
console.log(JSON.stringify({ envUpdated, repos: byRepo.size, readmes }));
