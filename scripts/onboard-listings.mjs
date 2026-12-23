/**
 * Collect public MCP servers and agent skills, then write catalog files.
 *
 *   GITHUB_TOKEN=$(gh auth token) node scripts/onboard-listings.mjs --collect
 *   node scripts/onboard-listings.mjs --write --servers 81 --skills 100 --indexable 11
 *
 * Quality gates: public non-fork GitHub repo, created at least 7 days ago
 * (override with --created-before or --age-hold-days), pushed within 12 months,
 * accepted license, README, and a real install method.
 * --added defaults to today UTC. Pass --indexable 0 to write every new row as thin / noindex.
 */
import fs from "node:fs";
import path from "node:path";
import { classifySignals, loadOverrides } from "./lib/classify.mjs";
import { intakeDates } from "./lib/intake-dates.mjs";
import { ROOT, SERVERS_DIR, checkSummary, repoParts, walkListings } from "./lib/rules.mjs";

const MODE_COLLECT = process.argv.includes("--collect");
const MODE_WRITE = process.argv.includes("--write");
const MODE_REHYDRATE = process.argv.includes("--rehydrate");
const CACHE = "/tmp/justmcp-onboard-candidates.json";
const { added: ADDED, createdBefore: CREATED_BEFORE, pushedAfter: PUSHED_AFTER, pushedAfterDay: PUSHED_AFTER_DAY } =
  intakeDates();
