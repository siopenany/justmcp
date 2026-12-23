import { siteCollections } from "../../content/collections.ts";
import { ALTERNATIVE_PAGES, MATCH_PAIRS } from "../../content/matchups.ts";
import { GUIDES } from "../../content/guides.ts";
import { forPages } from "../../content/for-pages.ts";
import { SKILLS, SKILL_GROUPS } from "../../data/skills.ts";
import { allListings, CATEGORIES, categoryBySlug, displayName, displaySummary } from "../load.ts";
import { authorHeading, authorHubPages, authorLede, serviceHeading, serviceHubPages, serviceLede } from "../hubs.ts";
import { primaryInstallCommand } from "../install.ts";
import {
  allMcpPath,
  authorHubPath,
  categoryPath,
  alternativePath,
  collectionPath,
  comparePath,
  guidePath,
  registryGuidePath,
  serverPath,
  submitDirectoriesPath,
  serviceHubPath,
  skillDetailPath,
  skillPath,
  withLocale,
} from "../paths.ts";
import { directoryPageCount } from "../directory-data.ts";
import { weeklyIndexPath, weeklyIssuePath, weeklyIssues } from "../digest.ts";
import { newListingsPath, weekArchivePath, weekArchives } from "../new-archive.ts";
import { OG_FOOTER, sanitizeCardText } from "./text.ts";
import type { Locale } from "../../site.config.ts";

export interface OgCard {
  page: string;
  asset: string;
  locale: Locale;
  kind: "index" | "server" | "skill" | "page";
  title: string;
  description: string;
  pills: string[];
  chip?: string;
  alt: string;
}

export function ogFooter(): string {
  return OG_FOOTER;
}

export function ogAssetForPage(page: string): string {
  if (page === "/") return "/og/home.png";
  if (page === "/zh/") return "/og/zh/home.png";
  const bare = page.endsWith("/") ? page.slice(0, -1) : page;
  return `/og${bare}.png`;
}

function card(input: Omit<OgCard, "asset" | "title" | "description" | "alt" | "pills"> & {
  title: string;
  description: string;
  pills?: string[];
  alt: string;
}): OgCard {
  return {
    ...input,
    asset: ogAssetForPage(input.page),
    title: sanitizeCardText(input.title),
    description: sanitizeCardText(input.description),
    pills: (input.pills ?? []).map((pill) => sanitizeCardText(pill)).filter(Boolean),
    chip: input.chip ? sanitizeCardText(input.chip) : undefined,
    alt: sanitizeCardText(input.alt),
  };
}

function locales(hasZh: boolean): Locale[] {
  return hasZh ? ["en", "zh"] : ["en"];
}

function skillGroupLabel(group: string, locale: Locale): string {
  const found = SKILL_GROUPS.find((item) => item.id === group);
  if (!found) return group;
  return locale === "zh" ? found.zh : found.en;
}

let cached: OgCard[] | null = null;

