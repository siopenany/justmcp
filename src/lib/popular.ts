import { allListings, categoryBySlug, displayName, displaySummary, type Listing } from "./load.ts";
import { serverPath } from "./paths.ts";
import type { Locale } from "../site.config.ts";

/**
 * Well-known MCP servers, in display order.
 * Listing files do not store GitHub stars or view counts, so the homepage
 * uses this curated list and keeps only servers that currently have an
 * indexable detail page.
 */
export const POPULAR_MCP_IDS = [
  "modelcontextprotocol/fetch",
  "supabase/mcp",
  "github/github-mcp-server",
  "microsoft/playwright-mcp",
  "modelcontextprotocol/filesystem",
  "firecrawl/firecrawl-mcp-server",
  "tavily-ai/tavily-mcp",
  "brave/brave-search-mcp-server",
  "upstash/context7",
  "makenotion/notion-mcp-server",
] as const;

export const POPULAR_MCP_LIMIT = 6;

export interface PopularPick {
  owner: string;
  slug: string;
  indexable: boolean;
  status?: string;
}

export interface PopularCard {
  id: string;
  owner: string;
  slug: string;
  name: string;
  summary: string;
  href: string;
  letter: string;
  logo: string;
  logoWebp: string;
  category: string;
  categorySlug: string;
}

function listingId(item: { owner: string; slug: string }): string {
  return `${item.owner}/${item.slug}`;
}

/** Keep curated order. Drop missing, deprecated, and noindex listings. */
export function pickPopularListings<T extends PopularPick>(listings: readonly T[], limit = POPULAR_MCP_LIMIT): T[] {
  const byId = new Map(listings.map((item) => [listingId(item), item]));
  const picked: T[] = [];
  for (const id of POPULAR_MCP_IDS) {
    const item = byId.get(id);
    if (!item || !item.indexable || item.status === "deprecated") continue;
    picked.push(item);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function popularListings(limit = POPULAR_MCP_LIMIT): Listing[] {
  return pickPopularListings(allListings(), limit);
}

export function popularCards(locale: Locale, limit = POPULAR_MCP_LIMIT): PopularCard[] {
  return popularListings(limit).map((server) => {
    const shown = locale === "zh" && server.hasZh ? "zh" : "en";
    const name = displayName(server, shown);
    const summary = displaySummary(server, shown);
    const firstCategory = server.categories?.[0] ? categoryBySlug(server.categories[0]) : undefined;
    return {
      id: listingId(server),
      owner: server.owner,
      slug: server.slug,
      name,
      summary,
      href: serverPath(shown, server),
      letter: (name.trim().charAt(0) || "?").toUpperCase(),
      logo: server.logo || "",
      logoWebp: server.logo_webp || "",
      category: firstCategory ? (locale === "zh" ? firstCategory.name_zh : firstCategory.name_en) : "",
      categorySlug: firstCategory?.slug || server.categories?.[0] || "",
    };
  });
}
