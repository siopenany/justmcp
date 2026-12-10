import { site } from "../site.config.ts";

export interface ListEntry {
  name: string;
  url: string;
}

export interface FaqEntry {
  q: string;
  a: string;
}

export function websiteJsonLd(description: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url}/#website`,
    name: site.name,
    url: `${site.url}/`,
    description,
    inLanguage: ["en", "zh-Hans"],
    publisher: { "@id": `${site.url}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${site.url}/search/?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function organizationJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${site.url}/#organization`,
    name: site.name,
    url: `${site.url}/`,
    email: site.contact,
    sameAs: [site.repo, site.openany],
  };
}

export function itemListJsonLd(name: string, items: ListEntry[]): Record<string, unknown> | null {
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: item.url,
    })),
  };
}

export function softwareAppJsonLd(input: {
  name: string;
  description: string;
  url: string;
  author: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: input.name,
    description: input.description,
    url: input.url,
    applicationCategory: "DeveloperApplication",
    installUrl: `${input.url}#install`,
    author: { "@type": "Organization", name: input.author },
  };
}

export function faqJsonLd(faqs: FaqEntry[]): Record<string, unknown> | null {
  const rows = faqs.filter((item) => item.q.trim() && item.a.trim());
  if (!rows.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: rows.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function sourceCodeJsonLd(input: {
  name: string;
  description: string;
  url: string;
  repository: string;
  license: string;
  author: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: input.name,
    description: input.description,
    url: input.url,
    codeRepository: input.repository,
    programmingLanguage: "Markdown",
    license: input.license,
    author: { "@type": "Organization", name: input.author },
  };
}

export function howToJsonLd(input: {
  name: string;
  description: string;
  steps: { name: string; text: string; url?: string }[];
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: input.name,
    description: input.description,
    step: input.steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.name,
      text: step.text,
      ...(step.url ? { url: step.url } : {}),
    })),
  };
}

export function compactJsonLd(items: Array<Record<string, unknown> | null>): Record<string, unknown>[] {
  return items.filter((item): item is Record<string, unknown> => item !== null);
}
