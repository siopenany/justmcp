import type { APIRoute } from "astro";
import { ogCards, ogForAsset } from "../../lib/og/catalog.ts";
import { renderOgPng } from "../../lib/og/render.ts";

export function getStaticPaths() {
  return ogCards()
    .filter((card) => card.asset !== "/og/home.png")
    .map((card) => ({
      params: { slug: card.asset.slice("/og/".length, -".png".length) },
    }));
}

export const GET: APIRoute = async ({ params }) => {
  const slug = typeof params.slug === "string" ? params.slug : "";
  const png = await renderOgPng(ogForAsset(`/og/${slug}.png`));
  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
