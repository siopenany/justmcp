import { API_CORS, isPublicJsonPath } from "./public-api.ts";

export interface AssetEnv {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

function withCors(response: Response, json: boolean): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(API_CORS)) headers.set(key, value);
  if (json && !headers.get("content-type")?.includes("json")) {
    headers.set("content-type", "application/json; charset=utf-8");
  }
  headers.set("x-content-type-options", "nosniff");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/** Serve the docs page or a built JSON file, and add CORS on the JSON responses. */
export async function handlePublicApi(request: Request, env: AssetEnv): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: API_CORS });
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { ...API_CORS, allow: "GET, HEAD, OPTIONS" },
    });
  }
  const json = isPublicJsonPath(url.pathname);
  const assetRequest =
    url.pathname === "/api"
      ? new Request(new URL("/api/", url), request)
      : request;
  const asset = await env.ASSETS.fetch(assetRequest);
  if (!json) return asset;
  if (asset.status === 404) {
    return Response.json({ error: "Not found" }, { status: 404, headers: { ...API_CORS, "cache-control": "no-store" } });
  }
  return withCors(asset, true);
}
