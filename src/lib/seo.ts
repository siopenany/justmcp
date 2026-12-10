import { site, type Locale } from "../site.config.ts";

export function absolute(path: string): string {
  return new URL(path, site.url).toString();
}

export function alternatesFor(path: string, hasZh: boolean): { hreflang: string; href: string }[] {
  const en = path.startsWith("/zh/") ? path.slice(3) : path;
  const english = en === "" ? "/" : en;
  const links = [
    { hreflang: "en", href: absolute(english) },
    { hreflang: "x-default", href: absolute(english) },
  ];
  if (hasZh) {
    links.splice(1, 0, { hreflang: "zh-Hans", href: absolute(english === "/" ? "/zh/" : `/zh${english}`) });
  }
  return links;
}

export function canonicalFor(locale: Locale, path: string): string {
  const en = path.startsWith("/zh/") ? path.slice(3) || "/" : path;
  if (locale === "zh") return absolute(en === "/" ? "/zh/" : `/zh${en}`);
  return absolute(en);
}

export function switchHref(locale: Locale, path: string, hasZh: boolean): string {
  const en = path.startsWith("/zh/") ? path.slice(3) || "/" : path;
  if (locale === "zh") return en;
  return hasZh ? (en === "/" ? "/zh/" : `/zh${en}`) : en;
}
