import { site } from "../site.config.ts";

export function sitemapIndexXml(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${site.url}/sitemap-pages.xml</loc></sitemap>
</sitemapindex>
`;
}
