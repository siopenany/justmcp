import type { APIRoute } from "astro";
import { ogForAsset } from "../../lib/og/catalog.ts";
import { renderOgPng } from "../../lib/og/render.ts";

export const GET: APIRoute = async () => {
  const png = await renderOgPng(ogForAsset("/og/home.png"));
  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
