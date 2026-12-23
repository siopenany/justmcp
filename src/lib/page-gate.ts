import { extractListingFacts, extractReadmeFacts } from "../../scripts/lib/readme-extract.mjs";

export interface GateListing {
  owner?: string;
  slug?: string;
  thin?: boolean;
  status?: string;
  summary_en?: string;
  summary_zh?: string;
  description_en?: string;
  description_zh?: string;
  categories?: string[];
  tasks?: string[];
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

export function pickAlternatives<T extends GateListing>(listing: T, catalog: T[], limit = 5): T[] {
  const category = listing.categories?.[0];
  if (!category) return [];
  const self = listingKey(listing);
  return catalog
    .filter(
      (item) =>
        item.status !== "deprecated" &&
        listingKey(item) !== self &&
        (item.categories ?? []).includes(category),
    )
    .slice(0, limit);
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
