import { directoryEntries } from "../../lib/directory-data.ts";

export const prerender = true;

export function GET() {
  return new Response(JSON.stringify(directoryEntries("en")), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
