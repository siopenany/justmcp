import type { APIRoute } from "astro";
import { ATOM_CONTENT_TYPE, newAtomFeed } from "../../lib/new-archive.ts";

export const GET: APIRoute = () => {
  return new Response(newAtomFeed("en"), {
    headers: {
      "Content-Type": ATOM_CONTENT_TYPE,
      "X-Content-Type-Options": "nosniff",
    },
  });
};
