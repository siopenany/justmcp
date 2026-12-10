export type Tier = "L0" | "L1" | "L2";

export interface QualityInput {
  thin?: boolean;
  status?: string;
  summary_en?: string;
  tasks?: string[];
  categories?: string[];
  install?: unknown;
  tools?: unknown[];
  example_prompts?: string[];
}

/**
 * Page quality. L0 is noindex.
 * Do not add a publisher flag to this function. A test scans this file.
 */
export function qualityTier(s: QualityInput): Tier {
  if (s.thin || s.status === "deprecated") return "L0";
  const tools = s.tools?.length ?? 0;
  const prompts = s.example_prompts?.length ?? 0;
  const core = Boolean(
    s.summary_en &&
      s.summary_en.length >= 20 &&
      (s.tasks?.length ?? 0) > 0 &&
      (s.categories?.length ?? 0) > 0 &&
      s.install,
  );
  if (core && tools > 0 && prompts > 0) return "L2";
  if (core) return "L1";
  return "L0";
}

export function isIndexable(s: QualityInput): boolean {
  return qualityTier(s) !== "L0";
}
