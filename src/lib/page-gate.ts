import { extractListingFacts, extractReadmeFacts } from "../../scripts/lib/readme-extract.mjs";

export interface GateListing {
  owner?: string;
  slug?: string;
  name?: string;
  thin?: boolean;
  status?: string;
  summary_en?: string;
  summary_zh?: string;
  description_en?: string;
  description_zh?: string;
  categories?: string[];
  tasks?: string[];
  tags?: string[];
  install?: {
    npm?: string;
    pypi?: string;
    docker?: string;
    url?: string;
    command?: string;
    args?: string[];
  };
  tools?: { name: string; description?: string; description_zh?: string }[];
  example_prompts?: string[];
  example_prompts_zh?: string[];
  readme_excerpt?: string;
  limits_en?: string[];
}

export interface GateResult {
  pass: boolean;
  score: number;
  summary: boolean;
  install: boolean;
  toolsOrUseCases: boolean;
  alternatives: number;
  reasons: string[];
}

const CANNED_PROMPT =
  /cite the repository with the answer|Name the package or remote URL this page lists/i;

export function listingKey(listing: GateListing): string {
  return `${listing.owner || ""}/${listing.slug || ""}`;
}

export function hasSummary(listing: GateListing): boolean {
  return Boolean(listing.summary_en && listing.summary_en.trim().length >= 20);
}

export function hasInstallSnippet(listing: GateListing): boolean {
  const install = listing.install || {};
  return Boolean(
    install.npm ||
      install.pypi ||
      install.docker ||
      install.url ||
      (install.command && Array.isArray(install.args)),
  );
}

export function listingTools(listing: GateListing): { name: string; description?: string; description_zh?: string }[] {
  return extractListingFacts(listing).tools;
}

function cannedPrompt(text: string): boolean {
  return CANNED_PROMPT.test(text);
}

/** Use cases taken from listing tasks, prompts, or README/description text. */
export function listingUseCases(listing: GateListing): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (value: string) => {
    const text = value.replace(/\s+/g, " ").trim();
    if (text.length < 2 || cannedPrompt(text) || seen.has(text.toLowerCase())) return;
    seen.add(text.toLowerCase());
    out.push(text);
  };
  for (const task of listing.tasks ?? []) add(task);
  for (const prompt of listing.example_prompts ?? []) add(prompt);
  for (const item of extractReadmeFacts(listing.readme_excerpt || "").useCases) add(item);
  for (const item of extractListingFacts(listing).useCases) add(item);
  return out.slice(0, 8);
}

const UTILITY_TOOL = /^(get_tool_info|get_workflow|search_openany_capabilities)$/i;

function normalizeCase(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function trivialUseCase(text: string, listing: GateListing): boolean {
  const value = normalizeCase(text);
  if (value.length < 12) return true;
  const lower = value.toLowerCase();
  const name = normalizeCase(listing.name || "").toLowerCase();
  const slug = String(listing.slug || "")
    .replace(/-/g, " ")
    .toLowerCase();
  if (name && (lower === name || lower === `${name} mcp` || lower === `${name} mcp server`)) return true;
  if (slug && (lower === slug || lower === `${slug} mcp`)) return true;
  if (!/\s/.test(value) && value.length < 24) return true;
  return cannedPrompt(value);
}

function humanTool(tool: { name: string; description?: string }): string {
  const description = normalizeCase(tool.description || "");
  if (description.length >= 12 && !/^title and description from the readme/i.test(description)) {
    return description.replace(/\.$/, "");
  }
  return tool.name.replace(/[_-]+/g, " ").trim();
}

/**
 * Detail-page use cases: README headings and feature bullets, then tool names,
 * then real example prompts. Drops a lone project name or a one-word task.
 * Facts come only from listing or README text already on disk.
 */
export function detailUseCasesFromListing(listing: GateListing): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (value: string) => {
    const text = normalizeCase(value).replace(/[.。]$/, "");
    if (!text || trivialUseCase(text, listing) || seen.has(text.toLowerCase())) return;
    seen.add(text.toLowerCase());
    out.push(text);
  };
  for (const item of extractReadmeFacts(listing.readme_excerpt || "").useCases) add(item);
  for (const item of extractListingFacts(listing).useCases) add(item);
  for (const tool of listingTools(listing)) {
    if (UTILITY_TOOL.test(tool.name)) continue;
    add(humanTool(tool).replace(/\s*Title and description from the README tool list\.?/i, "").replace(/\s*Named in the README tool list\.?/i, ""));
  }
  for (const prompt of listing.example_prompts ?? []) add(prompt);
  for (const task of listing.tasks ?? []) add(task);
  if (out.length < 3) {
    const summary = normalizeCase(listing.summary_en || "");
    if (summary) add(summary);
  }
  return out.slice(0, 6);
}

