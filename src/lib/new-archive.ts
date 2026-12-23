import { SKILLS } from "../data/skills.ts";
import later from "../../data/index-later.json" with { type: "json" };
import type { Locale } from "../site.config.ts";
import { isoWeekId, weekBounds } from "./digest.ts";
import { allListings, displayName, displaySummary, type Listing } from "./load.ts";
import { serverPath, skillDetailPath, withLocale } from "./paths.ts";
import { absolute } from "./seo.ts";
import { clampDay, utcDay } from "./sitemap.ts";

/** Archive pages with fewer listings than this stay noindex. */
export const ARCHIVE_INDEX_MIN = 3;

/** /new/ covers this many UTC days, including today. */
export const NEW_PAGE_DAYS = 7;

export const FEED_CAP = 50;
export const FEED_PATH = "/feed.xml";
export const FEED_PATH_ZH = "/zh/feed.xml";
export const ATOM_CONTENT_TYPE = "application/atom+xml; charset=utf-8";

const WEEK_PATH = /^(\d{4})-w(\d{2})$/;

export interface NewEntry {
  kind: "server" | "skill";
  id: string;
  name: string;
  nameZh: string;
  summary: string;
  summaryZh: string;
  path: string;
  hasZh: boolean;
  added: string;
}

export interface WeekArchive {
  /** URL slug, e.g. 2026-w52 */
  slug: string;
  /** ISO week id, e.g. 2026-W52 */
  id: string;
  start: string;
  end: string;
  entries: NewEntry[];
  lastmod: string;
}

interface LaterFile {
  pages?: { path?: string; hold?: boolean }[];
}

export function weekSlug(isoId: string): string {
  return isoId.replace("-W", "-w");
}

export function isoIdFromSlug(slug: string): string | undefined {
  const match = WEEK_PATH.exec(slug);
  if (!match) return undefined;
  return `${match[1]}-W${match[2]}`;
}

export function newListingsPath(locale: Locale): string {
  return withLocale(locale, "/new/");
}

export function weekArchivePath(locale: Locale, slug: string): string {
  return withLocale(locale, `/new/${slug}/`);
}

export function feedPath(locale: Locale): string {
  return locale === "zh" ? FEED_PATH_ZH : FEED_PATH;
}

