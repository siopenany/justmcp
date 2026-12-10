import type { APIRoute } from "astro";
import { COLLECTIONS } from "../content/collections.ts";
import { GUIDES } from "../content/guides.ts";
import { SKILLS } from "../data/skills.ts";
import { allListings, CATEGORIES, categoryIndexable } from "../lib/load.ts";
import { site } from "../site.config.ts";

function absolute(path: string): string {
  return new URL(path, site.url).toString();
}

function urls(enPath: string, hasZh: boolean): string {
  const en = absolute(enPath);
  const zh = absolute(enPath === "/" ? "/zh/" : `/zh${enPath}`);
  const alternates = [
    { hreflang: "en", href: en },
    { hreflang: "x-default", href: en },
  ];
  if (hasZh) alternates.splice(1, 0, { hreflang: "zh-Hans", href: zh });
  const locs = hasZh ? [en, zh] : [en];
  return locs
    .map((loc) => {
      const links = alternates
        .map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${alt.href}"/>`)
        .join("\n");
      return `  <url>\n    <loc>${loc}</loc>\n${links}\n  </url>`;
    })
    .join("\n");
}

export const GET: APIRoute = () => {
  const blocks = [
    urls("/", true),
    urls("/all/", true),
    urls("/collections/", true),
    urls("/skills/", true),
    ...SKILLS.map((skill) => urls(`/skills/${skill.slug}/`, true)),
    urls("/connect/", true),
    urls("/submit/", true),
    urls("/about/", true),
    urls("/what-is-mcp/", true),
    ...CATEGORIES.filter((item) => categoryIndexable(item.slug)).map((item) => urls(`/category/${item.slug}/`, true)),
    ...COLLECTIONS.map((item) => urls(`/best/${item.slug}/`, true)),
    ...GUIDES.map((item) => urls(`/use-with/${item.slug}/`, true)),
    ...allListings()
      .filter((server) => server.indexable)
      .map((server) => urls(`/servers/${server.owner}/${server.slug}/`, server.hasZh)),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${blocks.join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
