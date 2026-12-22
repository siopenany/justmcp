import { AUTHOR_HUBS, SERVICE_HUBS, type AuthorHubDef, type ServiceHubDef } from "../content/hubs.ts";
import { SKILLS, type Skill } from "../data/skills.ts";
import { authorHubPath, serviceHubPath } from "./paths.ts";
import { allListings, type Listing } from "./load.ts";
import { site, type Locale } from "../site.config.ts";

/** A hub needs at least this many listings before it can be indexed. */
export const HUB_INDEX_MIN_LISTINGS = 3;

/** A written intro shorter than this is treated as a list with no unique copy. */
export const HUB_INDEX_MIN_INTRO = 80;

export function hubEligible(listingCount: number, hasOfficial: boolean): boolean {
  return listingCount >= 2 || hasOfficial;
}

export function hubHasWrittenIntro(lede: string): boolean {
  return lede.replace(/\s+/g, " ").trim().length >= HUB_INDEX_MIN_INTRO;
}

/**
 * Index a hub only when it has substantial unique content:
 * at least three listings and a written intro. Thin hubs stay noindex.
 */
export function hubIndexable(listingCount: number, lede: string): boolean {
  if (site.noindex) return false;
  return listingCount >= HUB_INDEX_MIN_LISTINGS && hubHasWrittenIntro(lede);
}

export interface ResolvedServiceHub {
  slug: string;
  enPath: string;
  def: ServiceHubDef;
  official: Listing[];
  vendor: Listing[];
  community: Listing[];
  skills: Skill[];
  listingCount: number;
  hasOfficial: boolean;
  eligible: boolean;
  indexable: boolean;
  days: string[];
}

export interface ResolvedAuthorHub {
  slug: string;
  enPath: string;
  def: AuthorHubDef;
  servers: Listing[];
  skills: Skill[];
  listingCount: number;
  hasOfficial: boolean;
  eligible: boolean;
  indexable: boolean;
  days: string[];
}

export function githubOrg(repo: string | undefined): string {
  const match = String(repo || "").match(/github\.com\/([^/]+)/i);
  return (match?.[1] || "").toLowerCase();
}

export function listingId(server: Pick<Listing, "owner" | "slug">): string {
  return `${server.owner}/${server.slug}`;
}

function serverDays(server: Listing): string[] {
  return [server.added, server.last_updated, server.registry_updated].filter((value): value is string => Boolean(value));
}

function skillDays(skill: Skill): string[] {
  return [skill.added, skill.updated].filter((value): value is string => Boolean(value));
}

interface HubIndex {
  services: ResolvedServiceHub[];
  authors: ResolvedAuthorHub[];
  serviceBySlug: Map<string, ResolvedServiceHub>;
  authorBySlug: Map<string, ResolvedAuthorHub>;
  servicesByServer: Map<string, ResolvedServiceHub[]>;
  servicesBySkill: Map<string, ResolvedServiceHub[]>;
  authorByServer: Map<string, ResolvedAuthorHub>;
  authorBySkill: Map<string, ResolvedAuthorHub>;
}

let cache: HubIndex | null = null;

function liveListings(): Listing[] {
  return allListings().filter((server) => server.status !== "deprecated");
}

