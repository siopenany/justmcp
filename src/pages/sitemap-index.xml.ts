import type { APIRoute } from "astro";
import { sitemapIndexXml } from "../lib/sitemap.ts";

export const GET: APIRoute = () => {
  return new Response(sitemapIndexXml(), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
