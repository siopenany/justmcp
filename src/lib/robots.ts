import { site } from "../site.config.ts";

/** Explicit allow for the major search and AI crawlers, plus everyone else. */
const AGENTS = [
  "*",
  "Googlebot",
  "Bingbot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "PerplexityBot",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "CCBot",
];

export function robotsTxt(origin = site.url): string {
  const groups = AGENTS.map((agent) => `User-agent: ${agent}\nAllow: /\n`).join("\n");
  return `${groups}\nSitemap: ${origin}/sitemap.xml\nSitemap: ${origin}/sitemap-index.xml\n`;
}
