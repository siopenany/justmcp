# JustMCP

[![CI](https://github.com/siopenany/justmcp/workflows/CI/badge.svg)](https://github.com/siopenany/justmcp/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

JustMCP (also written Just MCP) is a neutral, open directory of [MCP](https://modelcontextprotocol.io/) servers and Agent Skills. The site is [https://justmcp.openany.si](https://justmcp.openany.si). English pages are at the root. Chinese pages are under `/zh/` and exist only when a listing has Chinese copy.

The directory lists servers and skills by the task they do. It does not proxy MCP servers and it does not call them. Install and tool calls happen in the visitor's client.

Code and data in this repository are [Apache-2.0](LICENSE). Submitting a listing means that data file is Apache-2.0 as well.

Maintained by [OpenAny](https://openany.si).

## 中文简介

JustMCP（也写作 Just MCP）是一个中立、公开的 MCP 服务器与 Agent Skill 目录。站点是 [https://justmcp.openany.si](https://justmcp.openany.si)。英文页在根路径；只有条目写了中文摘要时，才有 `/zh/` 下的中文页。

站点按任务整理服务器和技能，不代理这些服务器，也不代你调用它们。代码和数据使用 Apache-2.0。提交方式见下文，或打开 [提交页](https://justmcp.openany.si/zh/submit/)。

## Contents

- [What visitors can do](#what-visitors-can-do)
- [Listing data](#listing-data)
- [Submit a server or a skill](#submit-a-server-or-a-skill)
- [Local development](#local-development)
- [Project structure](#project-structure)
- [API and registry endpoints](#api-and-registry-endpoints)
- [Deploy](#deploy)
- [License](#license)

## What visitors can do

The header has **Discover**, **Servers**, **Categories**, **By Task**, **Skills**, **New**, and **About**. It also has **Connect your agent**, a language switch (**EN** / **中文**), and **Submit**.

### Browse and search

The home page (`/`) is titled “Find an MCP by the task”. A search box matches a name or a task. Task chips filter the directory. Category tiles open `/category/<slug>/`. The directory cards show the server name, owner, summary, view count, **Details**, **Install**, and how long ago the listing was added.

`/all/` lists every server, newest first, with pagination. `/search/?q=` searches name, task, author, and summary. That search page is `noindex`.

![All MCP directory with a newly merged server card at the top](docs/images/all-listings.webp)

After a listing is merged, it appears in the directory, including `/all/`.

`/new/` lists servers and skills added in the latest 7 days. `/new/YYYY-wNN/` is the archive for that ISO week. `/feed.xml` and `/zh/feed.xml` are the Atom feeds for new listings. `/weekly/` still groups additions and install checks by week.

### Server pages

A server page is `/servers/<owner>/<slug>/`. It shows:

- Name, owner, and summary
- Decision facts: authentication (secret names, or “No secret listed”), transport, license, category, owner, and last update
- Client setup links for Claude Desktop, Claude Code, Cursor, Codex, VS Code, Windsurf, Cline, Kiro, and TRAE
- A verification table (install, connection, tools, function tested, last verified) when a check record exists
- Install command or remote URL, copy button, and client config tabs
- Environment variable names and descriptions
- Overview, tasks, example prompts, tools, limits, and FAQ when the listing has them
- Related servers, task pages, compare and alternatives links, and related skills
- A sidebar with repository, license, package, transport, owner, view count, and same-category servers

A Chinese server page exists only when the listing has `summary_zh`. Otherwise the language switch stays on the English page.

![MartLLM server page with summary, install config, tools, and limits](docs/images/server-martllm.webp)

After your PR is merged, your server gets a page like this.

![Chinese server page for a listing that has a Chinese summary](docs/images/zh-xiaohongshu-mcp.webp)

When a listing has Chinese copy, visitors can open the `/zh/` page.

Thin registry imports (`"thin": true`) and deprecated listings stay `noindex` and out of the sitemap.

### Skills

`/skills/` lists Agent Skills: standalone `SKILL.md` folders for Claude Code, Codex, Cursor, or another client that reads that file. They are not MCP servers. The page can search by name or repository and filter by group (Documents, Design, Development, Data, Working with the agent).

A skill page is `/skills/<slug>/`. It shows purpose, clients, license, install command, author, an outline of the skill, related MCP servers, the copied `SKILL.md` text, and a sidebar with repository, license, and files. A Chinese skill page exists only when the skill has `summary_zh`. On a Chinese page, the English `SKILL.md` body is not repeated; the page links to the English skill page and the source file.

![Poster Generator skill page with purpose, license, and install command](docs/images/skill-poster-generator.webp)

After a skill is merged, it gets a page like this.

### Categories, task hubs, and other pages

| Path | What it is |
| --- | --- |
| `/category/<slug>/` | Servers in one category from [`data/categories.json`](data/categories.json) |
| `/collections/` | Task groups such as keyword research, email lookup, or token prices |
| `/best/<slug>/` | One task group |
| `/mcp/<service>/` | A service hub: servers and skills for one named service |
| `/authors/<author>/` | An author hub |
| `/compare/` and `/compare/<pair>/` | Side-by-side listing pages |
| `/alternatives/` and `/alternatives/<slug>/` | Other listed servers for the same job |
| `/for/` and `/for/<client>/<task>/` | Client and task pages |
| `/use-with/<client>/` | Client setup guides |
| `/tools/mcp-config-generator/` | Builds a client config snippet for a listed server |
| `/what-is-mcp/` | Short explanation of MCP servers |
| `/connect/` | How to query this directory from an agent |
| `/api/` | JSON API docs, MCP tools, and client config |
| `/submit/` | How to submit a server or a skill |
| `/about/` | What the directory is and how listings are reviewed |

View counts on cards and server pages come from `/api/views`. The site does not invent star counts, user counts, or ratings.

## Listing data

### Servers

One JSON file per server: `servers/<owner>/<slug>.json`. `<owner>` is the GitHub owner of the source repository, in lowercase. The schema is [`schema/server.v1.json`](schema/server.v1.json), also served at `/schema/server.v1.json`.

Required fields: `name`, `repo`, `summary_en`, `categories`, `tasks`, `transport`, `install`.

| Field | Notes |
| --- | --- |
| `name` / `name_zh` | Display name, at most 60 characters |
| `repo` | `https://github.com/<owner>/<name>` |
| `subfolder` | Path inside a monorepo |
| `summary_en` | 20 to 160 characters. First words name what the server returns or does |
| `summary_zh` | Optional. A Chinese page is built only when this is set |
| `description_en` / `description_zh` | Longer overview |
| `categories` | One or two slugs from the schema enum |
| `tasks` | One to five short phrases |
| `transport` | `stdio`, `streamable-http`, or `sse` |
| `install` | At least one of `npm`, `pypi`, `docker`, `url`, or both `command` and `args`. Optional `env` names and descriptions |
| `tools` | Tool name and description |
| `example_prompts` / `example_prompts_zh` | At most five prompts |
| `limits_en` / `limits_zh` | Known limits |
| `faq` | Question and answer pairs |
| `license`, `registry_name`, `docs_url` | Optional source facts |
| `publisher` | `official` or `unofficial` |
| `status` | `active` or `deprecated` |
| `added` | `YYYY-MM-DD` |

Do not put star counts, user counts, or ratings in the file. Do not set `first_party` or `thin` on a community submission.

Example (shortened from a real listing):

```json
{
  "name": "GitHub MCP Server",
  "repo": "https://github.com/github/github-mcp-server",
  "summary_en": "Connect an MCP client to GitHub's hosted MCP server.",
  "categories": ["developer-tools"],
  "tasks": ["github repositories", "github issues"],
  "transport": "streamable-http",
  "install": {
    "url": "https://api.githubcopilot.com/mcp/"
  },
  "license": "MIT",
  "status": "active",
  "added": "2026-12-12"
}
```

### Skills

Skill records live in [`src/data/skills.json`](src/data/skills.json). Each record names `slug`, `name`, `group`, `summary_en`, optional `summary_zh`, `author`, `repo`, `path` to `SKILL.md`, `source_url`, `license`, `license_url`, `install`, `install_command`, `files`, and `added`. The copied `SKILL.md` is `src/data/skill-docs/<slug>.md`.

Catalog tests require a confirmed `SKILL.md`, a license of Apache-2.0, MIT, MPL-2.0, or ISC, and an `install_command` that starts with `npx skills add https://github.com/`.

Example (shortened):

```json
{
  "slug": "agent-email-inbox",
  "name": "Email inbox agent",
  "group": "development",
  "summary_en": "Build an inbox where an incoming email can start an agent task.",
  "author": "Resend",
  "repo": "https://github.com/resend/resend-skills",
  "path": "skills/agent-email-inbox/SKILL.md",
  "license": "MIT",
  "install_command": "npx skills add https://github.com/resend/resend-skills/tree/main/skills/agent-email-inbox",
  "files": ["SKILL.md", "references/"],
  "added": "2026-12-13"
}
```

## Submit a server or a skill

Three ways, same review. Nothing merges automatically. Merges usually happen within 2 days. That is a target, not a guarantee.

![Merged community server page showing summary, install config, tools, and limits](docs/images/server-martllm.webp)

After your PR is merged, your server gets a page like this. The same review path applies to a skill. The listing page includes a README badge that links back to that page, and a claim / update link if you maintain the source repository.

Before review, star [siopenany/justmcp](https://github.com/siopenany/justmcp) and open the pull request from your [fork](https://github.com/siopenany/justmcp/fork). A public star is required before merge. The star list must be public. A contact email is required when you submit or apply for a listing. Put it in the pull request description, or in the Contact email field on the issue form. X / Twitter and Telegram are optional. The email is used only by the JustMCP team to contact you about the listing and is not displayed on JustMCP listing pages. GitHub issues and pull request descriptions are public, so use an address you're comfortable sharing. The email does not belong in the listing JSON. The same steps apply to an MCP server and to a skill. See [CONTRIBUTING.md](CONTRIBUTING.md).

A pull request from a maintainer on this repository, and a pull request from a bot, does not have to come from a fork. Pull requests opened before `2026-12-21T00:40:00Z` are exempt from the star check. Outside pull requests opened before `2026-12-23T08:30:00Z` are exempt from the contact-email check.

**Pull request.** Star the repository, fork it, add the listing, and open the pull request from that fork. For a server, add `servers/<owner>/<slug>.json`. For a skill, the catalog record is an entry in `src/data/skills.json` and the copied `SKILL.md` is `src/data/skill-docs/<slug>.md`. The source repository must already publish a licensed `SKILL.md`. Use the [pull request template](.github/PULL_REQUEST_TEMPLATE.md) checklist:

- The pull request comes from a fork of `siopenany/justmcp`
- The author has starred `siopenany/justmcp`
- The pull request description includes a contact email (required). X and Telegram are optional
- The author is the repository owner or maintainer, or the body says otherwise
- The summary's first sentence names the deliverable and has no marketing words
- The install config was started once on a local machine
- No field writes stars, user counts, or outcome claims
- The pull request contains one MCP
- The data file is licensed Apache-2.0

One pull request from a non-maintainer may contain one server listing. The same author keeps at most 3 open pull requests.

The pull request author must be the GitHub owner of the source repository. If you are submitting for someone else, say so in the pull request body. A maintainer has to add the `on-behalf` label, or CI rejects the pull request.

**Issue.** If you cannot open a pull request, use the [Submit an MCP server](https://github.com/siopenany/justmcp/issues/new?choose) form. The form requires a contact email. X / Twitter and Telegram are optional. A workflow opens a pull request labeled `from-issue` and does not merge it. That form writes a server listing. A skill still uses the same star and fork rule; the Skills page points submitters to `/submit/`. To claim or update a listing, the claim form also requires a contact email.

**Agent.** Give your agent this sentence:

```
Submit the MCP in this repo to JustMCP, following the instructions at https://justmcp.openany.si/submit.md.
```

[`submit.md`](submit.md) is also published at `/submit.md`. It tells the agent how to read the repo, write the JSON, and open the pull request with your `gh` login.

### Validation

From a clone:

```sh
node scripts/validate.mjs
node scripts/validate.mjs --online
```

`scripts/validate.mjs` checks the schema, path names, summary copy rules, links, and duplicates. `--online` also checks that each GitHub repository is public, not archived, and has a README; that an npm or PyPI package exists; that a `registry_name` is in the official MCP Registry; and that a remote `install.url` answers over HTTPS.

If the source repository was created less than 7 days ago, the online check records a warning and asks for manual review. That warning is not by itself a schema failure.

CI runs `node scripts/validate.mjs --online --pr` on pull requests. It does not execute code from a pull request. A comment on the pull request uses the base branch's checker.

Questions: [team@openany.si](mailto:team@openany.si) or [GitHub Issues](https://github.com/siopenany/justmcp/issues).

## Local development

Node.js 22 or newer.

```sh
npm install
npm test
npm run validate
npm run build
npm run preview
```

The dev server is `npm run dev` (Astro). Search on the home page and `/search/` uses the directory data on the page. The Pagefind index is built by `npm run build`.

`npm run validate:online` is the online listing check. `npm run check` runs validate and test.

### Data scripts

```sh
# Import thin listings from the official MCP Registry.
node scripts/import-registry.mjs --limit 40 --max-pages 20

# Refresh skill records from the configured public skill repositories.
npm run import:skills
```

Imported server listings set `"thin": true`. Those pages are `noindex` and stay out of the sitemap until someone completes the summary, tools, and prompts and removes `thin`. The site build also refuses to emit more than 3,000 detail pages.

## Project structure

| Path | Role |
| --- | --- |
| `servers/` | One JSON listing per server |
| `schema/server.v1.json` | Server listing schema |
| `data/categories.json` | Category names and blurbs |
| `src/data/skills.json` | Skill catalog |
| `src/data/skill-docs/` | Copied `SKILL.md` files |
| `src/pages/` | Astro routes, English at `/`, Chinese under `/zh/` |
| `src/views/` | Page views used by those routes |
| `src/layouts/Base.astro` | Header, language switch, footer |
| `scripts/validate.mjs` | Schema, duplicates, copy rules, link rules; online checks with `--online` |
| `worker/` | Cloudflare Worker for `/api/*`, `/mcp`, and `/v0.1/` |
| `.github/workflows/ci.yml` | Validate, test, and build. Fork pull requests must show a public star. |
| `.github/workflows/check-star.yml` | Require a public star from fork pull requests |
| `.github/workflows/pr-comment.yml` | Comment using the base branch's checker |
| `.github/workflows/deploy.yml` | Build and `wrangler deploy` when the secrets exist |
| `.github/workflows/issue-to-pr.yml` | Open a pull request from the submission form |
| `.github/workflows/import-registry.yml` | Daily batch of thin registry imports, opened as a pull request |

## API and registry endpoints

The static site is served from `dist/`. `worker/index.ts` handles these paths:

| Path | Role |
| --- | --- |
| `/mcp` | Read-only Streamable HTTP MCP endpoint for directory lookup. No key. Tools: `search_mcp_servers`, `get_mcp_server`, `search_skills`, plus `search_mcp`, `get_mcp`, `compare_mcp`, `find_alternatives`, `get_install_config`. Setup is on [`/api/`](https://justmcp.openany.si/api/). |
| `/api/` | Docs for the JSON API and the MCP endpoint |
| `/api/v1/servers.json` | Compact public server index |
| `/api/v1/servers/<owner>/<name>.json` | One full public listing |
| `/api/v1/skills.json` | Public skill list |
| `/api/v1/categories.json` | Category list |
| `/v0.1/servers` | Read-only MCP Registry list. Query: `limit` (1–100, default 30), `cursor`, `search`, `version`, `updated_since`. |
| `/v0.1/servers/<name>/versions` | Versions of one registry name |
| `/v0.1/servers/<name>/versions/<version>` | One version |
| `/api/views` | View counts for listing ids |
| `/api/views/<owner>/<slug>` | Record one view |
| `/listings.json` | One structured record per server |
| `/llms.txt` and `/llms-full.txt` | Text indexes for clients that cannot open the MCP endpoint |
| `/schema/server.v1.json` | Server listing schema |

VS Code and GitHub Copilot can use this site as a registry gallery. The setting is the site origin; the client appends `/v0.1/servers`. See [`/use-with/mcp-registry/`](https://justmcp.openany.si/use-with/mcp-registry/).

`/mcp/<service>/` is a static hub page, not the directory MCP endpoint.

## Deploy

The site is a static build in `dist/`, deployed to the existing Cloudflare Worker named `justmcp`. Static files are [Workers static assets](https://developers.cloudflare.com/workers/static-assets/). `wrangler.jsonc` does not declare routes or a custom domain. `workers_dev` and `preview_urls` stay false. The custom domain `justmcp.openany.si` stays attached to that Worker in the dashboard.

View counts use the D1 binding `VIEWS_DB` (`justmcp-views`). The `listing_views` table is already created.

Push to `main`, or run the Deploy workflow. If `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` is missing, the workflow builds and then skips deploy. The workflow never merges pull requests.

Real pages are indexable. `robots.txt` allows crawlers and points at `/sitemap.xml`. Thin registry imports stay `noindex` and out of the sitemap. `/search/` and `/submit.md` stay `noindex`. Set the Actions variable `SITE_NOINDEX` to `true` only to put the whole site back behind `noindex`.

## License

[Apache-2.0](LICENSE)
