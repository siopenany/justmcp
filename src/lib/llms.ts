import { siteCollections } from "../content/collections.ts";
import { GUIDES } from "../content/guides.ts";
import { SKILLS } from "../data/skills.ts";
import { allListings, CATEGORIES, displayName, displaySummary } from "./load.ts";
import { collectionPath, serverPath, submitDirectoriesPath } from "./paths.ts";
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

## Search
Search the HTML directory at ${site.url}/ or ${site.url}/search/. Agents should query ${site.url}/mcp over Streamable HTTP. The endpoint is free and read-only. Call search_mcp_servers, get_mcp_server, or search_skills. Each reply is a short JSON result. search_mcp, get_mcp, compare_mcp, find_alternatives, and get_install_config remain available.
${link("API docs", absolute("/api/"), "JSON endpoints, MCP tools, and client config for Claude Desktop, Cursor, and Codex.")}
${link("Connect your agent", absolute("/connect/"), "Longer setup notes for the same MCP endpoint.")}
${link("JustMCP MCP", `${site.url}/mcp`, "GET explains the endpoint. POST is JSON-RPC 2.0.")}

## JSON API
These files are generated at build time. They contain public listing data only.
${link("Server index", `${site.url}/api/v1/servers.json`, "Compact index: id, name, summary, category, tags, transport, remote or install, repository, page URL.")}
${link("One server", `${site.url}/api/v1/servers/<owner>/<name>.json`, "Full public listing for one server.")}
${link("Skills", `${site.url}/api/v1/skills.json`, "Public skill list.")}
${link("Categories", `${site.url}/api/v1/categories.json`, "Category names, blurbs, and page URLs.")}

## How to use it
${link("Home", `${site.url}/`, "Search by name, task, or author, or filter with the task chips.")}
${link("All MCP", `${site.url}/all/`, "Every listed MCP server, newest first.")}
${link("New listings", `${site.url}/new/`, "Servers and skills added in the latest 7 days, with weekly archive pages.")}
${link("New listings feed", `${site.url}/feed.xml`, "Atom feed of the newest listings.")}
${link("Chinese new listings feed", `${site.url}/zh/feed.xml`, "Atom feed of the newest listings in Chinese where a translation exists.")}
${link("Weekly", `${site.url}/weekly/`, "One page per ISO week from 2026-W50 for listings added or install-checked that week.")}
${link("All MCP in Chinese", `${site.url}/zh/all/`, "The same newest-first list in Chinese where a translation exists.")}
${link("Chinese home", `${site.url}/zh/`, "The same directory in Chinese where a translation exists.")}
${link("By Task", absolute("/collections/"), "MCP servers grouped by task, such as keyword research, Xiaohongshu, email lookup, and token prices.")}
${link("Compare", absolute("/compare/"), "Two listings side by side: auth, transport, and what each listing says it does.")}
${link("Alternatives", absolute("/alternatives/"), "Other listings for the same kind of task.")}
${link("Skills", absolute("/skills/"), "Standalone agent skills: a SKILL.md folder you install into a client. Separate from MCP servers.")}
${link("What is an MCP server?", `${site.url}/what-is-mcp/`, "How a client and a server divide the work, and what a JustMCP listing is.")}
${link("MCP config generator", `${site.url}/tools/mcp-config-generator/`, "Build a client config from a listing's install fields. It does not call the server.")}
${link("Search", `${site.url}/search/`, "Keyword search. This URL is noindex; use it, do not cite it as a listing.")}

## By Task
${collections}

## MCP
${categories}

## Skills
${link("Skills", absolute("/skills/"), "Installable SKILL.md folders from public repositories. Each page names the source file and license.")}

## Setup guides
${GUIDES.map((guide) => link(guide.title_en, absolute(`/use-with/${guide.slug}/`), guide.lede_en)).join("\n")}
${link("Use JustMCP as an MCP registry in VS Code and GitHub Copilot", absolute("/use-with/mcp-registry/"), `Set chat.mcp.gallery.serviceUrl to ${site.url}. VS Code and Copilot append /v0.1/servers.`)}
${link("Where to submit an MCP server", absolute(submitDirectoriesPath()), "Checked 17 December 2026. Which directories still take a server, how each one accepts it, and what you can filter by.")}

## Submit a server
Star and fork siopenany/justmcp, then open a pull request from that fork. A GitHub issue or one sentence to an agent is also accepted. Data files are Apache-2.0. Do not invent star counts, download counts, or ratings.
${link("Submit page", `${site.url}/submit/`)}
${link("Instructions for agents", `${site.url}/submit.md`, "noindex instruction file")}
${link("Listing schema", `${site.url}/schema/server.v1.json`)}
${link("Issues", site.issues)}

## Static fallback
Use these only when ${site.url}/mcp does not answer. Prefer the JSON API above.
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
    link(
      skill.name,
      absolute(`/skills/${skill.slug}/`),
      `${skill.summary_en} Source: ${skill.source_url}. License: ${skill.license}.${skill.indexable === false ? " Not indexed." : ""}`,
    ),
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
