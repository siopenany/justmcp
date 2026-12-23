import { siteCollections } from "../content/collections.ts";
import { applyDirectory, PAGE_SIZE, type DirectoryEntry } from "./directory.ts";
import { featuredByAuthor } from "./author-badge.ts";
import { listingToolNames } from "./card.ts";
import { allListings, categoryBySlug, displayName, displaySummary } from "./load.ts";
import { serverPath } from "./paths.ts";
import { listedDate } from "./recent.ts";
import type { Locale } from "../site.config.ts";

export function directoryEntries(locale: Locale): DirectoryEntry[] {
  const collectionsById = new Map<string, string[]>();
  for (const collection of siteCollections()) {
    for (const member of collection.members) {
      const list = collectionsById.get(member.id) ?? [];
      list.push(collection.slug);
      collectionsById.set(member.id, list);
    }
  }
  return allListings()
    .filter((server) => server.status !== "deprecated")
    .map((server) => {
      const shown = locale === "zh" && server.hasZh ? "zh" : "en";
      const name = displayName(server, shown);
      const summary = displaySummary(server, shown);
      const id = `${server.owner}/${server.slug}`;
      const tasks = server.tasks ?? [];
      const categories = server.categories ?? [];
      const firstCategory = categories[0] ? categoryBySlug(categories[0]) : undefined;
      const catNames = categories.flatMap((slug) => {
        const category = categoryBySlug(slug);
        return category ? [category.name_en, category.name_zh, category.slug] : [slug];
      });
      return {
        id,
        owner: server.owner,
        slug: server.slug,
        name,
        summary: summary.slice(0, 160),
        href: serverPath(shown, server),
        letter: (name.trim().charAt(0) || "?").toUpperCase(),
        tasks,
        categories: catNames,
        categoryLabel: firstCategory ? (locale === "zh" ? firstCategory.name_zh : firstCategory.name_en) : "",
        categorySlug: firstCategory?.slug || categories[0] || "",
        tools: listingToolNames(server),
        transport: server.transport || "",
        license: server.license || "",
        collections: collectionsById.get(id) ?? [],
        added: server.added || "",
        listed: listedDate(server),
        thin: Boolean(server.thin),
        logo: server.logo || "",
        useLetter: server.source === "community" && !server.logo,
        featured: featuredByAuthor(id),
      };
    });
}

export function directoryCatalog(locale: Locale): DirectoryEntry[] {
  return applyDirectory(directoryEntries(locale), { view: "all", task: "", q: "" });
}

export function directoryPageCount(locale: Locale = "en"): number {
  return Math.max(1, Math.ceil(directoryCatalog(locale).length / PAGE_SIZE));
}

/**
 * Pages already published in the sitemap stay indexable.
 * Later /all/page/N/ pages stay reachable and noindex until the daily index budget allows them.
 */
export const DIRECTORY_SITEMAP_PAGES = 71;

export function directorySitemapPageCount(locale: Locale = "en"): number {
  return Math.min(directoryPageCount(locale), DIRECTORY_SITEMAP_PAGES);
}

export function directoryPageIndexable(page: number, locale: Locale = "en"): boolean {
  return page >= 1 && page <= directorySitemapPageCount(locale);
}

export function directoryPage(locale: Locale, page: number): DirectoryEntry[] {
  const catalog = directoryCatalog(locale);
  const start = (Math.max(1, page) - 1) * PAGE_SIZE;
  return catalog.slice(start, start + PAGE_SIZE);
}

export function directoryJsonPath(locale: Locale): string {
  return locale === "zh" ? "/data/directory-zh.json" : "/data/directory-en.json";
}
