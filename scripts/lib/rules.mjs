import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const ROOT = root;
export const SERVERS_DIR = process.env.SERVERS_DIR || path.join(root, "servers");

const BANNED =
  /\b(best|#1|no\.?\s*1|number one|guaranteed|guarantee)\b|最好|第一|保证/i;

const URL_RE = /\b(?:https?:\/\/|www\.)\S+/i;

const SHORTENERS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "rebrand.ly",
  "tiny.cc",
];

const TRACKING = /[?&](utm_[a-z0-9_]+|fbclid|gclid|mc_cid|mc_eid|igshid|yclid)=/i;
const AFFILIATE =
  /(amzn\.to|shareasale\.com|awin1\.com|tkqlhce\.com|jdoqocy\.com|anrdoezrs\.net|dpbolvw\.net|pjtra\.com|avantlink\.com|[?&](aff|affiliate|aff_id)=)/i;

const ALLOWED_HOSTS = new Set([
  "github.com",
  "www.github.com",
  "gitlab.com",
  "www.npmjs.com",
  "npmjs.com",
  "pypi.org",
  "pypi.python.org",
  "readthedocs.io",
  "modelcontextprotocol.io",
  "www.modelcontextprotocol.io",
]);

export function loadSchema() {
  return JSON.parse(fs.readFileSync(path.join(root, "schema/server.v1.json"), "utf8"));
}

export function walkListings(dir = SERVERS_DIR) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const owner of fs.readdirSync(dir)) {
    const ownerDir = path.join(dir, owner);
    if (!fs.statSync(ownerDir).isDirectory()) continue;
    for (const file of fs.readdirSync(ownerDir)) {
      if (!file.endsWith(".json")) continue;
      const filePath = path.join(ownerDir, file);
      let data;
      try {
        data = JSON.parse(fs.readFileSync(filePath, "utf8"));
      } catch (error) {
        out.push({
          filePath,
          owner,
          slug: file.replace(/\.json$/, ""),
          data: null,
          parseError: error.message,
        });
        continue;
      }
      out.push({
        filePath,
        owner,
        slug: file.replace(/\.json$/, ""),
        data,
        parseError: null,
      });
    }
  }
  return out;
}

export function repoParts(repo) {
  const match = String(repo || "").match(/^https:\/\/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?\/?$/i);
  if (!match) return null;
  return { owner: match[1], name: match[2] };
}

export function checkSummary(summary, lang = "en") {
  const errors = [];
  if (typeof summary !== "string") return errors;
  if (URL_RE.test(summary)) errors.push(`${lang} summary contains a URL`);
  if (BANNED.test(summary)) {
    errors.push(`${lang} summary contains a banned claim (best, #1, guaranteed, 最好, 第一, 保证)`);
  }
  if (lang === "en" && /^(this is|welcome|introducing|a powerful|the ultimate)\b/i.test(summary)) {
    errors.push("English summary must lead with the deliverable, not a marketing opener");
  }
  return errors;
}

export function collectStrings(value, acc = []) {
  if (typeof value === "string") acc.push(value);
  else if (Array.isArray(value)) value.forEach((item) => collectStrings(item, acc));
  else if (value && typeof value === "object") {
    for (const key of Object.keys(value)) collectStrings(value[key], acc);
  }
  return acc;
}

export function findLinks(text) {
  const links = [];
  const md = /\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/gi;
  let match;
  while ((match = md.exec(text))) links.push(match[2]);
  const raw = /https?:\/\/[^\s)>\]]+/gi;
  while ((match = raw.exec(text))) links.push(match[0].replace(/[.,;]+$/, ""));
  return links;
}

function hostOf(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function linkAllowed(url, listing) {
  const host = hostOf(url);
  if (!host) return false;
  if (ALLOWED_HOSTS.has(host)) return true;
  if (host.endsWith(".github.io") || host.endsWith(".readthedocs.io")) return true;
  const repo = repoParts(listing?.repo || "");
  if (repo && (host === "github.com" || host === `${repo.name}.github.io`)) return true;
  if (listing?.docs_url) {
    const docsHost = hostOf(listing.docs_url);
    if (docsHost && host === docsHost) return true;
  }
  return false;
}

function spammyLink(link) {
  const host = hostOf(link);
  const problems = [];
  if (SHORTENERS.some((item) => host === item || host.endsWith(`.${item}`))) {
    problems.push(`Short links are not allowed: ${host}`);
  }
  if (TRACKING.test(link)) problems.push("Tracking parameters are not allowed");
  if (AFFILIATE.test(link)) problems.push("Affiliate links are not allowed");
  return problems;
}

export function checkLinks(listing) {
  const errors = [];
  const installUrl = listing?.install?.url || "";
  const clone = { ...listing, install: { ...(listing.install || {}) } };
  if (clone.install) delete clone.install.url;
  const texts = collectStrings(clone);
  for (const text of texts) {
    if (TRACKING.test(text)) errors.push("Tracking parameters are not allowed");
    if (AFFILIATE.test(text)) errors.push("Affiliate links are not allowed");
    for (const link of findLinks(text)) {
      errors.push(...spammyLink(link));
      if (!linkAllowed(link, listing)) {
        errors.push(`External link is not a repository or docs URL: ${link}`);
      }
    }
  }
  if (installUrl) errors.push(...spammyLink(installUrl));
  return [...new Set(errors)];
}

export function dedupeKeyRepo(data) {
  const repo = String(data.repo || "").replace(/\.git$/, "").replace(/\/$/, "").toLowerCase();
  const sub = String(data.subfolder || "");
  return `${repo}@@${sub}`;
}

export function findDuplicates(listings) {
  const errors = [];
  const byRepo = new Map();
  const byNpm = new Map();
  const byRegistry = new Map();
  for (const item of listings) {
    if (!item.data) continue;
    const id = `${item.owner}/${item.slug}`;
    const repoKey = dedupeKeyRepo(item.data);
    if (byRepo.has(repoKey)) {
      errors.push(`Duplicate repo + subfolder: ${id} and ${byRepo.get(repoKey)}`);
    } else byRepo.set(repoKey, id);
    const npm = item.data.install?.npm;
    if (npm) {
      const key = npm.toLowerCase();
      if (byNpm.has(key)) errors.push(`Duplicate npm package ${npm}: ${id} and ${byNpm.get(key)}`);
      else byNpm.set(key, id);
    }
    const reg = item.data.registry_name;
    if (reg) {
      if (byRegistry.has(reg)) {
        errors.push(`Duplicate registry_name ${reg}: ${id} and ${byRegistry.get(reg)}`);
      } else byRegistry.set(reg, id);
    }
  }
  return errors;
}

export function pathErrors(item) {
  const errors = [];
  if (!/^[a-z0-9][a-z0-9-]*$/.test(item.slug)) {
    errors.push(`Slug must be lowercase hyphenated: ${item.slug}`);
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(item.owner)) {
    errors.push(`Owner directory must be a lowercase GitHub login: ${item.owner}`);
  }
  const parts = item.data ? repoParts(item.data.repo) : null;
  if (!parts) errors.push("repo is not a public GitHub repository URL");
  else if (parts.owner.toLowerCase() !== item.owner) {
    errors.push(`Path owner "${item.owner}" does not match repository owner "${parts.owner}"`);
  }
  return errors;
}
