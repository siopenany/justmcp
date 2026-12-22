import raw from "./skills.json" with { type: "json" };

export interface Skill {
  slug: string;
  name: string;
  group: "documents" | "design" | "development" | "data" | "practice";
  summary_en: string;
  summary_zh?: string;
  author: string;
  repo: string;
  path: string;
  source_url: string;
  license: string;
  license_url: string;
  install: string;
  install_command: string;
  files: string[];
  logo?: string;
  logo_webp?: string;
  logo_source?: string;
  /** Day this skill was added to the JustMCP catalog, YYYY-MM-DD. */
  added: string;
  /** False keeps the page up and out of the sitemap. Omitted means indexable. */
  indexable?: boolean;
  /** Repository push date, when we have one. */
  updated?: string;
}

export const SKILLS: Skill[] = raw;

export const SKILL_GROUPS: { id: Skill["group"]; en: string; zh: string }[] = [
  { id: "documents", en: "Documents", zh: "文档" },
  { id: "design", en: "Design", zh: "设计" },
  { id: "development", en: "Development", zh: "开发" },
  { id: "data", en: "Data", zh: "数据" },
  { id: "practice", en: "Working with the agent", zh: "和 Agent 一起工作" },
];

export function skillBySlug(slug: string): Skill | undefined {
  return SKILLS.find((skill) => skill.slug === slug);
}
