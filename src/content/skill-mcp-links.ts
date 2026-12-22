import type { Skill } from "../data/skills.ts";
import { SKILLS } from "../data/skills.ts";
import type { Listing } from "../lib/load.ts";

/**
 * Primary keyword for a skill when no listing shares its repository.
 * Matching is against the listing name and summary_en.
 */
export const SKILL_MCP_KEYWORDS: Record<string, string | string[]> = {
  pdf: "pdf",
  docx: ["docx", "word", "office"],
  "stripe-docs": "stripe",
  "stripe-best-practices": "stripe",
  firecrawl: "firecrawl",
  "frameworks-on-cloudflare": "cloudflare",
  "cloudflare-one": "cloudflare",
  supabase: "supabase",
  "supabase-postgres-best-practices": "supabase",
};

function githubOwner(repo: string | undefined): string {
  const match = String(repo || "").match(/github\.com\/([^/]+)/i);
  return (match?.[1] || "").toLowerCase();
}

function normRepo(repo: string | undefined): string {
  return String(repo || "")
    .trim()
    .replace(/\.git$/, "")
    .replace(/\/$/, "")
    .toLowerCase();
}

function keywordsFor(slug: string): string[] {
  const value = SKILL_MCP_KEYWORDS[slug];
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).map((item) => item.toLowerCase());
}

function hasKeyword(text: string, keyword: string): boolean {
  const hay = text.toLowerCase();
  if (keyword === "word" || keyword === "office" || keyword === "docx") {
    const source = keyword === "office" ? hay.replace(/\bfamily office\b/g, "") : hay;
    return new RegExp(`\\b${keyword}\\b`, "i").test(source);
  }
  return hay.includes(keyword);
}

function listingId(server: Listing): string {
  return `${server.owner}/${server.slug}`;
}

/** Indexable MCP listings related to a skill. At most four. Empty when nothing matches. */
export function relatedMcpForSkill(skill: Pick<Skill, "slug" | "repo">, listings: Listing[]): Listing[] {
  const repo = normRepo(skill.repo);
  const owner = githubOwner(skill.repo);
  const live = listings.filter((server) => server.indexable && server.status !== "deprecated");
  const exact = live.filter((server) => normRepo(server.repo) === repo && repo);
  const sameOwner = live.filter(
    (server) => owner && githubOwner(server.repo) === owner && normRepo(server.repo) !== repo,
  );
  const byRepo = [...exact, ...sameOwner];
  const pool = byRepo.length
    ? byRepo
    : live.filter((server) => {
        const keywords = keywordsFor(skill.slug);
        if (!keywords.length) return false;
        const hay = `${server.name} ${server.summary_en || ""}`;
        return keywords.some((keyword) => hasKeyword(hay, keyword));
      });
  const keywords = keywordsFor(skill.slug);
  const ranked = [...pool].sort((a, b) => {
    if (!byRepo.length && keywords.length) {
      const hayA = `${a.name} ${a.summary_en || ""}`;
      const hayB = `${b.name} ${b.summary_en || ""}`;
      const rank = (hay: string) => {
        const index = keywords.findIndex((keyword) => hasKeyword(hay, keyword));
        return index === -1 ? keywords.length : index;
      };
      const delta = rank(hayA) - rank(hayB);
      if (delta) return delta;
    }
    return listingId(a).localeCompare(listingId(b));
  });
  const seen = new Set<string>();
  const links: Listing[] = [];
  for (const server of ranked) {
    const id = listingId(server);
    if (seen.has(id)) continue;
    seen.add(id);
    links.push(server);
    if (links.length === 4) break;
  }
  return links;
}

/** Skills whose repository is the same URL as the listing. */
export function relatedSkillsForListing(server: Pick<Listing, "repo">): Skill[] {
  const repo = normRepo(server.repo);
  if (!repo) return [];
  return SKILLS.filter((skill) => skill.indexable !== false && normRepo(skill.repo) === repo).sort((a, b) =>
    a.slug.localeCompare(b.slug),
  );
}
