import type { APIRoute } from "astro";
import { llmsTxt } from "../lib/llms.ts";

export const GET: APIRoute = () => {
  return new Response(llmsTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
