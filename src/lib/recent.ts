/** Newest date first. Same date: complete listings, then siopenany, then slug. */

export function listedDate(server: { source?: string; added?: string; registry_updated?: string }): string {
  if (server.source === "community") return server.registry_updated || server.added || "";
  return server.added || "";
}

export interface RecentItem {
  added?: string;
  thin?: boolean;
  owner: string;
  slug: string;
}

/** Date only. Used by All MCP so a same-day registry time is not buried under a publisher tie-break. */
export function compareListed(a: RecentItem, b: RecentItem): number {
  const added = (b.added ?? "").localeCompare(a.added ?? "");
  if (added !== 0) return added;
  return `${a.owner}/${a.slug}`.localeCompare(`${b.owner}/${b.slug}`);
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
