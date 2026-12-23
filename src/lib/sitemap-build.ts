import { siteCollections } from "../content/collections.ts";
import { forPages } from "../content/for-pages.ts";
import { ALTERNATIVE_PAGES, MATCH_PAIRS } from "../content/matchups.ts";
import { GUIDES } from "../content/guides.ts";
import { submitDirectoriesPath } from "./paths.ts";
import { SKILLS } from "../data/skills.ts";
import { authorHubPages, serviceHubPages } from "./hubs.ts";
import { directorySitemapPageCount } from "./directory-data.ts";
import { allListings, CATEGORIES, categoryIndexable, listingsInCategory } from "./load.ts";
import { digestIndexable, issuesForSitemap, weeklyIssues } from "./digest.ts";
import { archivesForSitemap, newPageEntries, newPageIndexable } from "./new-archive.ts";
import { latestDay, urlEntry, utcDay } from "./sitemap.ts";

export function sitemapGroups(today = utcDay()) {
  const listings = allListings().filter((server) => server.status !== "deprecated");
  const serverDay = (server: { added?: string; last_updated?: string; registry_updated?: string }) =>
    latestDay([server.added, server.last_updated, server.registry_updated], today);
  const skillDay = (skill: { added?: string; updated?: string }) => latestDay([skill.added, skill.updated], today);
  const contentDay = latestDay(
    [
      ...listings.map(serverDay),
      ...SKILLS.map(skillDay),
      // The PDF task page is new in this build. Its date must not move lastmod on unchanged URLs.
      ...siteCollections()
        .filter((item) => item.slug !== "pdf")
        .map((item) => item.updated),
    ],
    today,
  ) || today;
  const touched = (path: string) =>
    path === "/" ||
    path === "/about/" ||
    path === "/skills/" ||
    path === "/best/" ||
    path === "/collections/" ||
    path === "/category/leads-companies-jobs/" ||
    path === "/category/finance-crypto/" ||
    path === "/use-with/codex/" ||
    path === "/best/pdf/";
  const byId = new Map(listings.map((server) => [`${server.owner}/${server.slug}`, server]));
  const dayFor = (path: string, fallback?: string) => (touched(path) ? today : fallback);
  const fresh = newPageEntries(today);
  const freshDay = latestDay(
    fresh.map((entry) => entry.added),
    today,
  );
  const issues = weeklyIssues(today);
  const issueRows = issuesForSitemap(issues.map((issue) => ({ id: issue.id, count: issue.entries.length, lastmod: issue.lastmod })));
  const weeklyDay = latestDay(issueRows.map((issue) => issue.lastmod), today);
  const archiveRows = archivesForSitemap(today);
  const digestUrls = [
    ...(newPageIndexable() ? [urlEntry("/new/", true, freshDay || contentDay)] : []),
    ...archiveRows.map((archive) => urlEntry(`/new/${archive.slug}/`, true, archive.lastmod)),
    ...(digestIndexable()
      ? [
          urlEntry("/weekly/", true, weeklyDay || contentDay),
          ...issueRows.map((issue) => urlEntry(`/weekly/${issue.id}/`, true, issue.lastmod)),
        ]
      : []),
  ];
  const core = [
    urlEntry("/", true, dayFor("/")),
    urlEntry("/all/", true, contentDay),
    ...Array.from({ length: Math.max(0, directorySitemapPageCount("en") - 1) }, (_, index) =>
      urlEntry(`/all/page/${index + 2}/`, true, contentDay),
    ),
    ...digestUrls,
    urlEntry("/collections/", true, dayFor("/collections/")),
    urlEntry("/best/", true, dayFor("/best/")),
    urlEntry("/skills/", true, dayFor("/skills/")),
    urlEntry("/connect/", true, contentDay),
    urlEntry("/api/", false, contentDay),
    urlEntry("/submit/", true, contentDay),
    urlEntry("/about/", true, dayFor("/about/")),
    urlEntry("/what-is-mcp/", true, contentDay),
    urlEntry("/for/", true, contentDay),
    urlEntry("/tools/mcp-config-generator/", true, contentDay),
  ];
  const servers = listings
    .filter((server) => server.indexable)
    .map((server) => urlEntry(`/servers/${server.owner}/${server.slug}/`, server.hasZh, today));
  const skills = SKILLS.filter((skill) => skill.indexable !== false).map((skill) =>
    urlEntry(`/skills/${skill.slug}/`, Boolean(skill.summary_zh), today),
  );
  const guides = [
    ...CATEGORIES.filter((item) => categoryIndexable(item.slug)).map((item) => {
      const path = `/category/${item.slug}/`;
      return urlEntry(path, true, dayFor(path, latestDay(listingsInCategory(item.slug).map(serverDay), today)));
    }),
    ...siteCollections()
      .filter((item) => item.indexable !== false && item.members.length >= 3)
      .map((item) => {
      const path = `/best/${item.slug}/`;
      return urlEntry(
        path,
        true,
        dayFor(path, latestDay([item.updated, ...item.members.map((member) => serverDay(byId.get(member.id) || {}))], today)),
      );
    }),
    urlEntry("/compare/", true, contentDay),
    ...MATCH_PAIRS.filter((pair) => pair.indexable !== false).map((pair) => urlEntry(`/compare/${pair.slug}/`, true, contentDay)),
    urlEntry("/alternatives/", true, contentDay),
    ...ALTERNATIVE_PAGES.map((page) => urlEntry(`/alternatives/${page.slug}/`, true, contentDay)),
    ...GUIDES.map((item) => urlEntry(`/use-with/${item.slug}/`, true, dayFor(`/use-with/${item.slug}/`, contentDay))),
    urlEntry("/use-with/mcp-registry/", true, contentDay),
    urlEntry(submitDirectoriesPath(), false, today),
    ...forPages().map((page) => urlEntry(`/for/${page.client}/${page.task}/`, true, contentDay)),
    ...[...serviceHubPages(), ...authorHubPages()]
      .filter((hub) => hub.indexable)
      .map((hub) => urlEntry(hub.enPath, true, latestDay(hub.days, today))),
  ];
  return { core, servers, skills, guides, contentDay };
}