function build(): HubIndex {
  const listings = liveListings();
  const byId = new Map(listings.map((server) => [listingId(server), server]));
  const skillsBySlug = new Map(SKILLS.map((skill) => [skill.slug, skill]));
  const skillsByOrg = new Map<string, Skill[]>();
  for (const skill of SKILLS) {
    const org = githubOrg(skill.repo);
    if (!org) continue;
    const group = skillsByOrg.get(org) ?? [];
    group.push(skill);
    skillsByOrg.set(org, group);
  }
  for (const group of skillsByOrg.values()) group.sort((a, b) => a.slug.localeCompare(b.slug));

  const serviceSlugs = new Set<string>();
  const services: ResolvedServiceHub[] = SERVICE_HUBS.map((def) => {
    if (!/^[a-z0-9-]+$/.test(def.slug)) throw new Error(`Bad service hub slug ${def.slug}`);
    if (serviceSlugs.has(def.slug)) throw new Error(`Duplicate service hub ${def.slug}`);
    serviceSlugs.add(def.slug);
    const official: Listing[] = [];
    const vendor: Listing[] = [];
    const community: Listing[] = [];
    for (const ref of def.servers) {
      const server = byId.get(ref.id);
      if (!server) throw new Error(`Service hub ${def.slug} is missing listing ${ref.id}`);
      if (ref.role === "official") official.push(server);
      else if (ref.role === "vendor") vendor.push(server);
      else community.push(server);
    }
    const skills: Skill[] = [];
    const seenSkills = new Set<string>();
    for (const slug of def.skillSlugs ?? []) {
      const skill = skillsBySlug.get(slug);
      if (!skill) throw new Error(`Service hub ${def.slug} is missing skill ${slug}`);
      if (seenSkills.has(slug)) continue;
      seenSkills.add(slug);
      skills.push(skill);
    }
    for (const org of def.skillOrgs ?? []) {
      const group = skillsByOrg.get(org) ?? [];
      if (group.length === 0) throw new Error(`Service hub ${def.slug} matched no skills for ${org}`);
      for (const skill of group) {
        if (seenSkills.has(skill.slug)) continue;
        seenSkills.add(skill.slug);
        skills.push(skill);
      }
    }
    const listingCount = official.length + vendor.length + community.length + skills.length;
    if (listingCount < 1) throw new Error(`Service hub ${def.slug} has no listings`);
    const hasOfficial = official.length > 0;
    return {
      slug: def.slug,
      enPath: serviceHubPath("en", def.slug),
      def,
      official,
      vendor,
      community,
      skills,
      listingCount,
      hasOfficial,
      eligible: hubEligible(listingCount, hasOfficial),
      indexable: hubIndexable(listingCount, def.lede_en),
      days: [...official, ...vendor, ...community].flatMap(serverDays).concat(skills.flatMap(skillDays)),
    };
  });

  const authorSlugs = new Set<string>();
  const authors: ResolvedAuthorHub[] = AUTHOR_HUBS.map((def) => {
    if (!/^[a-z0-9-]+$/.test(def.slug)) throw new Error(`Bad author hub slug ${def.slug}`);
    if (authorSlugs.has(def.slug)) throw new Error(`Duplicate author hub ${def.slug}`);
    authorSlugs.add(def.slug);
    const orgs = new Set(def.orgs.map((org) => org.toLowerCase()));
    const servers = listings
      .filter((server) => orgs.has(githubOrg(server.repo)))
      .sort((a, b) => a.name.localeCompare(b.name) || listingId(a).localeCompare(listingId(b)));
    const skills = SKILLS.filter((skill) => orgs.has(githubOrg(skill.repo))).sort((a, b) => a.slug.localeCompare(b.slug));
    const listingCount = servers.length + skills.length;
    if (listingCount < 1) throw new Error(`Author hub ${def.slug} has no listings`);
    const hasOfficial = false;
    return {
      slug: def.slug,
      enPath: authorHubPath("en", def.slug),
      def,
      servers,
      skills,
      listingCount,
      hasOfficial,
      eligible: hubEligible(listingCount, hasOfficial),
      indexable: hubIndexable(listingCount, def.lede_en),
      days: servers.flatMap(serverDays).concat(skills.flatMap(skillDays)),
    };
  });

  for (const hub of services) {
    if (hub.def.authorSlug && !authorSlugs.has(hub.def.authorSlug)) {
      throw new Error(`Service hub ${hub.slug} points at missing author ${hub.def.authorSlug}`);
    }
  }
  for (const hub of authors) {
    if (hub.def.serviceSlug && !serviceSlugs.has(hub.def.serviceSlug)) {
      throw new Error(`Author hub ${hub.slug} points at missing service ${hub.def.serviceSlug}`);
    }
  }

  const serviceBySlug = new Map(services.map((hub) => [hub.slug, hub]));
  const authorBySlug = new Map(authors.map((hub) => [hub.slug, hub]));
  const servicesByServer = new Map<string, ResolvedServiceHub[]>();
  const servicesBySkill = new Map<string, ResolvedServiceHub[]>();
  for (const hub of services) {
    for (const server of [...hub.official, ...hub.vendor, ...hub.community]) {
      const id = listingId(server);
      const list = servicesByServer.get(id) ?? [];
      list.push(hub);
      servicesByServer.set(id, list);
    }
    for (const skill of hub.skills) {
      const list = servicesBySkill.get(skill.slug) ?? [];
      list.push(hub);
      servicesBySkill.set(skill.slug, list);
    }
  }
  const authorByServer = new Map<string, ResolvedAuthorHub>();
  const authorBySkill = new Map<string, ResolvedAuthorHub>();
  for (const hub of authors) {
    for (const server of hub.servers) {
      const id = listingId(server);
      if (authorByServer.has(id)) throw new Error(`${id} is on two author hubs`);
      authorByServer.set(id, hub);
    }
    for (const skill of hub.skills) {
      if (authorBySkill.has(skill.slug)) throw new Error(`${skill.slug} is on two author hubs`);
      authorBySkill.set(skill.slug, hub);
    }
  }

  return {
    services,
    authors,
    serviceBySlug,
    authorBySlug,
    servicesByServer,
    servicesBySkill,
    authorByServer,
    authorBySkill,
  };
}

