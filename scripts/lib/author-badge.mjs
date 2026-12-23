/**
 * Detect a JustMCP README badge. A match is the site host plus /badge or /badges/.
 * Other mentions of the host do not count.
 */

export const BADGE_HOST = "justmcp.openany.si";

const BADGE_LINK = /justmcp\.openany\.si\/(?:badge(?:\.svg)?|badges\/)/i;

export function readmeHasJustmcpBadge(text) {
  return BADGE_LINK.test(String(text || ""));
}

export function githubRepoKey(repoUrl) {
  const match = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/i.exec(String(repoUrl || "").trim());
  if (!match) return "";
  return `${match[1]}/${match[2]}`.toLowerCase();
}
