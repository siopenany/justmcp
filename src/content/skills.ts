import raw from "./skills.json";

export interface Skill {
  id: string;
  owner: string;
  slug: string;
  skill: string;
  title_en: string;
  title_zh: string;
  summary_en: string;
  summary_zh: string;
  repo: string;
  skill_url: string;
  path: string;
}

export const SKILLS: Skill[] = raw;
