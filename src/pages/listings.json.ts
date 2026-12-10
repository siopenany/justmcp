import type { APIRoute } from "astro";
import { listingsJson } from "../lib/llms.ts";

export const GET: APIRoute = () => {
  return new Response(JSON.stringify(listingsJson()), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
