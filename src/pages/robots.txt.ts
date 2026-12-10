import type { APIRoute } from "astro";
import { site } from "../site.config.ts";

export const GET: APIRoute = () => {
  const body = site.noindex
    ? "User-agent: *\nDisallow: /\n"
    : `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap-index.xml\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