function dayOffset(day: string, days: number): string {
  const utc = new Date(`${day}T00:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export function newPageWindow(today = utcDay()): { start: string; end: string } {
  return { start: dayOffset(today, 1 - NEW_PAGE_DAYS), end: today };
}

function inWindow(day: string, start: string, end: string): boolean {
  return Boolean(day) && day >= start && day <= end;
}

function serverEntry(server: Listing, today: string): NewEntry | undefined {
  if (server.status === "deprecated") return undefined;
  const added = clampDay(server.added, today);
  if (!added) return undefined;
  const name = displayName(server, "en");
  return {
    kind: "server",
    id: `${server.owner}/${server.slug}`,
    name,
    nameZh: server.name_zh || name,
    summary: displaySummary(server, "en"),
    summaryZh: server.summary_zh || displaySummary(server, "en"),
    path: serverPath("en", server),
    hasZh: server.hasZh,
    added,
  };
}

function skillEntries(today: string): NewEntry[] {
  const entries: NewEntry[] = [];
  for (const skill of SKILLS) {
    const added = clampDay(skill.added, today);
    if (!added) continue;
    entries.push({
      kind: "skill",
      id: skill.slug,
      name: skill.name,
      nameZh: skill.name,
      summary: skill.summary_en,
      summaryZh: skill.summary_zh || skill.summary_en,
      path: skillDetailPath("en", skill.slug),
      hasZh: Boolean(skill.summary_zh),
      added,
    });
  }
  return entries;
}

const entryCache = new Map<string, NewEntry[]>();

/** Servers and skills with a catalog added date. Deprecated servers are left out. */
export function catalogNewEntries(today = utcDay()): NewEntry[] {
  const hit = entryCache.get(today);
  if (hit) return hit;
  const entries = [
    ...allListings().flatMap((server) => {
      const entry = serverEntry(server, today);
      return entry ? [entry] : [];
    }),
    ...skillEntries(today),
  ];
  entryCache.set(today, entries);
  return entries;
}

export function compareNew(a: NewEntry, b: NewEntry): number {
  const byDate = b.added.localeCompare(a.added);
  if (byDate !== 0) return byDate;
  if (a.kind !== b.kind) return a.kind === "server" ? -1 : 1;
  return a.id.localeCompare(b.id);
}

export function newHref(entry: NewEntry, locale: Locale): string {
  if (locale === "zh" && entry.hasZh) return entry.path === "/" ? "/zh/" : `/zh${entry.path}`;
  return entry.path;
}

/** Newly added servers and skills in the latest 7 UTC days. */
export function newPageEntries(today = utcDay()): NewEntry[] {
  const { start, end } = newPageWindow(today);
  return catalogNewEntries(today)
    .filter((entry) => inWindow(entry.added, start, end))
    .sort(compareNew);
}

export function feedEntries(today = utcDay(), cap = FEED_CAP): NewEntry[] {
  return [...catalogNewEntries(today)].sort(compareNew).slice(0, cap);
}

const weekCache = new Map<string, WeekArchive[]>();

export function weekArchives(today = utcDay()): WeekArchive[] {
  const hit = weekCache.get(today);
  if (hit) return hit;
  const current = isoWeekId(today);
  const grouped = new Map<string, NewEntry[]>();
  if (current) {
    for (const entry of catalogNewEntries(today)) {
      const week = isoWeekId(entry.added);
      if (!week || week > current) continue;
      const list = grouped.get(week) ?? [];
      list.push(entry);
      grouped.set(week, list);
    }
  }
  const archives = [...grouped.keys()]
    .sort()
    .flatMap((id) => {
      const bounds = weekBounds(id);
      const entries = [...(grouped.get(id) ?? [])].sort(compareNew);
      if (!bounds || entries.length === 0) return [];
      const lastmod = entries.reduce((latest, entry) => (entry.added > latest ? entry.added : latest), bounds.start);
      return [{ slug: weekSlug(id), id, start: bounds.start, end: bounds.end, entries, lastmod }];
    });
  weekCache.set(today, archives);
  return archives;
}

export function weekArchive(slug: string, today = utcDay()): WeekArchive | undefined {
  return weekArchives(today).find((item) => item.slug === slug);
}

function releasedArchivePaths(): Set<string> {
  const pages = (later as LaterFile).pages ?? [];
  return new Set(pages.filter((row) => row.hold === false && row.path).map((row) => String(row.path)));
}

/**
 * /new/ itself is indexable.
 * Weekly archives stay noindex until data/index-later.json releases them,
 * and any archive with fewer than 3 items stays noindex.
 */
export function newPageIndexable(): boolean {
  return true;
}

export function archiveIndexable(archive: WeekArchive): boolean {
  if (archive.entries.length < ARCHIVE_INDEX_MIN) return false;
  return releasedArchivePaths().has(`/new/${archive.slug}/`);
}

export function archivesForSitemap(today = utcDay()): WeekArchive[] {
  return weekArchives(today).filter(archiveIndexable);
}

function xmlEscape(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function atomTime(day: string): string {
  return `${day.slice(0, 10)}T00:00:00Z`;
}

/** Atom 1.0 feed of the newest added servers and skills. */
export function newAtomFeed(locale: Locale = "en", today = utcDay(), cap = FEED_CAP): string {
  const zh = locale === "zh";
  const entries = feedEntries(today, cap);
  const updated = entries.reduce((latest, entry) => (entry.added > latest ? entry.added : latest), today);
  const self = feedPath(locale);
  const page = newListingsPath(locale);
  const body = entries
    .map((entry) => {
      const href = newHref(entry, locale);
      const name = zh && entry.hasZh ? entry.nameZh : entry.name;
      const summary = (zh && entry.hasZh ? entry.summaryZh : entry.summary) || name;
      return `  <entry>
    <title>${xmlEscape(name)}</title>
    <id>${xmlEscape(absolute(href))}</id>
    <link rel="alternate" type="text/html" href="${xmlEscape(absolute(href))}"/>
    <updated>${atomTime(entry.added)}</updated>
    <summary>${xmlEscape(summary)}</summary>
    <category term="${entry.kind}" label="${entry.kind === "skill" ? (zh ? "技能" : "Skill") : zh ? "服务器" : "Server"}"/>
  </entry>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${zh ? "JustMCP 新收录" : "New listings on JustMCP"}</title>
  <id>${xmlEscape(absolute(self))}</id>
  <updated>${atomTime(updated)}</updated>
  <author><name>JustMCP</name></author>
  <link rel="self" type="application/atom+xml" href="${xmlEscape(absolute(self))}"/>
  <link rel="alternate" type="text/html" href="${xmlEscape(absolute(page))}"/>
${body}
</feed>
`;
}