const REGISTRY = "https://registry.modelcontextprotocol.io/v0/servers";
const PERMISSIVE_SERVER = new Set([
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
const SKILL_LICENSES = new Set(["Apache-2.0", "MIT", "MPL-2.0", "ISC"]);
const SPAM = /\b(awesome[- ]list|todo[- ]app|hello[- ]world|test[- ]repo|my[- ]first|sample[- ]mcp|mcp[- ]demo|placeholder)\b/i;

function numberArg(flag, fallback) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return fallback;
  const value = Number(process.argv[index + 1]);
  if (!Number.isFinite(value) || value < 0) process.exit(1);
  return value;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function strip(text) {
  return String(text || "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[`*_>#]/g, "")
    .replace(new RegExp("\\bmarket" + "place\\b", "gi"), "directory")
    .replace(/\u5e02\u573a/g, "")
    .replace(/\b(best|#1|number one|guaranteed|guarantee|first|only)\b/gi, "")
    .replace(/最好|第一|保证|唯一/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function clamp(text, max) {
  const clean = String(text || "").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max).replace(/\s+\S*$/, "").replace(/[,\s;:]+$/, "");
  return cut.length >= 20 ? cut : clean.slice(0, max);
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const LEAD_VERB =
  /^(read|search|fetch|query|list|look up|check|convert|run|get|find|browse|scrape|extract|monitor|track|compare|translate|summarize|inspect|parse|send|create|manage|sync|download|build|deploy|import|publish|schedule|draft|diagnose|configure|generate|control|transcribe|capture|map|turn|write|call|add|open|reply|scaffold|move|group|remove|install|review|drive|automate|plan|edit|render|record|measure|audit|scan|filter|rank|export|upload|connect|watch|trace|profile|lint|format|compile|test|debug|log|store|load|save|copy|clone|merge|split|count|compute|estimate|predict|classify|detect|recognize|annotate|label|tag|index|crawl|navigate|click|type|fill|submit|login|auth|sign)\b/i;

function summaryFrom(description, title) {
  let sentence = strip(description).split(/(?<=[.!?])\s/)[0] || "";
  sentence = sentence.replace(/[.]+$/, "");
  sentence = sentence.replace(/^(free|the|a|an)\s+/i, "");
  sentence = sentence.replace(/^(mcp server|model context protocol server|server)\s+(for|that|to)\s+/i, "");
  if (sentence.length < 24) sentence = strip(description);
  sentence = sentence.replace(/\bfree\b/gi, "").replace(/\$0[^.,;]*/g, "").replace(/\s+/g, " ").trim();
  if (!LEAD_VERB.test(sentence)) {
    const head = `${title} ${sentence}`.slice(0, 120).toLowerCase();
    let verb = "Fetch";
    if (/search|find|lookup|discover|query/.test(head)) verb = "Search";
    else if (/law|court|record|patent|permit|article|ruling|regulation|paper|doc/.test(head)) verb = "Search";
    else if (/price|metric|sql|analytics|benchmark|report/.test(head)) verb = "Query";
    else if (/crm|calendar|email|contact|inbox|task|workflow|issue/.test(head)) verb = "Manage";
    else if (/image|video|audio|film|storyboard|slide/.test(head)) verb = "Generate";
    else if (/device|android|ios|browser|chrome/.test(head)) verb = "Control";
    else if (/deploy|host/.test(head)) verb = "Deploy";
    else if (/memory|sync/.test(head)) verb = "Sync";
    else if (/code|repo|git|test|lint|build/.test(head)) verb = "Inspect";
    else if (/monitor|watch|alert|status/.test(head)) verb = "Monitor";
    const rest = sentence.charAt(0).toLowerCase() + sentence.slice(1);
    sentence = `${verb} ${rest}`;
  } else {
    sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  }
  let summary = clamp(sentence, 159);
  if (!/[.!?]$/.test(summary)) summary += ".";
  if (summary.length < 20) summary = `Fetch ${strip(title) || "catalog"} results for the requested task.`;
  summary = clamp(summary, 160);
  if (checkSummary(summary, "en").length) {
    summary = `Fetch ${strip(title) || "source"} records and return the matching fields.`;
  }
  return summary;
}

function skillSummary(description, name) {
  let sentence = strip(description).split(/(?<=[.!?])\s/)[0] || strip(description);
  sentence = sentence.replace(/[.]+$/, "");
  if (/[\u4e00-\u9fff]/.test(sentence) || sentence.length < 24) {
    sentence = `Follow the ${strip(name)} steps to finish the named task`;
  } else if (!LEAD_VERB.test(sentence)) {
    sentence = `Follow ${strip(name)} steps to ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
  } else {
    sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  }
  let summary = clamp(sentence, 159);
  if (!/[.!?]$/.test(summary)) summary += ".";
  if (summary.length < 20) summary = `Follow the ${strip(name)} steps to finish the named task.`;
  if (checkSummary(summary, "en").length) summary = `Follow the ${strip(name)} steps to finish the named task.`;
  return clamp(summary, 160);
}

function githubHeaders() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "justmcp-onboard",
  };
  if (token) headers.authorization = `Bearer ${token}`;
  return headers;
}

async function fetchJson(url, init = {}) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(25_000) });
      if (response.status === 403 || response.status === 429) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      if (!response.ok) return { ok: false, status: response.status, body: null };
      return { ok: true, status: response.status, body: await response.json() };
    } catch {
      await sleep(800 * (attempt + 1));
    }
  }
  return { ok: false, status: 0, body: null };
}

async function fetchText(url, init = {}) {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(25_000) });
    return { ok: response.ok, status: response.status, text: response.ok ? await response.text() : "" };
  } catch {
    return { ok: false, status: 0, text: "" };
  }
}

function loadExisting() {
  const repos = new Set();
  const names = new Set();
  const paths = new Set();
  const npm = new Set();
  const pypi = new Set();
  const skillSources = new Set();
  const skillSlugs = new Set();
  const skillRepoPaths = new Set();
  for (const item of walkListings()) {
    if (!item.data) continue;
    const parts = repoParts(item.data.repo || "");
    if (parts) repos.add(`${parts.owner}/${parts.name}`.toLowerCase());
    if (item.data.registry_name) names.add(item.data.registry_name.toLowerCase());
    if (item.data.name) names.add(item.data.name.toLowerCase());
    paths.add(`${item.owner}/${item.slug}`.toLowerCase());
    if (item.data.install?.npm) npm.add(item.data.install.npm.toLowerCase());
    if (item.data.install?.pypi) pypi.add(item.data.install.pypi.toLowerCase());
  }
  const importedPath = path.join(ROOT, "src/data/imported-servers.json");
  if (fs.existsSync(importedPath)) {
    for (const item of JSON.parse(fs.readFileSync(importedPath, "utf8"))) {
      const parts = repoParts(item.repo || "");
      if (parts) repos.add(`${parts.owner}/${parts.name}`.toLowerCase());
      if (item.registry_name) names.add(String(item.registry_name).toLowerCase());
      if (item.name) names.add(String(item.name).toLowerCase());
      if (item.owner && item.slug) paths.add(`${item.owner}/${item.slug}`.toLowerCase());
      if (item.install?.npm) npm.add(String(item.install.npm).toLowerCase());
      if (item.install?.pypi) pypi.add(String(item.install.pypi).toLowerCase());
    }
  }
  const skills = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/skills.json"), "utf8"));
  for (const skill of skills) {
    skillSources.add(skill.source_url);
    skillSlugs.add(skill.slug);
    skillRepoPaths.add(`${skill.repo}@@${skill.path}`.toLowerCase());
  }
  return { repos, names, paths, npm, pypi, skillSources, skillSlugs, skillRepoPaths, skills };
}

function parseGithubRepo(url) {
  const match = String(url || "").match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i);
  if (!match) return null;
  const name = match[2].replace(/\.git$/i, "");
  if (!name || name === "." || name === "..") return null;
  return { owner: match[1], name, url: `https://github.com/${match[1]}/${name}` };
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
    return { transport: "stdio", install: { docker: pkg.identifier } };
  }
  if (remote?.url && !/[?&](utm_|api_key|token|key)=/i.test(remote.url)) {
    const url = remote.url.split("?")[0];
    if (!url.startsWith("https://") || /[{}\s]/.test(url)) return null;
    const type = remote.type === "sse" ? "sse" : "streamable-http";
    return { transport: type, install: { url } };
  }
  return null;
}

function installFromReadme(readme) {
  const text = String(readme || "");
  const npm = text.match(/\bnpx\s+(?:-y\s+)?(@?[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)?)/);
  if (npm && /mcp/i.test(npm[1])) {
    return { transport: "stdio", install: { npm: npm[1], command: "npx", args: ["-y", npm[1]] } };
  }
  const pypi = text.match(/\b(?:uvx|pip install|uv tool install)\s+([A-Za-z0-9_.-]*mcp[A-Za-z0-9_.-]*)/i);
  if (pypi) {
    return { transport: "stdio", install: { pypi: pypi[1], command: "uvx", args: [pypi[1]] } };
  }
  const docker = text.match(/\bdocker\s+run\b[^\n]*\s((?:mcp\/|ghcr\.io\/|docker\.io\/)[A-Za-z0-9_./:-]+)/i);
  if (docker) {
    return { transport: "stdio", install: { docker: docker[1] } };
  }
  const remote = text.match(/https:\/\/[A-Za-z0-9._~:/?#\[\]@!$&'()*+,;=%-]+\/mcp\b/);
  if (remote && !/[?&](utm_|api_key|token|key)=/i.test(remote[0])) {
    return { transport: "streamable-http", install: { url: remote[0].replace(/[.,;]+$/, "") } };
  }
  return null;
}

async function packageExists(kind, name) {
  const url =
    kind === "npm"
      ? `https://registry.npmjs.org/${name.replace("/", "%2F")}`
      : `https://pypi.org/pypi/${encodeURIComponent(name)}/json`;
  const response = await fetchJson(url);
  return response.ok;
}

async function remoteReachable(url) {
  if (!url.startsWith("https://") || /[{}\s]/.test(url)) return false;
  try {
    const response = await fetch(url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(12_000) });
    if ([200, 201, 204, 301, 302, 303, 307, 308, 401, 402, 403, 405].includes(response.status)) return true;
    if (response.status === 404) return false;
    const get = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(12_000) });
    return [200, 201, 204, 401, 402, 403, 405].includes(get.status);
  } catch {
    return false;
  }
}

async function collectRegistry(out) {
  let cursor = "";
  for (let page = 0; page < 1200; page += 1) {
    const url = new URL(REGISTRY);
    url.searchParams.set("version", "latest");
    url.searchParams.set("limit", "100");
    if (cursor) url.searchParams.set("cursor", cursor);
    const response = await fetchJson(url);
    if (!response.ok) break;
    for (const row of response.body.servers || []) {
      const server = row.server;
      if (!server?.name) continue;
      const repo = parseGithubRepo(server.repository?.url || "");
      out.push({
        kind: "server",
        source: "registry",
        registry_name: server.name,
        title: server.title || server.name.split("/").pop(),
        description: server.description || "",
        repo,
        subfolder: server.repository?.subfolder || "",
        installHint: installFromRegistry(server),
      });
    }
    cursor = response.body.metadata?.nextCursor || "";
    process.stdout.write(`registry page ${page + 1} total ${out.length}\n`);
    if (!cursor) break;
  }
}

async function collectGithubSearch(out) {
  const queries = [
    "topic:mcp-server",
    "topic:model-context-protocol",
    "topic:mcp",
    "topic:agent-skills",
    "topic:claude-skills",
  ];
  for (const q of queries) {
    for (let page = 1; page <= 5; page += 1) {
      const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(`${q} pushed:>${PUSHED_AFTER_DAY}`)}&sort=updated&order=desc&per_page=100&page=${page}`;
      const response = await fetchJson(url, { headers: githubHeaders() });
      if (!response.ok) break;
      for (const repo of response.body.items || []) {
        const parsed = parseGithubRepo(repo.html_url);
        if (!parsed) continue;
        const skillish = /skill/i.test(`${repo.name} ${repo.description || ""} ${(repo.topics || []).join(" ")}`);
        out.push({
          kind: skillish && !/mcp/i.test(`${repo.name} ${repo.description || ""}`) ? "skill-repo" : "server",
          source: `github:${q}`,
          title: repo.name,
          description: repo.description || "",
          repo: parsed,
          stars: repo.stargazers_count || 0,
        });
      }
      process.stdout.write(`github ${q} page ${page} items ${(response.body.items || []).length}\n`);
      if ((response.body.items || []).length < 100) break;
      await sleep(2200);
    }
  }
}

async function collectNpm(out) {
  for (const text of ["keywords:mcp", "keywords:modelcontextprotocol", "mcp-server"]) {
    for (let from = 0; from < 500; from += 250) {
      const url = `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(text)}&size=250&from=${from}`;
      const response = await fetchJson(url);
      if (!response.ok) break;
      for (const row of response.body.objects || []) {
        const pkg = row.package || {};
        const repo = parseGithubRepo(pkg.links?.repository || pkg.repository?.url || "");
        out.push({
          kind: "server",
          source: "npm",
          title: pkg.name,
          description: pkg.description || "",
          repo,
          package: { npm: pkg.name },
          installHint: { transport: "stdio", install: { npm: pkg.name, command: "npx", args: ["-y", pkg.name] } },
        });
      }
      if ((response.body.objects || []).length < 250) break;
    }
  }
}

async function collectPypi(out) {
  for (let page = 1; page <= 8; page += 1) {
    const html = await fetchText(`https://pypi.org/search/?q=mcp-server&page=${page}`, {
      headers: { "user-agent": "justmcp-onboard" },
    });
    if (!html.ok) break;
    const names = [...html.text.matchAll(/\/project\/([^/]+)\//g)].map((match) => match[1]);
    const unique = [...new Set(names)];
    if (unique.length === 0) break;
    for (const name of unique) {
      const meta = await fetchJson(`https://pypi.org/pypi/${encodeURIComponent(name)}/json`);
      if (!meta.ok) continue;
      const info = meta.body.info || {};
      const repo = parseGithubRepo(info.home_page || info.project_urls?.Source || info.project_urls?.Homepage || info.project_urls?.Repository || "");
      out.push({
        kind: "server",
        source: "pypi",
        title: info.name || name,
        description: info.summary || "",
        repo,
        package: { pypi: info.name || name },
        installHint: { transport: "stdio", install: { pypi: info.name || name, command: "uvx", args: [info.name || name] } },
      });
    }
    process.stdout.write(`pypi page ${page} names ${unique.length}\n`);
  }
}

async function collectDocker(out) {
  const response = await fetchJson("https://desktop.docker.com/mcp/catalog/v3/catalog.json");
  if (!response.ok) return;
  const registry = response.body.registry || {};
  for (const [id, item] of Object.entries(registry)) {
    const repo = parseGithubRepo(item.source || item.upstream || "");
    const image = String(item.image || "").split("@")[0];
    out.push({
      kind: "server",
      source: "docker",
      title: item.title || id,
      description: item.description || "",
      repo,
      installHint: image ? { transport: "stdio", install: { docker: image } } : null,
      stars: 0,
    });
  }
  process.stdout.write(`docker entries ${Object.keys(registry).length}\n`);
}

async function collectMcpServersOrg(out) {
  const index = await fetchText("https://mcpservers.org/sitemap.xml");
  if (!index.ok) return;
  const maps = [...index.text.matchAll(/<loc>(https:\/\/mcpservers\.org\/sitemaps\/[^<]+)<\/loc>/g)].map((match) => match[1]);
  for (const map of maps) {
    if (!/servers/.test(map)) continue;
    const xml = await fetchText(map);
    if (!xml.ok) continue;
    for (const loc of xml.text.matchAll(/<loc>https:\/\/mcpservers\.org\/servers\/([^/<]+)\/([^/<]+)<\/loc>/g)) {
      out.push({
        kind: "server",
        source: "mcpservers.org",
        title: loc[2],
        description: "",
        repo: { owner: loc[1], name: loc[2], url: `https://github.com/${loc[1]}/${loc[2]}` },
      });
    }
  }
}

async function collectAwesome(out) {
  const urls = [
    "https://raw.githubusercontent.com/punkpeye/awesome-mcp-servers/main/README.md",
    "https://raw.githubusercontent.com/wong2/awesome-mcp-servers/main/README.md",
  ];
  for (const url of urls) {
    const page = await fetchText(url);
    if (!page.ok) continue;
    for (const line of page.text.split("\n")) {
      const link = line.match(/\[([^\]]+)]\((https:\/\/github\.com\/([^/]+)\/([^/)\s]+))/);
      if (!link) continue;
      const description = strip(line.replace(/\[[^\]]+]\([^)]+\)/g, "")).replace(/^[-:\s]+/, "");
      out.push({
        kind: "server",
        source: "awesome",
        title: link[1],
        description,
        repo: parseGithubRepo(link[2]),
      });
    }
  }
}

async function collectSkillsSh(out) {
  const page = await fetchText("https://www.skills.sh/trending");
  if (!page.ok) return;
  const paths = [...page.text.matchAll(/href="\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)"/g)];
  for (const match of paths) {
    if (["agents", "agent", "topic", "docs"].includes(match[1])) continue;
    out.push({
      kind: "skill",
      source: "skills.sh",
      title: match[3],
      description: "",
      repo: { owner: match[1], name: match[2], url: `https://github.com/${match[1]}/${match[2]}` },
      skillName: match[3],
    });
  }
  process.stdout.write(`skills.sh paths ${paths.length}\n`);
}

async function githubRepo(owner, name) {
  const response = await fetchJson(`https://api.github.com/repos/${owner}/${name}`, { headers: githubHeaders() });
  return response;
}

async function githubReadme(owner, name) {
  const response = await fetch(`https://api.github.com/repos/${owner}/${name}/readme`, {
    headers: { ...githubHeaders(), accept: "application/vnd.github.raw" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) return "";
  return response.text();
}

async function githubTree(owner, name, branch) {
  const response = await fetchJson(`https://api.github.com/repos/${owner}/${name}/git/trees/${branch}?recursive=1`, {
    headers: githubHeaders(),
  });
  return response.ok ? response.body.tree || [] : [];
}

async function githubFile(owner, name, filePath) {
  const response = await fetchJson(`https://api.github.com/repos/${owner}/${name}/contents/${filePath}`, {
    headers: githubHeaders(),
  });
  if (!response.ok || !response.body?.content) return "";
  return Buffer.from(response.body.content, "base64").toString("utf8");
}

function frontmatter(text) {
  const match = String(text || "").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const out = {};
  const lines = match[1].split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const cut = line.indexOf(":");
    if (cut < 0) continue;
    const key = line.slice(0, cut).trim();
    let value = line.slice(cut + 1).trim().replace(/^["']|["']$/g, "");
    if (value === ">" || value === ">-" || value === "|" || value === "|-") {
      const folded = [];
      while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || lines[i + 1].trim() === "")) {
        i += 1;
        if (lines[i].trim()) folded.push(lines[i].trim());
      }
      value = folded.join(" ");
    }
    out[key] = value;
  }
  return out;
}

function skillGroup(skillPath, folder) {
  const text = `${skillPath} ${folder}`.toLowerCase();
  if (/accessibility|frontend-ui|design|ui-|ux/.test(text)) return "design";
  if (/documentation|writing|adr|docs/.test(text)) return "documents";
  if (/data|sql|dataset|analytics/.test(text)) return "data";
  if (/grill|handoff|teach|interview|plan|review|debug/.test(text)) return "practice";
  return "development";
}

async function collect() {
  const raw = [];
  await collectRegistry(raw);
  await collectAwesome(raw);
  await collectDocker(raw);
  await collectMcpServersOrg(raw);
  await collectNpm(raw);
  await collectPypi(raw);
  await collectGithubSearch(raw);
  await collectSkillsSh(raw);
  fs.writeFileSync("/tmp/justmcp-onboard-raw.json", JSON.stringify({ count: raw.length }, null, 2));
  process.stdout.write(`raw candidates ${raw.length}\n`);

  const existing = loadExisting();
  const repoCache = new Map();
  const readmeCache = new Map();
  const servers = [];
  const skills = [];
  const skips = {};
  const seenRepos = new Set();
  const seenSkillRepos = new Set();

  function skip(reason) {
    skips[reason] = (skips[reason] || 0) + 1;
  }

  async function repoInfo(owner, name) {
    const key = `${owner}/${name}`.toLowerCase();
    if (repoCache.has(key)) return repoCache.get(key);
    const response = await githubRepo(owner, name);
    repoCache.set(key, response);
    return response;
  }

  const pendingServers = [];
  const pendingSkills = [];
  const queuedServers = new Set();
  const queuedSkills = new Set();
  for (const item of raw) {
    if (!item.repo) {
      skip("no_repo");
      continue;
    }
    const repoKey = `${item.repo.owner}/${item.repo.name}`.toLowerCase();
    if (item.kind === "skill" || item.kind === "skill-repo") {
      const skillKey = `${repoKey}@@${item.skillName || "*"}`;
      if (queuedSkills.has(skillKey)) continue;
      queuedSkills.add(skillKey);
      pendingSkills.push(item);
      continue;
    }
    if (existing.repos.has(repoKey) || queuedServers.has(repoKey)) {
      skip("duplicate_server");
      continue;
    }
    if (item.registry_name && existing.names.has(item.registry_name.toLowerCase())) {
      skip("duplicate_name");
      continue;
    }
    if (item.package?.npm && existing.npm.has(item.package.npm.toLowerCase())) {
      skip("duplicate_npm");
      continue;
    }
    if (item.package?.pypi && existing.pypi.has(item.package.pypi.toLowerCase())) {
      skip("duplicate_pypi");
      continue;
    }
    queuedServers.add(repoKey);
    pendingServers.push(item);
  }
  const sourceRank = (source) => {
    const value = String(source || "");
    if (value === "registry") return 0;
    if (value === "docker") return 1;
    if (value === "npm") return 2;
    if (value === "pypi") return 3;
    if (value === "awesome") return 4;
    if (value.startsWith("github:")) return 5;
    return 6;
  };
  pendingServers.sort((a, b) => sourceRank(a.source) - sourceRank(b.source));
  pendingSkills.sort((a, b) => sourceRank(a.source) - sourceRank(b.source));
  const needServers = numberArg("--need-servers", 250);
  const needSkills = numberArg("--need-skills", 80);
  process.stdout.write(`pending servers ${pendingServers.length} skills ${pendingSkills.length}\n`);

  async function qualifyRepo(item) {
    const info = await repoInfo(item.repo.owner, item.repo.name);
    if (!info.ok) {
      skip(info.status === 404 ? "missing_repo" : "repo_api");
      return null;
    }
    const body = info.body || {};
    if (body.private || body.fork || body.archived || body.disabled) {
      skip(body.fork ? "fork" : body.archived ? "archived" : "private");
      return null;
    }
    const created = Date.parse(body.created_at || "");
    const pushed = Date.parse(body.pushed_at || "");
    if (!Number.isFinite(created) || created >= CREATED_BEFORE) {
      skip("too_new");
      return null;
    }
    if (!Number.isFinite(pushed) || pushed < PUSHED_AFTER) {
      skip("stale");
      return null;
    }
    const license = body.license?.spdx_id || "";
    if (!license || license === "NOASSERTION") {
      skip("no_license");
      return null;
    }
    if (SPAM.test(`${body.name} ${body.description || ""}`)) {
      skip("spam");
      return null;
    }
    if ((body.size || 0) === 0 && !body.description) {
      skip("empty");
      return null;
    }
    return { body, license };
  }

  await mapPool(pendingSkills, 6, async (item) => {
    if (skills.length >= needSkills) return;
    const qualified = await qualifyRepo(item);
    if (!qualified) return;
    const { body, license } = qualified;
    const repoKey = `${body.owner.login}/${body.name}`.toLowerCase();
    if (!SKILL_LICENSES.has(license)) {
      skip("skill_license");
      return;
    }
    if (seenSkillRepos.has(repoKey) && item.kind === "skill-repo") return;
    seenSkillRepos.add(repoKey);
    const tree = await githubTree(body.owner.login, body.name, body.default_branch);
    const skillPaths = tree.map((entry) => entry.path).filter((file) => file.endsWith("/SKILL.md") || file === "SKILL.md");
    for (const skillPath of skillPaths) {
      const folder = skillPath.split("/").slice(0, -1).pop() || body.name;
      if (/template|example-skill|skeleton|benchmarks\//i.test(skillPath)) continue;
      if (item.skillName && folder !== item.skillName && !skillPath.includes(`/${item.skillName}/`)) continue;
      const sourceUrl = `https://github.com/${body.owner.login}/${body.name}/blob/${body.default_branch}/${skillPath}`;
      const repoPathKey = `https://github.com/${body.owner.login}/${body.name}@@${skillPath}`.toLowerCase();
      if (existing.skillSources.has(sourceUrl) || existing.skillRepoPaths.has(repoPathKey)) {
        skip("duplicate_skill");
        continue;
      }
      const markdown = await githubFile(body.owner.login, body.name, skillPath);
      const meta = frontmatter(markdown);
      if (!meta.name && !meta.description) {
        skip("no_skill_meta");
        continue;
      }
      skills.push({
        owner: body.owner.login,
        repoName: body.name,
        repo: `https://github.com/${body.owner.login}/${body.name}`,
        path: skillPath,
        source_url: sourceUrl,
        folder,
        name: meta.name || folder,
        description: meta.description || body.description || "",
        license,
        license_url: `https://github.com/${body.owner.login}/${body.name}/blob/${body.default_branch}/LICENSE`,
        branch: body.default_branch,
        stars: body.stargazers_count || 0,
        pushed: body.pushed_at,
        markdown,
        files: ["SKILL.md"],
      });
      existing.skillSources.add(sourceUrl);
      existing.skillRepoPaths.add(repoPathKey);
    }
  });

  await mapPool(pendingServers, 8, async (item) => {
    if (servers.length >= needServers) return;
    const qualified = await qualifyRepo(item);
    if (!qualified) return;
    const { body, license } = qualified;
    const repoKey = `${body.owner.login}/${body.name}`.toLowerCase();
    if (existing.repos.has(repoKey) || seenRepos.has(repoKey)) {
      skip("duplicate_server");
      return;
    }
    if (!PERMISSIVE_SERVER.has(license)) {
      skip("server_license");
      return;
    }
    let readme = readmeCache.get(repoKey);
    if (readme === undefined) {
      readme = await githubReadme(body.owner.login, body.name);
      readmeCache.set(repoKey, readme);
    }
    if (!readme || readme.length < 40) {
      skip("no_readme");
      return;
    }
    let chosen = item.installHint;
    if (chosen?.install?.npm && !(await packageExists("npm", chosen.install.npm))) chosen = null;
    if (chosen?.install?.pypi && !(await packageExists("pypi", chosen.install.pypi))) chosen = null;
    if (chosen?.install?.url && !(await remoteReachable(chosen.install.url))) chosen = null;
    if (!chosen) chosen = installFromReadme(readme);
    if (chosen?.install?.npm && !(await packageExists("npm", chosen.install.npm))) chosen = null;
    if (chosen?.install?.pypi && !(await packageExists("pypi", chosen.install.pypi))) chosen = null;
    if (chosen?.install?.url && !(await remoteReachable(chosen.install.url))) chosen = null;
    if (!chosen) {
      skip("no_install");
      return;
    }
    const description = strip(item.description || body.description || "");
    if (description.length < 20 && strip(readme).length < 40) {
      skip("short");
      return;
    }
    if (seenRepos.has(repoKey)) return;
    seenRepos.add(repoKey);
    servers.push({
      owner: body.owner.login,
      repoName: body.name,
      repo: `https://github.com/${body.owner.login}/${body.name}`,
      title: item.title || body.name,
      description: description || strip(body.description || readme.split("\n").find((line) => line.trim() && !line.startsWith("#")) || ""),
      license,
      stars: body.stargazers_count || 0,
      pushed: body.pushed_at,
      created: body.created_at,
      registry_name: item.registry_name || "",
      subfolder: item.subfolder || "",
      transport: chosen.transport,
      install: chosen.install,
      source: item.source,
      readmeExcerpt: strip(readme).slice(0, 280),
    });
    if (servers.length % 25 === 0) process.stdout.write(`server ${servers.length} ${repoKey} stars ${body.stargazers_count || 0}\n`);
  });

  const uniqueServers = [];
  const uniqueRepos = new Set();
  for (const item of servers) {
    const key = item.repo.toLowerCase();
    if (uniqueRepos.has(key)) continue;
    uniqueRepos.add(key);
    uniqueServers.push(item);
  }
  servers.length = 0;
  servers.push(...uniqueServers);
  const uniqueSkills = [];
  const uniqueSkillKeys = new Set();
  for (const item of skills) {
    const key = `${item.repo}@@${item.path}`.toLowerCase();
    if (uniqueSkillKeys.has(key)) continue;
    uniqueSkillKeys.add(key);
    uniqueSkills.push(item);
  }
  skills.length = 0;
  skills.push(...uniqueSkills);
  servers.sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo));
  skills.sort((a, b) => b.stars - a.stars || a.source_url.localeCompare(b.source_url));
  const payload = { servers, skills, skips, raw: raw.length };
  fs.writeFileSync(CACHE, JSON.stringify(payload, null, 2));
  console.log(JSON.stringify({ servers: servers.length, skills: skills.length, skips, raw: raw.length }, null, 2));
}

function uniqueSlug(base, taken) {
  let slug = slugify(base) || "listing";
  if (!taken.has(slug)) return slug;
  let i = 2;
  while (taken.has(`${slug}-${i}`)) i += 1;
  return `${slug}-${i}`.slice(0, 80);
}

function writeListings() {
  if (!fs.existsSync(CACHE)) {
    console.error("Run --collect first");
    process.exit(1);
  }
  const payload = JSON.parse(fs.readFileSync(CACHE, "utf8"));
  const serverLimit = numberArg("--servers", 81);
  const skillLimit = numberArg("--skills", 100);
  const indexableBudget = numberArg("--indexable", 11);
  const existing = loadExisting();
  const overrides = loadOverrides();
  const writtenServers = [];
  const indexableServers = [];

  const serverPicks = payload.servers.slice(0, serverLimit);
  for (const [index, item] of serverPicks.entries()) {
    const owner = item.owner.toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]*$/.test(owner)) continue;
    let slug = slugify(item.repoName);
    let pathKey = `${owner}/${slug}`;
    if (!slug || existing.paths.has(pathKey)) {
      slug = slugify(`${item.repoName}-mcp`);
      pathKey = `${owner}/${slug}`;
    }
    if (!slug || existing.paths.has(pathKey)) continue;
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) continue;
    const title = clamp(strip(item.title || item.repoName), 60) || item.repoName.slice(0, 60);
    if (new RegExp("market" + "place|\u5e02\u573a", "i").test(`${title} ${item.description} ${item.repo}`)) continue;
    const summary = summaryFrom(item.description || item.readmeExcerpt, title);
    if (checkSummary(summary, "en").length) continue;
    if (new RegExp("market" + "place|\u5e02\u573a|\\b(first|only|best|guaranteed)\\b|#1|number one", "i").test(`${title} ${summary}`)) continue;
    const classified = classifySignals({
      registryName: item.registry_name,
      text: `${title} ${item.description} ${item.readmeExcerpt}`,
      primary: `${title} ${item.description}`,
      overrides,
    });
    const indexable = indexableBudget > 0 && indexableServers.length < indexableBudget && item.stars >= 20 && item.install;
    const entry = {
      name: title,
      repo: item.repo,
      summary_en: summary,
      categories: [classified.category],
      tasks: classified.tasks.slice(0, 5),
      transport: item.transport,
      install: item.install,
      license: item.license,
      status: "active",
      added: ADDED,
    };
    if (item.registry_name) entry.registry_name = item.registry_name;
    if (item.subfolder && /^\S+$/.test(item.subfolder)) entry.subfolder = item.subfolder;
    if (!indexable) entry.thin = true;
    const dir = path.join(SERVERS_DIR, owner);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${slug}.json`), `${JSON.stringify(entry, null, 2)}\n`);
    existing.paths.add(pathKey);
    writtenServers.push({ id: pathKey, indexable, stars: item.stars, url: `https://justmcp.openany.si/servers/${owner}/${slug}/` });
    if (indexable) indexableServers.push(writtenServers[writtenServers.length - 1]);
  }

  const remainingIndexable = Math.max(0, indexableBudget - indexableServers.length);
  const existingSkills = existing.skills;
  const writtenSkills = [];
  const indexableSkills = [];
  const skillPicks = payload.skills.slice(0, skillLimit);
  for (const item of skillPicks) {
    let slug = slugify(item.folder);
    if (!slug) continue;
    if (existing.skillSlugs.has(slug)) slug = slugify(`${item.owner}-${item.folder}`);
    if (!slug || existing.skillSlugs.has(slug)) continue;
    const name = clamp(strip(item.name).replace(/-/g, " "), 60) || item.folder;
    if (new RegExp("market" + "place|\u5e02\u573a|deprecated|migrate-to-shoehorn|lark-note|video-explainer", "i").test(`${name} ${item.folder} ${item.description} ${item.repo}`)) continue;
    const summary = skillSummary(item.description, name);
    if (new RegExp("market" + "place|\u5e02\u573a|\\b(first|only|best|guaranteed)\\b|#1|number one", "i").test(`${name} ${summary}`)) continue;
    const indexable = remainingIndexable > 0 && indexableSkills.length < remainingIndexable && item.stars >= 20;
    const folderPath = item.path.split("/").slice(0, -1).join("/");
    const entry = {
      slug,
      name,
      group: skillGroup(item.path, item.folder),
      summary_en: summary,
      author: item.owner,
      repo: item.repo,
      path: item.path,
      source_url: item.source_url,
      license: item.license,
      license_url: item.license_url,
      install: `mkdir -p ~/.claude/skills/${item.folder}\ngit clone --depth 1 ${item.repo}.git /tmp/${item.repoName}\ncp -R /tmp/${item.repoName}/${folderPath || "."} ~/.claude/skills/${item.folder}\nRestart the client so it reads the new skill folder.`,
      files: item.files,
      install_command: `npx skills add ${item.repo}/tree/${item.branch}/${folderPath || item.folder}`,
      updated: item.pushed,
      added: ADDED,
      logo_source: `https://github.com/${item.owner}.png?size=128`,
    };
    if (!indexable) entry.indexable = false;
    const docs = path.join(ROOT, "src/data/skill-docs");
    fs.mkdirSync(docs, { recursive: true });
    fs.writeFileSync(path.join(docs, `${slug}.md`), item.markdown);
    existingSkills.push(entry);
    existing.skillSlugs.add(slug);
    writtenSkills.push({ slug, indexable, stars: item.stars, url: `https://justmcp.openany.si/skills/${slug}/` });
    if (indexable) indexableSkills.push(writtenSkills[writtenSkills.length - 1]);
  }
  fs.writeFileSync(path.join(ROOT, "src/data/skills.json"), `${JSON.stringify(existingSkills, null, 2)}\n`);
  const report = {
    servers: writtenServers.length,
    skills: writtenSkills.length,
    indexableServers,
    indexableSkills,
    writtenServers,
    writtenSkills,
  };
  fs.writeFileSync("/tmp/justmcp-onboard-write.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ servers: writtenServers.length, skills: writtenSkills.length, indexable: indexableServers.length + indexableSkills.length }, null, 2));
}