export function ogCards(): OgCard[] {
  if (cached) return cached;
  const cards: OgCard[] = [];

  for (const locale of locales(true)) {
    const zh = locale === "zh";
    cards.push(
      card({
        page: withLocale(locale, "/"),
        locale,
        kind: "index",
        title: "JustMCP",
        description: zh
          ? "按任务找 MCP：关键词研究、小红书、找邮箱、代币价格。"
          : "Find an MCP by the task: keyword research, Xiaohongshu, email lookup, token prices.",
        alt: zh ? "JustMCP，按任务查找 MCP 服务器" : "JustMCP, find an MCP server by the task",
      }),
      card({
        page: allMcpPath(locale),
        locale,
        kind: "index",
        title: zh ? "全部 MCP" : "All MCP",
        description: zh ? "目录里的全部 MCP 服务器，新收录的排在前面。" : "Every MCP server in the directory, newest first.",
        pills: [zh ? "MCP 服务" : "MCP Server"],
        alt: zh ? "全部 MCP — JustMCP" : "All MCP on JustMCP",
      }),
      ...Array.from({ length: Math.max(0, directoryPageCount(locale) - 1) }, (_, index) => {
        const pageNumber = index + 2;
        return card({
          page: withLocale(locale, `/all/page/${pageNumber}/`),
          locale,
          kind: "index",
          title: zh ? "全部 MCP" : "All MCP",
          description: zh ? "目录里的全部 MCP 服务器，新收录的排在前面。" : "Every MCP server in the directory, newest first.",
          pills: [zh ? "MCP 服务" : "MCP Server"],
          alt: zh ? "全部 MCP — JustMCP" : "All MCP on JustMCP",
        });
      }),
      card({
        page: skillPath(locale),
        locale,
        kind: "index",
        title: "Skills",
        description: zh
          ? "可以装进 Claude Code、Codex 或其他读取 SKILL.md 的客户端的 Agent Skill。它们是独立的技能文件夹，不是 MCP 服务器。"
          : "Agent skills you can install into Claude Code, Codex, or another client that reads a SKILL.md folder. These are standalone skills, not MCP servers.",
        pills: [zh ? "Skill" : "Agent Skill"],
        alt: zh ? "JustMCP 上的 Agent Skill" : "Agent skills on JustMCP",
      }),
      card({
        page: withLocale(locale, "/about/"),
        locale,
        kind: "page",
        title: zh ? "关于 JustMCP" : "About JustMCP",
        description: zh ? "JustMCP 是一个中立、公开的 MCP 服务器目录。" : "JustMCP is a neutral, open directory of MCP servers.",
        pills: ["JustMCP"],
        alt: zh ? "关于 JustMCP" : "About JustMCP",
      }),
      card({
        page: newListingsPath(locale),
        locale,
        kind: "index",
        title: zh ? "本周新收录" : "New this week",
        description: zh
          ? "最近 7 天新收录的 MCP 服务器和技能。"
          : "MCP servers and skills added in the latest 7 days.",
        pills: [zh ? "目录" : "Directory"],
        alt: zh ? "JustMCP 新收录" : "New listings on JustMCP",
      }),
      ...weekArchives().map((archive) =>
        card({
          page: weekArchivePath(locale, archive.slug),
          locale,
          kind: "page",
          title: archive.id,
          description: zh ? `${archive.id} 新收录的服务器和技能。` : `Servers and skills added in ${archive.id}.`,
          pills: [zh ? "新收录" : "New"],
          alt: zh ? `JustMCP ${archive.id}` : `JustMCP listings for ${archive.id}`,
        }),
      ),
      card({
        page: weeklyIndexPath(locale),
        locale,
        kind: "index",
        title: zh ? "每周收录" : "Weekly listings",
        description: zh
          ? "从 2026-W50 起，每个 ISO 周单独一页。"
          : "One page per ISO week, from 2026-W50 on.",
        pills: [zh ? "目录" : "Directory"],
        alt: zh ? "JustMCP 每周收录" : "Weekly listings on JustMCP",
      }),
      ...weeklyIssues().map((issue) =>
        card({
          page: weeklyIssuePath(locale, issue.id),
          locale,
          kind: "page",
          title: issue.id,
          description: zh ? `${issue.id} 新收录或有安装核对日期的条目。` : `Listings added or install-checked in ${issue.id}.`,
          pills: [zh ? "每周" : "Weekly"],
          alt: zh ? `JustMCP ${issue.id}` : `JustMCP listings for ${issue.id}`,
        }),
      ),
      card({
        page: registryGuidePath(locale),
        locale,
        kind: "page",
        title: zh ? "VS Code 里的 MCP 注册表" : "MCP registry in VS Code",
        description: zh
          ? "把 chat.mcp.gallery.serviceUrl 设为 JustMCP 的站点地址，在 VS Code 和 GitHub Copilot 里浏览目录中的服务器。"
          : "Set chat.mcp.gallery.serviceUrl to the JustMCP origin and browse this directory from VS Code and GitHub Copilot.",
        pills: ["JustMCP"],
        alt: zh ? "在 VS Code 和 GitHub Copilot 里使用 JustMCP 注册表" : "Use JustMCP as an MCP registry in VS Code and GitHub Copilot",
      }),
      card({
        page: withLocale(locale, "/api/"),
        locale,
        kind: "page",
        title: zh ? "JustMCP API" : "JustMCP API",
        description: zh
          ? "用静态 JSON 或只读 MCP 端点查询 JustMCP 目录。无需密钥。"
          : "Query the JustMCP directory over static JSON or the read-only MCP endpoint. No key is required.",
        pills: ["JustMCP"],
        alt: zh ? "JustMCP API 与 Agent 接入" : "JustMCP API and agent access",
      }),
      card({
        page: withLocale(locale, "/connect/"),
        locale,
        kind: "page",
        title: zh ? "把 Agent 接到 JustMCP" : "Connect your agent",
        description: zh
          ? "让 Agent 读取 JustMCP 的目录文件，按页面上的片段安装 MCP 服务器，并通过 OpenAny 的 MCP 端点使用已列出的工具。"
          : "Point an agent at the JustMCP directory files, install a listed MCP server from its page, and reach listed tools through the OpenAny MCP endpoint.",
        pills: ["JustMCP"],
        alt: zh ? "把 Agent 接到 JustMCP" : "Connect your agent to JustMCP",
      }),
      card({
        page: withLocale(locale, "/submit/"),
        locale,
        kind: "page",
        title: zh ? "提交一个 MCP 服务器" : "Submit an MCP server",
        description: zh
          ? "提交前先 Star 并 Fork siopenany/justmcp，再从你的 Fork 打开 Pull Request。"
          : "Star and fork siopenany/justmcp, then open the pull request from your fork.",
        pills: [zh ? "MCP 服务" : "MCP Server"],
        alt: zh ? "向 JustMCP 提交一个 MCP 服务器" : "Submit an MCP server to JustMCP",
      }),
      card({
        page: withLocale(locale, "/search/"),
        locale,
        kind: "page",
        title: zh ? "搜索" : "Search",
        description: zh ? "在 JustMCP 目录里搜索。" : "Search the JustMCP directory.",
        pills: ["JustMCP"],
        alt: zh ? "搜索 JustMCP" : "Search JustMCP",
      }),
      ...(!zh
        ? [
            card({
              page: submitDirectoriesPath(),
              locale,
              kind: "page" as const,
              title: "Where to submit an MCP server",
              description: "Checked 17 December 2026. Which directories still take a server, how each one accepts it, and what you can filter by.",
              pills: [zh ? "MCP 服务" : "MCP Server"],
              alt: "Where to submit an MCP server, checked 17 December 2026",
            }),
          ]
        : []),
      card({
        page: withLocale(locale, "/what-is-mcp/"),
        locale,
        kind: "page",
        title: zh ? "什么是 MCP 服务器" : "What is an MCP server?",
        description: zh
          ? "MCP 服务器通过 Model Context Protocol 把工具交给 AI 客户端。JustMCP 按任务收录这些服务器，并不替你运行它们。"
          : "An MCP server exposes tools to an AI client over the Model Context Protocol. JustMCP lists those servers by task and does not run them.",
        pills: [zh ? "MCP 服务" : "MCP Server"],
        alt: zh ? "什么是 MCP 服务器 — JustMCP" : "What is an MCP server? JustMCP",
      }),
      card({
        page: withLocale(locale, "/collections/"),
        locale,
        kind: "page",
        title: zh ? "按任务查找" : "MCP servers by task",
        description: zh
          ? "按任务把做同一件事的 MCP 放在一起，例如关键词研究、小红书、邮箱查找或代币价格。"
          : "MCP servers grouped by the task, such as keyword research, Xiaohongshu, email lookup, or token prices.",
        pills: [zh ? "MCP 服务" : "MCP Server"],
        alt: zh ? "按任务查找 MCP 服务器 — JustMCP" : "MCP servers by task on JustMCP",
      }),
    );
  }

  cards.push(
    card({
      page: "/404/",
      locale: "en",
      kind: "page",
      title: "Not found",
      description: "This page is not in the JustMCP directory.",
      pills: ["JustMCP"],
      alt: "Page not found on JustMCP",
    }),
  );

  for (const category of CATEGORIES) {
    for (const locale of locales(true)) {
      const zh = locale === "zh";
      const name = zh ? category.name_zh : category.name_en;
      cards.push(
        card({
          page: categoryPath(locale, category.slug),
          locale,
          kind: "page",
          title: name,
          description: zh ? category.blurb_zh : category.blurb_en,
          pills: [zh ? "MCP 服务" : "MCP Server"],
          alt: zh ? `${name} — JustMCP` : `${name} on JustMCP`,
        }),
      );
    }
  }

  for (const collection of siteCollections()) {
    for (const locale of locales(true)) {
      const zh = locale === "zh";
      const title = zh ? collection.title_zh : collection.title_en;
      cards.push(
        card({
          page: collectionPath(locale, collection.slug),
          locale,
          kind: "page",
          title,
          description: zh ? collection.lede_zh : collection.lede_en,
          pills: [zh ? "MCP 服务" : "MCP Server"],
          alt: zh ? `${title} — JustMCP` : `${title} on JustMCP`,
        }),
      );
    }
  }

  for (const pair of MATCH_PAIRS) {
    for (const locale of locales(true)) {
      const zh = locale === "zh";
      const title = zh ? pair.title_zh : pair.title_en;
      cards.push(
        card({
          page: comparePath(locale, pair.slug),
          locale,
          kind: "page",
          title,
          description: zh ? pair.verdict_zh : pair.verdict_en,
          pills: [zh ? "MCP 服务" : "MCP Server"],
          alt: zh ? `${title} — JustMCP` : `${title} on JustMCP`,
        }),
      );
    }
  }

  for (const page of ALTERNATIVE_PAGES) {
    for (const locale of locales(true)) {
      const zh = locale === "zh";
      const title = zh ? page.title_zh : page.title_en;
      cards.push(
        card({
          page: alternativePath(locale, page.slug),
          locale,
          kind: "page",
          title,
          description: zh ? page.why_zh : page.why_en,
          pills: [zh ? "MCP 服务" : "MCP Server"],
          alt: zh ? `${title} — JustMCP` : `${title} on JustMCP`,
        }),
      );
    }
  }

  for (const locale of locales(true)) {
    const zh = locale === "zh";
    cards.push(
      card({
        page: withLocale(locale, "/compare/"),
        locale,
        kind: "page",
        title: zh ? "对比 MCP 服务器" : "Compare MCP servers",
        description: zh ? "把目录里的两台服务器并排看。" : "Two MCP servers from this directory, side by side.",
        pills: [zh ? "MCP 服务" : "MCP Server"],
        alt: zh ? "对比 MCP 服务器 — JustMCP" : "Compare MCP servers on JustMCP",
      }),
      card({
        page: withLocale(locale, "/alternatives/"),
        locale,
        kind: "page",
        title: zh ? "其他选择" : "Alternatives",
        description: zh ? "目录里做同类任务的其他服务器。" : "Other servers in this directory for the same kind of task.",
        pills: [zh ? "MCP 服务" : "MCP Server"],
        alt: zh ? "MCP 的其他选择 — JustMCP" : "MCP server alternatives on JustMCP",
      }),
    );
  }

  for (const locale of locales(true)) {
    const zh = locale === "zh";
    cards.push(
      card({
        page: withLocale(locale, "/best/"),
        locale,
        kind: "page",
        title: zh ? "按任务找 MCP" : "MCP servers by task",
        description: zh ? "任务页只收录对上该任务的条目。" : "Task pages group listings whose text matches that task.",
        pills: [zh ? "MCP 服务" : "MCP Server"],
        alt: zh ? "按任务找 MCP — JustMCP" : "MCP servers by task on JustMCP",
      }),
      card({
        page: withLocale(locale, "/for/"),
        locale,
        kind: "page",
        title: zh ? "按客户端和任务找 MCP" : "MCP servers by client and task",
        description: zh ? "把客户端配置路径和任务条目放在同一页。" : "A client config path next to listings for one task.",
        pills: [zh ? "MCP 服务" : "MCP Server"],
        alt: zh ? "按客户端和任务 — JustMCP" : "MCP servers by client and task on JustMCP",
      }),
      card({
        page: withLocale(locale, "/tools/mcp-config-generator/"),
        locale,
        kind: "page",
        title: zh ? "MCP 配置生成器" : "MCP config generator",
        description: zh ? "用条目里的安装字段生成客户端配置。" : "Format a client config from a listing's install fields.",
        pills: [zh ? "MCP 服务" : "MCP Server"],
        alt: zh ? "MCP 配置生成器 — JustMCP" : "MCP config generator on JustMCP",
      }),
    );
  }

  for (const page of forPages()) {
    for (const locale of locales(true)) {
      const zh = locale === "zh";
      const title = zh ? page.title_zh : page.title_en;
      cards.push(
        card({
          page: withLocale(locale, `/for/${page.client}/${page.task}/`),
          locale,
          kind: "page",
          title,
          description: zh ? page.lede_zh : page.lede_en,
          pills: [zh ? "MCP 服务" : "MCP Server"],
          alt: zh ? `${title} — JustMCP` : `${title} on JustMCP`,
        }),
      );
    }
  }

  for (const guide of GUIDES) {
    for (const locale of locales(true)) {
      const zh = locale === "zh";
      const title = zh ? guide.title_zh : guide.title_en;
      cards.push(
        card({
          page: guidePath(locale, guide.slug),
          locale,
          kind: "page",
          title,
          description: zh ? guide.lede_zh : guide.lede_en,
          pills: [zh ? "MCP 服务" : "MCP Server"],
          alt: zh ? `${title} — JustMCP` : `${title} on JustMCP`,
        }),
      );
    }
  }

  for (const server of allListings()) {
    for (const locale of locales(server.hasZh)) {
      const zh = locale === "zh";
      const name = displayName(server, locale);
      const category = categoryBySlug(server.categories[0] ?? "");
      const categoryName = category ? (zh ? category.name_zh : category.name_en) : "";
      cards.push(
        card({
          page: serverPath(locale, server),
          locale,
          kind: "server",
          title: name,
          description: displaySummary(server, locale),
          pills: [zh ? "MCP 服务" : "MCP Server", categoryName].filter(Boolean),
          chip: primaryInstallCommand(server),
          alt: zh ? `${name}，JustMCP 上的 MCP 服务` : `${name}, an MCP server on JustMCP`,
        }),
      );
    }
  }

  for (const skill of SKILLS) {
    for (const locale of locales(Boolean(skill.summary_zh))) {
      const zh = locale === "zh";
      cards.push(
        card({
          page: skillDetailPath(locale, skill.slug),
          locale,
          kind: "skill",
          title: skill.name,
          description: zh ? skill.summary_zh || skill.summary_en : skill.summary_en,
          pills: [zh ? "Skill" : "Agent Skill", skillGroupLabel(skill.group, locale)],
          alt: zh ? `${skill.name}，JustMCP 上的 Skill` : `${skill.name}, an agent skill on JustMCP`,
        }),
      );
    }
  }

  for (const locale of locales(true)) {
    const zh = locale === "zh";
    for (const hub of serviceHubPages()) {
      cards.push(
        card({
          page: serviceHubPath(locale, hub.slug),
          locale,
          kind: "page",
          title: serviceHeading(hub, locale),
          description: serviceLede(hub, locale),
          pills: [zh ? "MCP 服务" : "MCP Server"],
          alt: serviceHeading(hub, locale),
        }),
      );
    }
    for (const hub of authorHubPages()) {
      cards.push(
        card({
          page: authorHubPath(locale, hub.slug),
          locale,
          kind: "page",
          title: authorHeading(hub, locale),
          description: authorLede(hub, locale),
          pills: [zh ? "Skill" : "Agent Skill"],
          alt: authorHeading(hub, locale),
        }),
      );
    }
  }

  const assets = new Set<string>();
  const pages = new Set<string>();
  for (const item of cards) {
    if (assets.has(item.asset)) throw new Error(`Duplicate OG asset ${item.asset}`);
    if (pages.has(item.page)) throw new Error(`Duplicate OG page ${item.page}`);
    assets.add(item.asset);
    pages.add(item.page);
    const blob = `${item.title} ${item.description} ${item.pills.join(" ")} ${item.chip ?? ""} ${item.alt} ${OG_FOOTER}`;
    if (/marketplace/i.test(blob)) throw new Error(`OG card mentions marketplace: ${item.page}`);
  }
  cached = cards;
  return cards;
}

export function ogForPage(pathname: string): OgCard {
  let page = pathname.split("?")[0]?.split("#")[0] ?? "/";
  if (!page.startsWith("/")) page = `/${page}`;
  if (!page.endsWith("/")) page = `${page}/`;
  const found = ogCards().find((item) => item.page === page);
  if (!found) throw new Error(`No Open Graph card for ${page}`);
  return found;
}

export function ogForAsset(asset: string): OgCard {
  const found = ogCards().find((item) => item.asset === asset);
  if (!found) throw new Error(`No Open Graph card for ${asset}`);
  return found;
}
