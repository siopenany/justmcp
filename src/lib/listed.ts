import { site } from "../site.config.ts";
import { absolute } from "./seo.ts";

/** Generic listing badge. Dynamic per-listing SVG routes are not used on this static stack. */
export const LISTED_BADGE_PATH = "/badge.svg";
export const LISTED_BADGE_ALT = "Listed on JustMCP";
export const CLAIM_TEMPLATE = "claim-listing.yml";

export function listedBadgeUrl(): string {
  return absolute(LISTED_BADGE_PATH);
}

export function listedMarkdown(listingUrl: string): string {
  return `[![${LISTED_BADGE_ALT}](${listedBadgeUrl()})](${listingUrl})`;
}

export function listedHtml(listingUrl: string): string {
  return `<a href="${listingUrl}"><img src="${listedBadgeUrl()}" alt="${LISTED_BADGE_ALT}" height="20"></a>`;
}

export function serverListingId(owner: string, slug: string): string {
  return `${owner}/${slug}`;
}

export function skillListingId(slug: string): string {
  return `skills/${slug}`;
}

export function claimIssueUrl(listingId: string, pageUrl: string): string {
  const params = new URLSearchParams({
    template: CLAIM_TEMPLATE,
    title: `Claim listing: ${listingId}`,
    listing: listingId,
    url: pageUrl,
  });
  return `${site.issues}/new?${params.toString()}`;
}

export function snippetId(prefix: string, listingId: string): string {
  return `${prefix}-${listingId.replace(/[^a-zA-Z0-9]+/g, "-")}`;
}
