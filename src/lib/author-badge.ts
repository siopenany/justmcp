import cache from "../../data/author-badges.json" with { type: "json" };

interface BadgeCache {
  listings?: Record<string, boolean>;
  featured_listings?: number;
}

const data = cache as BadgeCache;

export function featuredByAuthor(id: string): boolean {
  return data.listings?.[id] === true;
}

export function featuredListingCount(): number {
  return Object.values(data.listings ?? {}).filter(Boolean).length;
}

/** Featured listings first. Relative order inside each group stays the same. */
export function featuredFirst<T>(items: readonly T[], idOf: (item: T) => string): T[] {
  const featured: T[] = [];
  const rest: T[] = [];
  for (const item of items) {
    if (featuredByAuthor(idOf(item))) featured.push(item);
    else rest.push(item);
  }
  return [...featured, ...rest];
}

export function featuredLabel(zh: boolean): string {
  return zh ? "作者推荐" : "Featured by author";
}
