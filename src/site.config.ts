/**
 * The public site is indexable.
 * Set SITE_NOINDEX=true to put the whole site back to noindex.
 * Thin listings, /search/, and /submit.md stay noindex either way.
 */
export const site = {
  url: "https://justmcp.openany.si",
  name: "JustMCP",
  noindex: process.env.SITE_NOINDEX === "true",
  maxDetailPages: 3000,
  /** Stars below this are omitted for every listing. Monorepo stars are shared. */
  starThreshold: 10,
  repo: "https://github.com/siopenany/justmcp",
  issues: "https://github.com/siopenany/justmcp/issues",
  contact: "team@openany.si",
  openany: "https://openany.si/",
  openanyKeys: "https://openany.si/dashboard/?page=api-keys",
} as const;

export type Locale = "en" | "zh";