export function readmeUseCases(listing: GateListing): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [
    ...extractReadmeFacts(listing.readme_excerpt || "").useCases,
    ...extractListingFacts(listing).useCases,
  ]) {
    const text = item.replace(/\s+/g, " ").trim();
    if (text.length < 8 || seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase());
    out.push(text);
  }
  return out;
}

const STOP = new Set([
  "mcp",
  "server",
  "servers",
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "your",
  "into",
  "over",
  "using",
  "use",
  "via",
  "search",
  "research",
  "query",
  "read",
  "data",
  "tool",
  "tools",
  "agent",
  "client",
  "look",
]);

const GENERIC_TASKS = new Set(["developer tools", "media lookup", "productivity", "other"]);

function tokens(listing: GateListing): Set<string> {
  const text = [listing.name, listing.summary_en, listing.slug, ...(listing.tasks ?? []), ...(listing.tags ?? [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return new Set(text.split(/[^a-z0-9]+/).filter((token) => token.length > 2 && !STOP.has(token)));
}

function overlap(left: Set<string>, right: Set<string>): number {
  let count = 0;
  for (const token of left) if (right.has(token)) count += 1;
  return count;
}

function sharedCount(left: string[] | undefined, right: string[] | undefined, skipGeneric = false): number {
  const set = new Set((left ?? []).map((item) => item.toLowerCase()));
  let count = 0;
  for (const item of right ?? []) {
    const key = item.toLowerCase();
    if (skipGeneric && GENERIC_TASKS.has(key)) continue;
    if (set.has(key)) count += 1;
  }
  return count;
}

/** Tags, tasks, and name/summary tokens. Category is a weak extra, not the only signal. */
export function similarityScore(listing: GateListing, other: GateListing): number {
  const tags = sharedCount(listing.tags ?? listing.tasks, other.tags ?? other.tasks, true);
  const tasks = sharedCount(listing.tasks, other.tasks, true);
  const categories = sharedCount(listing.categories, other.categories);
  return tags * 4 + tasks * 5 + overlap(tokens(listing), tokens(other)) * 2 + categories;
}

export function pickAlternatives<T extends GateListing>(listing: T, catalog: T[], limit = 5): T[] {
  const self = listingKey(listing);
  const ranked = catalog
    .filter((item) => item.status !== "deprecated" && listingKey(item) !== self)
    .map((item) => ({ item, score: similarityScore(listing, item) }))
    .sort((a, b) => b.score - a.score || listingKey(a.item).localeCompare(listingKey(b.item)));
  const picked: T[] = [];
  const seen = new Set<string>();
  const take = (item: T) => {
    const id = listingKey(item);
    if (seen.has(id) || picked.length >= limit) return;
    seen.add(id);
    picked.push(item);
  };
  for (const row of ranked) {
    if (row.score >= 2) take(row.item);
  }
  if (picked.length < 3) {
    const category = listing.categories?.[0];
    if (category) {
      for (const item of catalog) {
        if (item.status === "deprecated" || listingKey(item) === self) continue;
        if ((item.categories ?? []).includes(category)) take(item);
      }
    }
  }
  if (picked.length < 3) {
    for (const row of ranked) take(row.item);
  }
  return picked;
}

/**
 * Index gate for a server page.
 * Passes when the listing has a summary, an install snippet,
 * a tools list or use cases, and at least three same-category alternatives.
 */
export function scoreListing(listing: GateListing, alternatives: number): GateResult {
  const reasons: string[] = [];
  const summary = hasSummary(listing);
  const install = hasInstallSnippet(listing);
  const tools = listingTools(listing);
  const uses = listingUseCases(listing);
  const readmeUses = readmeUseCases(listing);
  // Thin registry imports often only have classifier tasks. Those pages need a
  // tools list or use cases extracted from README/description text.
  const toolsOrUseCases =
    tools.length > 0 || readmeUses.length > 0 || (!listing.thin && uses.length > 0);
  if (listing.status === "deprecated") reasons.push("deprecated");
  if (!summary) reasons.push("missing summary");
  if (!install) reasons.push("missing install snippet");
  if (!toolsOrUseCases) reasons.push("missing tools and use cases");
  if (alternatives < 3) reasons.push("fewer than 3 alternatives");
  const pass =
    listing.status !== "deprecated" && summary && install && toolsOrUseCases && alternatives >= 3;
  const score =
    (summary ? 20 : 0) +
    (install ? 20 : 0) +
    Math.min(tools.length, 8) * 4 +
    Math.min(uses.length, 5) * 3 +
    Math.min(readmeUses.length, 4) * 2 +
    Math.min(alternatives, 5) * 4 +
    (listing.thin ? 0 : 10);
  return { pass, score, summary, install, toolsOrUseCases, alternatives, reasons };
}

export function passesIndexGate(listing: GateListing, alternatives: number): boolean {
  return scoreListing(listing, alternatives).pass;
}
