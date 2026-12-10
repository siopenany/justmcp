import { qualityTier, type QualityInput, type Tier } from "./quality.ts";

export interface Ranked extends QualityInput {
  owner: string;
  slug: string;
  added?: string;
  tools?: { name: string }[];
  example_prompts?: string[];
  faq?: unknown[];
  limits_en?: string[];
  description_en?: string;
  summary_en?: string;
}

const TIER_ORDER: Record<Tier, number> = { L2: 0, L1: 1, L0: 2 };

/** Higher means a more complete listing. */
export function completeness(s: Ranked): number {
  const summary = Math.min(s.summary_en?.length ?? 0, 160) / 1000;
  return (
    (s.tools?.length ?? 0) * 2 +
    (s.example_prompts?.length ?? 0) +
    (s.faq?.length ?? 0) +
    (s.limits_en?.length ? 1 : 0) +
    (s.description_en ? 1 : 0) +
    summary
  );
}

/**
 * Default directory order: quality tier, then completeness, then listing date,
 * then slug. Publisher flags are not an input.
 */
export function compareServers(a: Ranked, b: Ranked): number {
  const tier = TIER_ORDER[qualityTier(a)] - TIER_ORDER[qualityTier(b)];
  if (tier !== 0) return tier;
  const complete = completeness(b) - completeness(a);
  if (complete !== 0) return complete;
  const added = (b.added ?? "").localeCompare(a.added ?? "");
  if (added !== 0) return added;
  return `${a.owner}/${a.slug}`.localeCompare(`${b.owner}/${b.slug}`);
}

export function sortServers<T extends Ranked>(items: T[]): T[] {
  return [...items].sort(compareServers);
}

/** Recently listed. Date only. */
export function compareAdded(a: Ranked, b: Ranked): number {
  const added = (b.added ?? "").localeCompare(a.added ?? "");
  if (added !== 0) return added;
  return `${a.owner}/${a.slug}`.localeCompare(`${b.owner}/${b.slug}`);
}

export function sortByAdded<T extends Ranked>(items: T[]): T[] {
  return [...items].sort(compareAdded);
}
