import type { APIRoute } from "astro";
import { COLLECTIONS } from "../content/collections.ts";
import { CATEGORIES } from "../lib/load.ts";
import { site } from "../site.config.ts";

export const GET: APIRoute = () => {
  const collections = COLLECTIONS.map(
    (item) => `- [${item.title_en}](${site.url}/best/${item.slug}/)`,
  ).join("\n");
  const categories = CATEGORIES.map(
    (item) => `- [${item.name_en}](${site.url}/category/${item.slug}/)`,
  ).join("\n");
  const body = `# JustMCP

> Neutral directory of MCP servers. Find a server by the task you need done.

JustMCP lists MCP servers as one JSON file each in a public Apache-2.0 repository. English pages are canonical. A Chinese page exists only when the listing includes a Chinese summary. Thin registry imports are noindex.

This site does not proxy MCP servers and does not call them.

## Collections
${collections}

## Categories
${categories}

## Setup
- [Claude Desktop](${site.url}/use-with/claude/)
- [Cursor](${site.url}/use-with/cursor/)
- [Codex](${site.url}/use-with/codex/)

## Submit
- [For agents](${site.url}/submit.md)
- [Schema](${site.url}/schema/server.v1.json)
- [Submit page](${site.url}/submit/)

## About
- [About JustMCP](${site.url}/about/)
- Contact: ${site.contact}
- Repository: ${site.repo}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
