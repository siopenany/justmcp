import fs from "node:fs";
import path from "node:path";
import categories from "../../data/categories.json" with { type: "json" };
import importedServers from "../data/imported-servers.json" with { type: "json" };
import { site, type Locale } from "../site.config.ts";
import { pickAlternatives, scoreListing, type GateResult } from "./page-gate.ts";
import { qualityTier, type Tier } from "./quality.ts";
import { featuredFirst } from "./author-badge.ts";
import { compareRecent } from "./recent.ts";
import { sortServers, type Ranked } from "./rank.ts";

export interface EnvVar {
  name: string;
  secret?: boolean;
  /** True when the registry marks the variable required, or our listing says so. */
  required?: boolean;
  required_for?: string;
  /** Non-secret default from the registry. Omitted when empty or secret. */
  default?: string;
  description: string;
  description_zh?: string;
}

export interface Tool {
  name: string;
  description: string;
  description_zh?: string;
}

export interface Faq {
  q: string;
  a: string;
  q_zh?: string;
  a_zh?: string;
}

export interface ServerFile {
  name: string;
  name_zh?: string;
  repo: string;
  subfolder?: string;
  summary_en: string;
  summary_zh?: string;
  description_en?: string;
  description_zh?: string;
  categories: string[];
  tasks: string[];
  transport: "stdio" | "streamable-http" | "sse";
  install: {
    npm?: string;
    pypi?: string;
    docker?: string;
    url?: string;
    command?: string;
    args?: string[];
    env?: EnvVar[];
  };
  tools?: Tool[];
  example_prompts?: string[];
  example_prompts_zh?: string[];
  limits_en?: string[];
  limits_zh?: string[];
  faq?: Faq[];
  license?: string;
  registry_name?: string;
  docs_url?: string;
  first_party?: boolean;
  /** official = published by the named vendor. unofficial = a third-party server. */
  publisher?: "official" | "unofficial";
  thin?: boolean;
  /** community = imported from the public registry. openany = published by OpenAny. */
  source?: "community" | "openany" | "verified";
  logo?: string;
  logo_webp?: string;
  logo_source?: string;
  status?: "active" | "deprecated";
  added?: string;
  /** Registry updatedAt or publishedAt for an imported server. Day precision. */
  registry_updated?: string;
  last_updated?: string;
  /** Short first paragraph from the repository README. Not the full file. */
  readme_excerpt?: string;
  readme_url?: string;
  website?: string;
}

export interface Listing extends ServerFile, Ranked {
  tier: Tier;
  indexable: boolean;
  hasZh: boolean;
  gate?: GateResult;
}

export interface Category {
  slug: string;
  name_en: string;
  name_zh: string;
  blurb_en: string;
  blurb_zh: string;
}

export const CATEGORIES = categories as Category[];

let cache: Listing[] | null = null;

export function allListings(): Listing[] {
  if (cache) return cache;
  const root = path.resolve("servers");
  const items: Listing[] = [];
  if (!fs.existsSync(root)) return [];
  for (const owner of fs.readdirSync(root)) {
    const ownerDir = path.join(root, owner);
    if (!fs.statSync(ownerDir).isDirectory()) continue;
    for (const file of fs.readdirSync(ownerDir)) {
      if (!file.endsWith(".json")) continue;
      const data = JSON.parse(fs.readFileSync(path.join(ownerDir, file), "utf8")) as ServerFile;
      const slug = file.replace(/\.json$/, "");
      const tier = qualityTier(data);
      items.push({
        ...data,
        owner,
        slug,
        source: data.source ?? (data.first_party ? "openany" : "verified"),
        tier,
        indexable: tier !== "L0",
        hasZh: Boolean(data.summary_zh),
      });
    }
  }
  const seen = new Set(items.map((item) => `${item.owner}/${item.slug}`));
  for (const data of importedServers as Array<ServerFile & { owner: string; slug: string }>) {
    const owner = data.owner;
    const slug = data.slug;
    if (!owner || !slug || seen.has(`${owner}/${slug}`)) continue;
    const tier = qualityTier(data);
    items.push({
      ...data,
      owner,
      slug,
      source: "community",
      tier,
      indexable: tier !== "L0",
      hasZh: Boolean(data.summary_zh),
    });
  }
  cache = sortServers(items).slice(0, site.maxDetailPages);
  const live = cache.filter((item) => item.status !== "deprecated");
  for (const item of cache) {
    const alternatives = pickAlternatives(item, live, 5);
    const gate = scoreListing(item, alternatives.length);
    item.gate = gate;
    // Keep current indexable pages unless they fail the gate.
    // Do not flip noindex pages to indexable here.
    item.indexable = item.tier !== "L0" && gate.pass;
  }
  return cache;
}

/** Unique non-deprecated servers in the same catalog `/all` renders. */
export function listedServerCount(): number {
  const ids = new Set<string>();
  for (const item of allListings()) {
    if (item.status === "deprecated") continue;
    ids.add(`${item.owner}/${item.slug}`);
  }
  return ids.size;
}

export function categoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((item) => item.slug === slug);
}

export function listingsInCategory(slug: string): Listing[] {
  return featuredFirst(
    allListings().filter((item) => item.categories.includes(slug) && item.status !== "deprecated"),
    (item) => `${item.owner}/${item.slug}`,
  );
}

export function categoryIndexable(slug: string): boolean {
  return listingsInCategory(slug).filter((item) => item.indexable).length >= 3;
}

export function recentListings(limit = 12): Listing[] {
  return allListings()
    .filter((item) => item.status !== "deprecated")
    .sort(compareRecent)
    .slice(0, limit);
}

export function relatedListings(server: Listing, limit = 6): Listing[] {
  return allListings()
    .filter(
      (item) =>
        item.status !== "deprecated" &&
        !(item.owner === server.owner && item.slug === server.slug) &&
        (item.categories.some((category) => server.categories.includes(category)) ||
          item.tasks.some((task) => server.tasks.includes(task))),
    )
    .slice(0, limit);
}

export function displayName(server: Listing, locale: Locale): string {
  return locale === "zh" && server.name_zh ? server.name_zh : server.name;
}

export function displaySummary(server: Listing, locale: Locale): string {
  return locale === "zh" && server.summary_zh ? server.summary_zh : server.summary_en;
}

export function hasChinesePage(server: Listing): boolean {
  return server.hasZh;
}
