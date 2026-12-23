import { SKILLS } from "../data/skills.ts";
import { primaryInstallCommand } from "./install.ts";
import { allListings, CATEGORIES, type Listing } from "./load.ts";
import { serverPath, skillPagePath } from "./paths.ts";
import { absolute } from "./seo.ts";
import { site } from "../site.config.ts";

export const API_CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "content-type, accept",
  "access-control-max-age": "86400",
} as const;

export interface CompactServer {
  id: string;
  name: string;
  summary: string;
  category: string;
  categories: string[];
  tags: string[];
  transport: string;
  remote: string | null;
  install: string;
  repo: string;
  url: string;
}

export interface PublicSkill {
  slug: string;
  name: string;
  summary: string;
  category: string;
  tags: string[];
  repo: string;
  license: string;
  install: string;
  url: string;
}

function liveListings(): Listing[] {
  return allListings().filter((item) => item.status !== "deprecated");
}

function remoteUrl(server: Listing): string | null {
  if (server.install.url && server.transport !== "stdio") return server.install.url;
  if (server.install.url && !server.install.command) return server.install.url;
  return null;
}

export function compactServer(server: Listing): CompactServer {
  return {
    id: `${server.owner}/${server.slug}`,
    name: server.name,
    summary: server.summary_en,
    category: server.categories[0] || "other",
    categories: server.categories,
    tags: server.tasks,
    transport: server.transport,
    remote: remoteUrl(server),
    install: primaryInstallCommand(server),
    repo: server.repo,
    url: absolute(serverPath("en", server)),
  };
}

export function publicServer(server: Listing): Record<string, unknown> {
  const env = (server.install.env ?? []).map((item) => ({
    name: item.name,
    secret: Boolean(item.secret),
    required: item.required ?? null,
    required_for: item.required_for ?? null,
    description: item.description,
    description_zh: item.description_zh ?? null,
  }));
  return {
    id: `${server.owner}/${server.slug}`,
    owner: server.owner,
    slug: server.slug,
    name: server.name,
    name_zh: server.name_zh ?? null,
    summary: server.summary_en,
    summary_zh: server.summary_zh ?? null,
    description: server.description_en ?? null,
    description_zh: server.description_zh ?? null,
    categories: server.categories,
    tags: server.tasks,
    transport: server.transport,
    remote: remoteUrl(server),
    install: {
      snippet: primaryInstallCommand(server),
      npm: server.install.npm ?? null,
      pypi: server.install.pypi ?? null,
      docker: server.install.docker ?? null,
      url: server.install.url ?? null,
      command: server.install.command ?? null,
      args: server.install.args ?? [],
      env,
    },
    tools: (server.tools ?? []).map((tool) => ({
      name: tool.name,
      description: tool.description,
      description_zh: tool.description_zh ?? null,
    })),
    example_prompts: server.example_prompts ?? [],
    example_prompts_zh: server.example_prompts_zh ?? [],
    limits: server.limits_en ?? [],
    limits_zh: server.limits_zh ?? [],
    faq: (server.faq ?? []).map((item) => ({
      q: item.q,
      a: item.a,
      q_zh: item.q_zh ?? null,
      a_zh: item.a_zh ?? null,
    })),
    license: server.license ?? null,
    docs_url: server.docs_url ?? null,
    website: server.website ?? null,
    repo: server.repo,
    subfolder: server.subfolder ?? null,
    publisher: server.publisher ?? null,
    source: server.source ?? (server.first_party ? "openany" : "verified"),
    indexable: server.indexable,
    added: server.added ?? null,
    last_updated: server.last_updated ?? server.registry_updated ?? null,
    url: absolute(serverPath("en", server)),
    url_zh: server.hasZh ? absolute(serverPath("zh", server)) : null,
  };
}

export function serversIndex(): { site: string; servers: CompactServer[] } {
  return {
    site: site.url,
    servers: liveListings()
      .map(compactServer)
      .sort((a, b) => a.id.localeCompare(b.id)),
  };
}

export function serverById(owner: string, name: string): Record<string, unknown> | undefined {
  const found = liveListings().find((item) => item.owner === owner && item.slug === name);
  return found ? publicServer(found) : undefined;
}

export function serverStaticPaths(): { params: { owner: string; name: string } }[] {
  return liveListings().map((item) => ({ params: { owner: item.owner, name: item.slug } }));
}

export function skillsIndex(): { site: string; skills: PublicSkill[] } {
  return {
    site: site.url,
    skills: SKILLS.map((skill) => ({
      slug: skill.slug,
      name: skill.name,
      summary: skill.summary_en,
      category: skill.group,
      tags: [skill.group, skill.author].filter(Boolean),
      repo: skill.repo,
      license: skill.license,
      install: skill.install_command || skill.install,
      url: absolute(skillPagePath("en", skill)),
    })).sort((a, b) => a.slug.localeCompare(b.slug)),
  };
}

export function categoriesIndex(): {
  site: string;
  categories: { slug: string; name: string; name_zh: string; summary: string; url: string }[];
} {
  return {
    site: site.url,
    categories: CATEGORIES.map((item) => ({
      slug: item.slug,
      name: item.name_en,
      name_zh: item.name_zh,
      summary: item.blurb_en,
      url: absolute(`/category/${item.slug}/`),
    })),
  };
}

export function jsonResponse(data: unknown): Response {
  return new Response(`${JSON.stringify(data)}\n`, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

export function isPublicApiPath(pathname: string): boolean {
  if (pathname === "/api" || pathname === "/api/") return true;
  return pathname === "/api/v1" || pathname.startsWith("/api/v1/");
}

export function isPublicJsonPath(pathname: string): boolean {
  return pathname === "/api/v1" || pathname.startsWith("/api/v1/");
}