function index(): HubIndex {
  if (!cache) cache = build();
  return cache;
}

export function serviceHubPages(): ResolvedServiceHub[] {
  return index().services;
}

export function authorHubPages(): ResolvedAuthorHub[] {
  return index().authors;
}

export function serviceHubBySlug(slug: string): ResolvedServiceHub {
  const hub = index().serviceBySlug.get(slug);
  if (!hub) throw new Error(`Unknown service hub ${slug}`);
  return hub;
}

export function authorHubBySlug(slug: string): ResolvedAuthorHub {
  const hub = index().authorBySlug.get(slug);
  if (!hub) throw new Error(`Unknown author hub ${slug}`);
  return hub;
}

export function hubsForServer(server: Pick<Listing, "owner" | "slug">): {
  services: ResolvedServiceHub[];
  author?: ResolvedAuthorHub;
} {
  const id = listingId(server);
  const data = index();
  return {
    services: data.servicesByServer.get(id) ?? [],
    author: data.authorByServer.get(id),
  };
}

export function hubsForSkill(skill: Pick<Skill, "slug">): {
  services: ResolvedServiceHub[];
  author?: ResolvedAuthorHub;
} {
  const data = index();
  return {
    services: data.servicesBySkill.get(skill.slug) ?? [],
    author: data.authorBySkill.get(skill.slug),
  };
}

export function serviceHeading(hub: ResolvedServiceHub, locale: Locale): string {
  const name = locale === "zh" ? hub.def.name_zh : hub.def.name;
  return locale === "zh" ? `${name} MCP 服务器和 Skills` : `${name} MCP servers and skills`;
}

export function authorHeading(hub: ResolvedAuthorHub, locale: Locale): string {
  const name = locale === "zh" ? hub.def.name_zh : hub.def.name;
  return locale === "zh" ? `${name} 发布的 MCP 服务器和 Skills` : `MCP servers and skills by ${name}`;
}

export function serviceLede(hub: ResolvedServiceHub, locale: Locale): string {
  return locale === "zh" ? hub.def.lede_zh : hub.def.lede_en;
}

export function authorLede(hub: ResolvedAuthorHub, locale: Locale): string {
  return locale === "zh" ? hub.def.lede_zh : hub.def.lede_en;
}