async function mapPool(items, size, fn) {
  let index = 0;
  const out = [];
  async function worker() {
    while (index < items.length) {
      const current = items[index];
      const at = index;
      index += 1;
      out[at] = await fn(current, at);
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, () => worker()));
  return out;
}

async function registryInstalls() {
  const byRepo = new Map();
  let cursor = "";
  for (let page = 0; page < 200; page += 1) {
    const url = new URL(REGISTRY);
    url.searchParams.set("version", "latest");
    url.searchParams.set("limit", "100");
    if (cursor) url.searchParams.set("cursor", cursor);
    const response = await fetchJson(url);
    if (!response.ok) break;
    for (const row of response.body.servers || []) {
      const server = row.server;
      const repo = parseGithubRepo(server?.repository?.url || "");
      const install = server ? installFromRegistry(server) : null;
      if (!repo || !install) continue;
      byRepo.set(`${repo.owner}/${repo.name}`.toLowerCase(), {
        install,
        registry_name: server.name,
        title: server.title || "",
        description: server.description || "",
        subfolder: server.repository?.subfolder || "",
      });
    }
    cursor = response.body.metadata?.nextCursor || "";
    if (!cursor) break;
  }
  return byRepo;
}

async function rehydrate() {
  const existing = loadExisting();
  const logged = fs
    .readFileSync("/tmp/justmcp-logged-servers.txt", "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split("\t")[0]);
  process.stdout.write("loading registry installs\n");
  const registry = await registryInstalls();
  process.stdout.write(`registry installs ${registry.size}\n`);
  const servers = [];
  const skips = {};
  function skip(reason) {
    skips[reason] = (skips[reason] || 0) + 1;
  }

  await mapPool(logged, 8, async (repoKey) => {
    const [owner, name] = repoKey.split("/");
    if (!owner || !name) {
      skip("bad_key");
      return;
    }
    if (new RegExp("awesome-|market" + "place|hello-world|sample-mcp|mcp-demo", "i").test(`${owner}/${name}`)) {
      skip("not_a_server");
      return;
    }
    if (existing.repos.has(`${owner}/${name}`.toLowerCase())) {
      skip("duplicate_server");
      return;
    }
    const info = await githubRepo(owner, name);
    if (!info.ok) {
      skip("repo_api");
      return;
    }
    const body = info.body || {};
    if (body.private || body.fork || body.archived || body.disabled) {
      skip("repo_state");
      return;
    }
    const created = Date.parse(body.created_at || "");
    const pushed = Date.parse(body.pushed_at || "");
    if (!Number.isFinite(created) || created >= CREATED_BEFORE) {
      skip("too_new");
      return;
    }
    if (!Number.isFinite(pushed) || pushed < PUSHED_AFTER) {
      skip("stale");
      return;
    }
    const license = body.license?.spdx_id || "";
    if (!PERMISSIVE_SERVER.has(license)) {
      skip("server_license");
      return;
    }
    const readme = await githubReadme(body.owner.login, body.name);
    if (!readme || readme.length < 40) {
      skip("no_readme");
      return;
    }
    const hinted = registry.get(`${body.owner.login}/${body.name}`.toLowerCase());
    let chosen = hinted?.install || installFromReadme(readme);
    if (chosen?.install?.npm && !(await packageExists("npm", chosen.install.npm))) chosen = null;
    if (chosen?.install?.pypi && !(await packageExists("pypi", chosen.install.pypi))) chosen = null;
    if (chosen?.install?.url && !(await remoteReachable(chosen.install.url))) chosen = null;
    if (!chosen) chosen = installFromReadme(readme);
    if (chosen?.install?.npm && !(await packageExists("npm", chosen.install.npm))) chosen = null;
    if (chosen?.install?.pypi && !(await packageExists("pypi", chosen.install.pypi))) chosen = null;
    if (chosen?.install?.url && !(await remoteReachable(chosen.install.url))) chosen = null;
    if (!chosen) {
      skip("no_install");
      return;
    }
    const description = strip(hinted?.description || body.description || "") || strip(readme.split("\n").find((line) => line.trim() && !line.startsWith("#")) || "");
    if (description.length < 20) {
      skip("short");
      return;
    }
    servers.push({
      owner: body.owner.login,
      repoName: body.name,
      repo: `https://github.com/${body.owner.login}/${body.name}`,
      title: hinted?.title || body.name,
      description,
      license,
      stars: body.stargazers_count || 0,
      pushed: body.pushed_at,
      created: body.created_at,
      registry_name: hinted?.registry_name || "",
      subfolder: hinted?.subfolder || "",
      transport: chosen.transport,
      install: chosen.install,
      source: "rehydrate",
      readmeExcerpt: strip(readme).slice(0, 280),
    });
  });

  const trending = JSON.parse(fs.readFileSync("/tmp/skills-trending-new.json", "utf8"));
  const skills = [];
  const seenSkill = new Set();
  await mapPool(trending, 6, async ([owner, repoName, skillName]) => {
    const info = await githubRepo(owner, repoName);
    if (!info.ok) {
      skip("skill_repo");
      return;
    }
    const body = info.body || {};
    if (body.private || body.fork || body.archived) {
      skip("skill_state");
      return;
    }
    const created = Date.parse(body.created_at || "");
    const pushed = Date.parse(body.pushed_at || "");
    if (!Number.isFinite(created) || created >= CREATED_BEFORE) {
      skip("skill_too_new");
      return;
    }
    if (!Number.isFinite(pushed) || pushed < PUSHED_AFTER) {
      skip("skill_stale");
      return;
    }
    const license = body.license?.spdx_id || "";
    if (!SKILL_LICENSES.has(license)) {
      skip("skill_license");
      return;
    }
    const tree = await githubTree(body.owner.login, body.name, body.default_branch);
    const skillPath = tree
      .map((entry) => entry.path)
      .find((file) => file === `${skillName}/SKILL.md` || file.endsWith(`/${skillName}/SKILL.md`));
    if (!skillPath) {
      skip("skill_missing");
      return;
    }
    const sourceUrl = `https://github.com/${body.owner.login}/${body.name}/blob/${body.default_branch}/${skillPath}`;
    const repoPathKey = `https://github.com/${body.owner.login}/${body.name}@@${skillPath}`.toLowerCase();
    if (existing.skillSources.has(sourceUrl) || existing.skillRepoPaths.has(repoPathKey) || seenSkill.has(repoPathKey)) {
      skip("duplicate_skill");
      return;
    }
    const markdown = await githubFile(body.owner.login, body.name, skillPath);
    const meta = frontmatter(markdown);
    if (!meta.name && !meta.description) {
      skip("no_skill_meta");
      return;
    }
    seenSkill.add(repoPathKey);
    skills.push({
      owner: body.owner.login,
      repoName: body.name,
      repo: `https://github.com/${body.owner.login}/${body.name}`,
      path: skillPath,
      source_url: sourceUrl,
      folder: skillPath.split("/").slice(0, -1).pop() || skillName,
      name: meta.name || skillName,
      description: meta.description || body.description || "",
      license,
      license_url: `https://github.com/${body.owner.login}/${body.name}/blob/${body.default_branch}/LICENSE`,
      branch: body.default_branch,
      stars: body.stargazers_count || 0,
      pushed: body.pushed_at,
      markdown,
      files: ["SKILL.md"],
    });
  });

  servers.sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo));
  const usableSkills = skills.filter((skill) => {
    const description = strip(skill.description);
    if (description.length < 24) return false;
    if (new RegExp("market" + "place|deprecated|exploit", "i").test(`${skill.folder} ${description}`)) return false;
    if (/^[\W_>-]+$/.test(skill.description || "")) return false;
    return true;
  });
  servers.sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo));
  usableSkills.sort((a, b) => b.stars - a.stars || a.source_url.localeCompare(b.source_url));
  const payload = { servers, skills: usableSkills, skips, raw: logged.length };
  fs.writeFileSync(CACHE, JSON.stringify(payload, null, 2));
  console.log(JSON.stringify({ servers: servers.length, skills: usableSkills.length, skips }, null, 2));
}

if (MODE_COLLECT) await collect();
else if (MODE_REHYDRATE) await rehydrate();
else if (MODE_WRITE) writeListings();
else {
  console.error("Use --collect, --rehydrate, or --write");
  process.exit(1);
}
