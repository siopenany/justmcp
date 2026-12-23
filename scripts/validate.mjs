import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import Ajv from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { fetchGithubReadme, fetchGithubRepo } from "./lib/github.mjs";
import { listingsTouchedByPullRequest } from "./lib/validate-scope.mjs";
import { addedListingFiles, contactEmailFailure, readPullRequestContext } from "./lib/contact-email.mjs";
import {
  ROOT,
  checkLinks,
  checkSummary,
  findDuplicates,
  loadSchema,
  pathErrors,
  repoParts,
  walkListings,
} from "./lib/rules.mjs";

const args = new Set(process.argv.slice(2));
const online = args.has("--online");
const prMode = args.has("--pr");

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(loadSchema());

const failures = [];
const warnings = [];

function fail(message) {
  failures.push(message);
}

function warn(message) {
  warnings.push(message);
}

function categoriesMatchSchema() {
  const categories = JSON.parse(fs.readFileSync(path.join(ROOT, "data/categories.json"), "utf8"));
  const schema = loadSchema();
  const enumValues = schema.properties.categories.items.enum;
  const slugs = categories.map((item) => item.slug);
  if (slugs.join("|") !== enumValues.join("|")) {
    fail("data/categories.json slugs do not match schema/server.v1.json");
  }
}

categoriesMatchSchema();

const listings = walkListings();
if (listings.length === 0) fail("No listings found under servers/");

for (const item of listings) {
  const label = `servers/${item.owner}/${item.slug}.json`;
  if (item.parseError) {
    fail(`${label}: invalid JSON (${item.parseError})`);
    continue;
  }
  if (!validate(item.data)) {
    const detail = (validate.errors || [])
      .map((error) => `${error.instancePath || "/"} ${error.message}`)
      .join("; ");
    fail(`${label}: schema ${detail}`);
  }
  for (const message of pathErrors(item)) fail(`${label}: ${message}`);
  for (const message of checkSummary(item.data.summary_en, "en")) fail(`${label}: ${message}`);
  if (item.data.summary_zh) {
    for (const message of checkSummary(item.data.summary_zh, "zh")) fail(`${label}: ${message}`);
  }
  for (const message of checkLinks(item.data)) fail(`${label}: ${message}`);
  if (item.data.first_party === true && item.owner !== "siopenany") {
    fail(`${label}: first_party is reserved for siopenany listings`);
  }
}

for (const message of findDuplicates(listings.filter((item) => item.data))) fail(message);

const firstParty = listings.filter((item) => item.data?.first_party === true);
if (firstParty.length < 88) {
  fail(`Expected at least 88 first_party listings, found ${firstParty.length}`);
}

if (prMode) checkPullRequest(listings);
if (online) {
  const ready = listings.filter((item) => item.data);
  const targets = prMode ? listingsTouchedByPullRequest(ready, changedServerFiles()) : ready;
  if (prMode) console.log(`Online checks cover ${targets.length} listing file(s) changed in this pull request.`);
  await checkOnline(targets);
}

// One stream, in order. stdout and stderr are buffered separately in CI, so a
// warning printed first can show up inside the failure list.
function writeBlock(title, lines) {
  process.stderr.write(`\n${title}\n`);
  for (const message of lines) process.stderr.write(`  - ${message}\n`);
}

if (warnings.length) writeBlock(`Warnings (${warnings.length}):`, warnings);

if (failures.length) {
  writeBlock(`Validation failed (${failures.length}):`, failures);
  process.exit(1);
}

console.log(`Validated ${listings.filter((item) => item.data).length} listings.`);

