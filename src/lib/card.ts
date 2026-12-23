import type { Listing } from "./load.ts";

/** Up to three tool names from the listing, for card chips. */
export function listingToolNames(server: Pick<Listing, "tools">, limit = 3): string[] {
  return (server.tools ?? [])
    .map((tool) => tool?.name?.trim() || "")
    .filter(Boolean)
    .slice(0, limit);
}

/** Card transport label: stdio is local, hosted HTTP/SSE is remote. */
export function transportKind(transport: string | undefined, zh: boolean): string {
  if (!transport) return "";
  if (transport === "stdio") return zh ? "本地" : "Local";
  return zh ? "远程" : "Remote";
}

export function ownerByline(owner: string, zh: boolean): string {
  return zh ? `作者 ${owner}` : `by ${owner}`;
}

export function cardFacts(transport: string | undefined, license: string | undefined, zh: boolean): string {
  return [transportKind(transport, zh), license?.trim() || ""].filter(Boolean).join(" · ");
}
