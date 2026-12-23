import { featuredByAuthor, featuredFirst } from "./author-badge.ts";

/** Newest catalog `added` date first. Same day: slug. No publisher pin. */
export function compareSkillsNewest(a: { added?: string; slug: string }, b: { added?: string; slug: string }): number {
  const byDate = (b.added || "").localeCompare(a.added || "");
  if (byDate !== 0) return byDate;
  return a.slug.localeCompare(b.slug);
}

export function sortSkillsListed<T extends { added?: string; slug: string }>(items: readonly T[]): T[] {
  return featuredFirst([...items].sort(compareSkillsNewest), (item) => `skills/${item.slug}`);
}

export function skillFeatured(slug: string): boolean {
  return featuredByAuthor(`skills/${slug}`);
}
