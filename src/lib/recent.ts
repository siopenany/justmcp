/** Newest date first. Same date: complete listings, then siopenany, then slug. */

export interface RecentItem {
  added?: string;
  thin?: boolean;
  owner: string;
  slug: string;
}

export function compareRecent(a: RecentItem, b: RecentItem): number {
  const added = (b.added ?? "").localeCompare(a.added ?? "");
  if (added !== 0) return added;
  const thin = Number(Boolean(a.thin)) - Number(Boolean(b.thin));
  if (thin !== 0) return thin;
  const own = Number(b.owner === "siopenany") - Number(a.owner === "siopenany");
  if (own !== 0) return own;
  return `${a.owner}/${a.slug}`.localeCompare(`${b.owner}/${b.slug}`);
}
