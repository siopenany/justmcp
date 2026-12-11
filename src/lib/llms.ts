import { siteCollections } from "../content/collections.ts";
import { SKILLS } from "../data/skills.ts";
import { allListings, CATEGORIES, displayName, displaySummary } from "./load.ts";
import { collectionPath, serverPath } from "./paths.ts";
import { absolute } from "./seo.ts";
import { site } from "../site.config.ts";

function link(title: string, url: string, note?: string): string {
  return note ? `- [${title}](${url}): ${note}` : `- [${title}](${url})`;
}

export function llmsTxt(): string {
  const collections = siteCollections().map((item) =>
    link(item.title_en, absolute(collectionPath("en", item.slug)), item.card_en),
  ).join("\n");
  const categories = CATEGORIES.map((item) =>
    link(item.name_en, absolute(`/category/${item.slug}/`), item.blurb_en),
  ).join("\n");
  return `# JustMCP

> JustMCP is a neutral directory of MCP servers. Find a server by the task, then open its page for what it does and how to install it.

JustMCP lists MCP servers as one JSON file each. English pages are canonical. A Chinese page exists only when the listing has a Chinese summary. The site does not call the servers and does not proxy them. Thin registry imports are noindex and stay out of the sitemap.

## How to use it
${link("Home", `${site.url}/`, "Search by name, task, or author, or filter with the task chips.")}
${link("All MCP", `${site.url}/all/`, "Every listed MCP server, newest first.")}
${link("All MCP in Chinese", `${site.url}/zh/all/`, "The same newest-first list in Chinese where a translation exists.")}
${link("Chinese home", `${site.url}/zh/`, "The same directory in Chinese where a translation exists.")}
${link("By Task", absolute("/collections/"), "MCP servers grouped by task, such as keyword research, Xiaohongshu, email lookup, and token prices.")}
${link("Skills", absolute("/skills/"), "Standalone agent skills: a SKILL.md folder you install into a client. Separate from MCP servers.")}
${link("Connect your agent", absolute("/connect/"), "How an agent reads this directory and adds the OpenAny MCP server.")}
${link("What is an MCP server?", `${site.url}/what-is-mcp/`, "How a client and a server divide the work, and what a JustMCP listing is.")}
${link("Search", `${site.url}/search/`, "Keyword search. This URL is noindex; use it, do not cite it as a listing.")}

## By Task
${collections}

## MCP
${categories}

## Skills
${link("Skills", absolute("/skills/"), "Installable SKILL.md folders from public repositories. Each page names the source file and license.")}

## Setup guides
${link("Claude Desktop", `${site.url}/use-with/claude/`)}
${link("Cursor", `${site.url}/use-with/cursor/`)}
${link("Codex", `${site.url}/use-with/codex/`)}

## Submit a server
Star and fork siopenany/justmcp, then open a pull request from that fork. A GitHub issue or one sentence to an agent is also accepted. Data files are Apache-2.0. Do not invent star counts, download counts, or ratings.
${link("Submit page", `${site.url}/submit/`)}
${link("Instructions for agents", `${site.url}/submit.md`, "noindex instruction file")}
${link("Listing schema", `${site.url}/schema/server.v1.json`)}
${link("Issues", site.issues)}

## Machine-readable data
${link("Listing index", `${site.url}/listings.json`, "One object per server: name, summaries, tasks, categories, page URL, repository.")}
${link("llms.txt", `${site.url}/llms.txt`)}
${link("llms-full.txt", `${site.url}/llms-full.txt`, "This file plus each collection lede and each listing summary.")}
${link("Sitemap", `${site.url}/sitemap.xml`)}
${link("Source repository", site.repo, "servers/<owner>/<slug>.json is the listing file.")}

## About
${link("About JustMCP", `${site.url}/about/`)}
- Contact: ${site.contact}
`;
}

export function llmsFullTxt(): string {
  const head = llmsTxt();
  const collectionDetail = siteCollections().map((item) => {
    const members = item.members
      .map((member) => {
        const [owner, slug] = member.id.split("/");
        const server = allListings().find((entry) => entry.owner === owner && entry.slug === slug);
        const name = server ? displayName(server, "en") : member.id;
        const href = server ? absolute(serverPath("en", server)) : absolute(collectionPath("en", item.slug));
        return link(name, href, member.fit_en);
      })
      .join("\n");
    return `## ${item.title_en}

${item.lede_en}

${members}
`;
  }).join("\n");
  const listings = allListings()
    .map((server) => {
      const href = absolute(serverPath("en", server));
      const zh = server.hasZh ? ` Chinese: ${absolute(serverPath("zh", server))}.` : "";
      const flag = server.indexable ? "" : " Not indexed.";
      const origin = server.source === "community" ? " Community listing." : "";
      return link(displayName(server, "en"), href, `${displaySummary(server, "en")}${zh}${flag}${origin}`);
    })
    .join("\n");
  const skills = SKILLS.map((skill) =>
    link(skill.name, absolute(`/skills/${skill.slug}/`), `${skill.summary_en} Source: ${skill.source_url}. License: ${skill.license}.`),
  ).join("\n");
  return `${head}
## Collection detail
${collectionDetail}
## Skills
${skills}
## Listings
${listings}
`;
}

export function listingsJson(): unknown[] {
  return allListings().map((server) => ({
    id: `${server.owner}/${server.slug}`,
    name: server.name,
    name_zh: server.name_zh ?? null,
    summary_en: server.summary_en,
    summary_zh: server.summary_zh ?? null,
    categories: server.categories,
    tasks: server.tasks,
    transport: server.transport,
    url: absolute(serverPath("en", server)),
    url_zh: server.hasZh ? absolute(serverPath("zh", server)) : null,
    repo: server.repo,
    added: server.added ?? null,
    indexable: server.indexable,
    source: server.source ?? (server.first_party ? "openany" : "verified"),
  }));
}
