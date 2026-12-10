import type { Locale } from "../site.config.ts";

export function withLocale(locale: Locale, path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const slashed = normalized.endsWith("/") ? normalized : `${normalized}/`;
  if (locale === "zh") return slashed === "/" ? "/zh/" : `/zh${slashed}`;
  return slashed;
}

export function serverPath(locale: Locale, server: { owner: string; slug: string }): string {
  return withLocale(locale, `/servers/${server.owner}/${server.slug}/`);
}

export function categoryPath(locale: Locale, slug: string): string {
  return withLocale(locale, `/category/${slug}/`);
}

export function collectionPath(locale: Locale, slug: string): string {
  return withLocale(locale, `/best/${slug}/`);
}

export function skillPath(locale: Locale): string {
  return withLocale(locale, "/skills/");
}

export function skillDetailPath(locale: Locale, slug: string): string {
  return withLocale(locale, `/skills/${slug}/`);
}

export function allMcpPath(locale: Locale): string {
  return withLocale(locale, "/all/");
}

export function connectPath(locale: Locale): string {
  return withLocale(locale, "/connect/");
}

export function guidePath(locale: Locale, slug: string): string {
  return withLocale(locale, `/use-with/${slug}/`);
}
