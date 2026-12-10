import listingIds from "./listing-ids.json";
import { handleViews, type ViewsEnv } from "../src/lib/views.ts";

const allow = new Set(listingIds);

export interface Env extends ViewsEnv {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/views" || url.pathname.startsWith("/api/views/")) {
      return handleViews(request, env, allow);
    }
    if (url.pathname.startsWith("/api/")) {
      return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
    }
    return env.ASSETS.fetch(request);
  },
};
