/**
 * Site-wide noindex stays ON until launch.
 * Set SITE_NOINDEX=false for the production build to allow indexing.
 * Per-page rules (thin listings, search, submit.md) still apply after that.
 */
export const site = {
  url: "https://justmcp.openany.si",
  name: "JustMCP",
  noindex: process.env.SITE_NOINDEX !== "false",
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
