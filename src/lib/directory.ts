import { featuredFirst } from "./author-badge.ts";
import { compareListed, compareRecent } from "./recent.ts";
import { matchByText, type TextSearchResult } from "./search-text.ts";

/** How many cards the homepage paints before “Load more”. */
export const PAGE_SIZE = 24;

/**
 * Real task strings. The first four match the old homepage examples
 * (keyword research, Xiaohongshu, email lookup, token prices) where the
 * listing data has that exact task. Others are tasks used by at least
 * four listings.
 */
const PINNED_TASKS = ["keyword research", "xiaohongshu", "email verification", "market data"];

const TASK_LABELS: Record<string, { en: string; zh: string }> = {
  "keyword research": { en: "Keyword research", zh: "关键词研究" },
  xiaohongshu: { en: "Xiaohongshu", zh: "小红书" },
  "email verification": { en: "Email verification", zh: "邮箱核对" },
  "market data": { en: "Market data", zh: "行情数据" },
  "social content research": { en: "Social content", zh: "社交内容" },
  "page extraction": { en: "Page extraction", zh: "页面提取" },
  "web search": { en: "Web search", zh: "网页搜索" },
  "travel search": { en: "Travel search", zh: "旅行查询" },
  "database query": { en: "Database query", zh: "数据库查询" },
  sql: { en: "SQL", zh: "SQL" },
  "product research": { en: "Product research", zh: "商品研究" },
  "company research": { en: "Company research", zh: "公司研究" },
  "documents and calendar": { en: "Documents and calendar", zh: "文档与日历" },
  "developer tools": { en: "Developer tools", zh: "开发者工具" },
  "media lookup": { en: "Media lookup", zh: "媒体查询" },
  "product comparison": { en: "Product comparison", zh: "商品对比" },
  "creator research": { en: "Creator research", zh: "创作者研究" },
  "comment analysis": { en: "Comment analysis", zh: "评论分析" },
  "browser automation": { en: "Browser automation", zh: "浏览器自动化" },
  "reference lookup": { en: "Reference lookup", zh: "资料查询" },
};

export interface DirectoryEntry {
  id: string;
  owner: string;
  slug: string;
  name: string;
  summary: string;
  href: string;
  letter: string;
  tasks: string[];
  categories: string[];
  /** Display name of the first listing category, for the card pill. */
  categoryLabel?: string;
  /** First listing category slug, for the pill color. */
  categorySlug?: string;
  /** Up to three tool names from the listing. */
  tools?: string[];
  transport?: string;
  license?: string;
  collections: string[];
  added: string;
  /** Best listing date: registry updatedAt, then the listing added date, then repo push date. */
  listed?: string;
  thin?: boolean;
  logo?: string;
  logoWebp?: string;
  useLetter?: boolean;
  haystack: string;
  featured?: boolean;
}

export interface DirectoryQuery {
  /** "" | "all" | "recent" | "cat:<slug>" | "col:<slug>" */
  view: string;
  task: string;
  q: string;
}

export interface DirectorySearch extends TextSearchResult<DirectoryEntry> {}

export function taskLabel(task: string, zh: boolean): string {
  const row = TASK_LABELS[task];
  if (row) return zh ? row.zh : row.en;
  if (!task) return task;
  return task.charAt(0).toUpperCase() + task.slice(1);
}

/** Chip order: pinned tasks that exist, then tasks shared by at least four listings. */
export function taskChipIds(taskLists: readonly (readonly string[])[]): string[] {
  const counts = new Map<string, number>();
  for (const tasks of taskLists) {
    const seen = new Set<string>();
    for (const task of tasks) {
      if (!task || seen.has(task)) continue;
      seen.add(task);
      counts.set(task, (counts.get(task) ?? 0) + 1);
    }
  }
  const pinned = PINNED_TASKS.filter((task) => (counts.get(task) ?? 0) > 0);
  const pinnedSet = new Set<string>(pinned);
  const rest = [...counts.entries()]
    .filter(([task, count]) => count >= 4 && !pinnedSet.has(task))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([task]) => task);
  return [...pinned, ...rest];
}

/**
 * Sort tab, task chip, and search all apply together.
 * "all" is the default All MCP order: newest catalog `added` date, then owner/slug.
 * It does not use quality rank, publisher, or a community registry timestamp.
 * "recent" still sorts by the best listing date (`listed`, then `added`).
 * "cat:<slug>" and "col:<slug>" still filter, so older homepage URLs keep working.
 * Any other view value leaves the ranked order from the caller.
 */
function searchText(item: DirectoryEntry): string {
  if (item.haystack) return item.haystack;
  return [item.name, item.summary, item.owner, item.slug, ...item.tasks, ...item.categories].join(" ").toLowerCase();
}

function byView(view: string) {
  if (view === "all") return compareListed;
  if (view === "recent") {
    return (a: DirectoryEntry, b: DirectoryEntry) =>
      compareRecent({ ...a, added: a.listed || a.added }, { ...b, added: b.listed || b.added });
  }
  return null;
}

/**
 * Task chips and category or collection views still filter first.
 * The text query then requires every kept token, or falls back to
 * listings that match any token, ranked by how many tokens hit.
 */
export function directorySearch(items: readonly DirectoryEntry[], query: DirectoryQuery): DirectorySearch {
  const view = query.view.trim();
  const task = query.task.trim();
  const category = view.startsWith("cat:") ? view.slice(4) : "";
  const collection = view.startsWith("col:") ? view.slice(4) : "";
  const structural = items.filter((item) => {
    if (category && !item.categories.includes(category)) return false;
    if (collection && !item.collections.includes(collection)) return false;
    if (task && !item.tasks.includes(task)) return false;
    return true;
  });
  const order = byView(view);
  const searched = matchByText(structural, searchText, query.q, order ?? undefined);
  const ordered = searched.mode === "empty" && order ? { ...searched, items: [...searched.items].sort(order) } : searched;
  if (query.q.trim()) return ordered;
  return { ...ordered, items: featuredFirst(ordered.items, (item) => item.id) };
}

export function applyDirectory(items: readonly DirectoryEntry[], query: DirectoryQuery): DirectoryEntry[] {
  return directorySearch(items, query).items;
}