function changedServerFiles() {
  if (process.env.PR_FILES) {
    return process.env.PR_FILES.split("\n").map((line) => line.trim()).filter(Boolean);
  }
  const base = process.env.PR_BASE || "main";
  try {
    const out = execSync(`git diff --name-only origin/${base}...HEAD -- servers`, {
      cwd: ROOT,
      encoding: "utf8",
    });
    return out.split("\n").map((line) => line.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

function checkPullRequest(all) {
  const files = changedServerFiles();
  const serverFiles = files.filter((file) => /^servers\/[^/]+\/[^/]+\.json$/.test(file));
  const author = process.env.PR_AUTHOR || "";
  const association = process.env.PR_AUTHOR_ASSOCIATION || "";
  const labels = (process.env.PR_LABELS || "").split(",").map((item) => item.trim()).filter(Boolean);
  const maintainer = ["OWNER", "MEMBER"].includes(association);
  const onBehalf = labels.includes("on-behalf");

  if (!maintainer && serverFiles.length > 1) {
    fail(`A pull request from a non-maintainer must contain one MCP (${serverFiles.length} listing files)`);
  }

  for (const file of serverFiles) {
    const match = file.match(/^servers\/([^/]+)\/([^/]+)\.json$/);
    if (!match) continue;
    const listing = all.find((item) => item.owner === match[1] && item.slug === match[2].replace(/\.json$/, ""));
    if (!listing?.data) continue;
    if (listing.data.first_party === true && !maintainer) {
      fail(`${file}: external pull requests cannot set first_party`);
    }
    const repoOwner = repoParts(listing.data.repo)?.owner.toLowerCase();
    if (!maintainer && !onBehalf && author && repoOwner && author.toLowerCase() !== repoOwner) {
      fail(
        `${file}: PR author @${author} is not the repository owner @${repoOwner}. A maintainer can add the on-behalf label to submit for someone else.`,
      );
    }
  }

  const openCount = Number(process.env.AUTHOR_OPEN_PRS || "0");
  if (!maintainer && openCount > 3) {
    fail(`@${author} has ${openCount} open pull requests. The limit is 3 at a time.`);
  }

  const contactError = contactEmailFailure(
    readPullRequestContext(),
    addedListingFiles({ root: ROOT }),
  );
  if (contactError) fail(contactError);
}

async function checkOnline(items) {
  // Archived or missing repositories are marked deprecated and kept so the
  // page can say so. They are not checked as if they were still maintained.
  items = items.filter((item) => item.data?.status !== "deprecated");
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "justmcp-validate",
  };
  if (token) headers.authorization = `Bearer ${token}`;

  const repos = new Map();
  for (const item of items) {
    const parts = repoParts(item.data.repo);
    if (!parts) continue;
    const key = `${parts.owner}/${parts.name}`.toLowerCase();
    if (!repos.has(key)) repos.set(key, { parts, items: [] });
    repos.get(key).items.push(item);
  }

  let index = 0;
  const repoList = [...repos.values()];
  async function repoWorker() {
    while (index < repoList.length) {
      const current = repoList[index++];
      await checkRepo(current, headers);
    }
  }
  await Promise.all(Array.from({ length: 4 }, () => repoWorker()));

  const packages = [];
  const registries = new Set();
  const remotes = [];
  for (const item of items) {
    const label = `${item.owner}/${item.slug}`;
    if (item.data.install?.npm) packages.push({ type: "npm", name: item.data.install.npm, label });
    if (item.data.install?.pypi) packages.push({ type: "pypi", name: item.data.install.pypi, label });
    if (item.data.install?.url) remotes.push({ url: item.data.install.url, label });
    if (item.data.registry_name) registries.add(JSON.stringify({ name: item.data.registry_name, label }));
  }

  await mapPool(packages, 6, async (pkg) => {
    const ok = pkg.type === "npm" ? await npmExists(pkg.name) : await pypiExists(pkg.name);
    if (ok === null) {
      warn(`${pkg.label}: ${pkg.type} registry did not answer for ${pkg.name}; package check skipped`);
    } else if (!ok) {
      fail(`${pkg.label}: ${pkg.type} package not found: ${pkg.name}`);
    }
  });

  await mapPool([...registries].map((line) => JSON.parse(line)), 4, async (entry) => {
    const result = await registryExists(entry.name);
    if (result === "missing") {
      fail(`${entry.label}: registry_name not in the official MCP Registry: ${entry.name}`);
    } else if (result === "unknown") {
      warn(`${entry.label}: official MCP Registry did not answer for ${entry.name}; registry check skipped`);
    }
  });

  await mapPool(remotes, 4, async (remote) => {
    const ok = await remoteReachable(remote.url);
    if (!ok) fail(`${remote.label}: remote URL is not reachable over HTTPS: ${remote.url}`);
  });
}

async function checkRepo(entry, headers) {
  const { owner, name } = entry.parts;
  const label = entry.items.map((item) => `${item.owner}/${item.slug}`).join(", ");
  const repo = await fetchGithubRepo(owner, name, headers);
  if (repo.kind === "not_found") {
    fail(`${label}: GitHub repository not found: ${owner}/${name}`);
    return;
  }
  if (repo.kind !== "ok") {
    warn(`${label}: GitHub API ${repo.kind}${repo.status ? ` (${repo.status})` : ""} for ${owner}/${name}; repository check skipped`);
    return;
  }
  const body = repo.body || {};
  if (body.private) fail(`${label}: repository is private`);
  if (body.archived) fail(`${label}: repository is archived`);
  const created = body.created_at ? new Date(body.created_at) : null;
  if (created && Date.now() - created.getTime() < 7 * 24 * 60 * 60 * 1000) {
    warn(`${label}: repository was created less than 7 days ago (${body.created_at}). Review manually.`);
  }
  // GitHub's size field is kilobytes and can read 0 while a README still exists.
  // A missing README is the check below, not size === 0.
  const readme = await fetchGithubReadme(owner, name, headers);
  if (readme.kind === "not_found") fail(`${label}: repository has no README`);
  else if (readme.kind !== "ok") {
    warn(`${label}: GitHub README check ${readme.kind}${readme.status ? ` (${readme.status})` : ""} for ${owner}/${name}; skipped`);
  }
}

async function fetchRegistry(url, init) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await fetch(url, init);
    } catch {
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
  return null;
}

async function npmExists(name) {
  const url = `https://registry.npmjs.org/${name.replace("/", "%2F")}`;
  const response = await fetchRegistry(url, { method: "HEAD" });
  if (!response) return null;
  if (response.status === 404) return false;
  if (response.ok || response.status === 405) return true;
  const get = await fetchRegistry(url);
  if (!get) return null;
  if (get.status === 404) return false;
  return get.ok ? true : null;
}

async function pypiExists(name) {
  const url = `https://pypi.org/pypi/${encodeURIComponent(name)}/json`;
  const response = await fetchRegistry(url, { method: "HEAD" });
  if (!response) return null;
  if (response.ok) return true;
  if (response.status === 404) return false;
  const get = await fetchRegistry(url);
  if (!get) return null;
  if (get.status === 404) return false;
  return get.ok ? true : null;
}

async function registryExists(name) {
  const url = `https://registry.modelcontextprotocol.io/v0/servers/${encodeURIComponent(name)}/versions/latest`;
  // One retry, same idea as the npm and PyPI package check. A timeout, 429,
  // or 5xx stays "unknown" (a warning). Only a 404 is a missing registry name.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (response.ok) return "ok";
      if (response.status === 404) return "missing";
      const retryable = response.status === 429 || response.status >= 500;
      if (attempt === 0 && retryable) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      return "unknown";
    } catch {
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      return "unknown";
    }
  }
  return "unknown";
}

async function probeRemote(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const reachable = [200, 201, 204, 301, 302, 303, 307, 308, 401, 402, 403, 405];
    const response = await fetch(url, { method: "HEAD", redirect: "follow", signal: controller.signal });
    if (reachable.includes(response.status)) return true;
    if (response.status === 408 || response.status === 429 || response.status >= 500) return null;
    // HEAD 404 is not final: some hosts answer GET with 401. 402 means the
    // endpoint is there and expects payment.
    const get = await fetch(url, { method: "GET", redirect: "follow", signal: controller.signal });
    if (reachable.includes(get.status)) return true;
    if (get.status === 408 || get.status === 429 || get.status >= 500) return null;
    return false;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function remoteReachable(url) {
  if (!url.startsWith("https://")) return false;
  const first = await probeRemote(url);
  if (first === true) return true;
  // A 404 or other definitive miss fails immediately. A timeout, 429, or 5xx
  // gets one retry so a single blip does not fail a host that answers next.
  if (first === false) return false;
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return (await probeRemote(url)) === true;
}

async function mapPool(items, size, fn) {
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const current = items[index++];
      await fn(current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, () => worker()));
}
