import { SONGWRITER_LEAD } from "../content/songwriter.ts";
import { worktreeSkillLead, worktreeSkillMeta } from "../content/worktree-skill.ts";

/** Document titles and citation-ready answers. No catalog totals. */

const BRAND = " | JustMCP";

export function fitTitle(candidates: string[], limit = 60): string {
  for (const candidate of candidates) {
    const text = candidate.replace(/\s+/g, " ").trim();
    if (text.length <= limit && text.includes("MCP")) return text;
  }
  const last = candidates[candidates.length - 1]?.replace(/\s+/g, " ").trim() || "MCP" + BRAND;
  if (last.length <= limit) return last;
  return `${last.slice(0, limit - 1).trim()}…`;
}

function clipName(name: string, budget: number): string {
  const clean = name.replace(/\s+/g, " ").trim();
  if (clean.length <= budget) return clean;
  return clean.slice(0, Math.max(1, budget)).trim();
}

/** Collapse a suffix that is already repeated, such as "MCP MCP". */
function collapseRepeatedMcp(name: string): string {
  let clean = name.replace(/\s+/g, " ").trim();
  let previous = "";
  while (clean && clean !== previous) {
    previous = clean;
    clean = clean
      .replace(/(\s+MCP Server)\s+MCP Server$/i, "$1")
      .replace(/((?:\s+|-)MCP)\s+MCP$/i, "$1")
      .trim();
  }
  return clean;
}

/**
 * Use "Stack Overflow" in an English title only when the listing text already
 * writes it that way. The stored name may say "Stackoverflow".
 */
function stackOverflowName(name: string, listingText: string): string {
  if (!/\bStack Overflow\b/.test(listingText)) return name;
  return name.replace(/\bStackoverflow\b/g, "Stack Overflow");
}

function fitMcpTail(stem: string): string {
  const suffix = ` MCP${BRAND}`;
  if (`${stem}${suffix}`.length <= 60) return `${stem}${suffix}`;
  const budget = 60 - suffix.length - 1;
  let cut = stem.slice(0, Math.max(1, budget));
  const space = cut.lastIndexOf(" ");
  if (space >= 18) cut = cut.slice(0, space);
  const text = `${cut.trim()}…${suffix}`;
  return text.length <= 60 ? text : `${text.slice(0, 59).trim()}…`;
}

export function titleLabels(name: string): { server: string; short: string; stem: string } {
  const clean = collapseRepeatedMcp(name);
  if (/(?:^|[\s-])MCP Server$/i.test(clean) || /(?:^|[\s-])MCP-Server$/i.test(clean)) {
    return { server: clean, short: clean.replace(/(?:\s+Server|-Server)$/i, ""), stem: clean.replace(/(?:\s+MCP Server|-MCP-Server)$/i, "") || "MCP" };
  }
  if (/(?:^|[\s-])MCP$/i.test(clean)) {
    return { server: `${clean} Server`, short: clean, stem: clean.replace(/(?:\s+MCP|-MCP)$/i, "") || "MCP" };
  }
  return { server: `${clean} MCP Server`, short: `${clean} MCP`, stem: clean || "MCP" };
}

const ACRONYMS = new Set(["UI", "API", "PDF", "MCP", "CLI", "SDK", "AWS", "GKE"]);

/** Title-case tokens such as "Ui" become "UI". All-lowercase brand spellings stay. */
export function fixSkillAcronyms(name: string): string {
  return name.replace(/\b[A-Za-z]{2,3}\b/g, (word) => {
    const upper = word.toUpperCase();
    if (!ACRONYMS.has(upper) || word === word.toLowerCase()) return word;
    return upper;
  });
}

export function serverHeading(name: string, listingText = ""): string {
  return titleLabels(stackOverflowName(name, listingText)).server;
}

/** Visible H1. Fetch and Stack Overflow use the query phrase already in the listing. */
export function serverPageHeading(
  owner: string,
  slug: string,
  name: string,
  listingText = "",
  locale: "en" | "zh" = "en",
): string {
  if (owner === "modelcontextprotocol" && slug === "fetch") return "Fetch MCP Server (mcp-server-fetch)";
  if (owner === "siopenany" && slug === "stackoverflow-question-research-mcp") {
    return locale === "zh" ? "Stack Overflow MCP：搜索并研究问题" : "Stack Overflow MCP Server: search and research questions";
  }
  if (owner === "graphify-labs" && slug === "graphify") {
    return locale === "zh" ? "Graphify MCP 服务器" : "Graphify MCP Server";
  }
  if (owner === "j-acks0n" && slug === "mcp") {
    return locale === "zh" ? "Clip Studio MCP：生成视频和图片" : "Clip Studio MCP: generate video and images";
  }
  if (owner === "automindz-solutions" && slug === "hyreflow") {
    return locale === "zh" ? "Hyreflow MCP：招聘候选人工具" : "Hyreflow MCP: source and sequence candidates";
  }
  if (owner === "mergetai" && slug === "merget") {
    return locale === "zh" ? "Merget MCP：GitHub 语义合并队列" : "Merget MCP: GitHub semantic merge queue";
  }
  if (owner === "onkasolutions" && slug === "songwriter") {
    return locale === "zh" ? "OnMusic Songwriter MCP：写歌提示" : "OnMusic Songwriter MCP: song prompts and lyrics";
  }
  if (owner === "ethandong16" && slug === "chrome-cdp") {
    return locale === "zh" ? "Chrome CDP MCP 服务器" : "Chrome CDP MCP Server";
  }
  if (owner === "cursortouch" && slug === "windows-mcp") {
    return locale === "zh" ? "Windows MCP 服务器" : "Windows MCP Server";
  }
  if (owner === "siopenany" && slug === "walmart-product-research-mcp") {
    return locale === "zh" ? "Walmart MCP 服务器" : "Walmart MCP Server";
  }
  if (owner === "siopenany" && slug === "zillow-property-research-mcp") {
    return locale === "zh" ? "Zillow MCP 服务器" : "Zillow MCP Server";
  }
  if (owner === "siopenany" && slug === "flight-fare-research-mcp") {
    return locale === "zh" ? "航班搜索 MCP 服务器" : "Flight Search MCP Server";
  }
  if (owner === "callmcp" && slug === "server") {
    return locale === "zh" ? "打电话用的 MCP 服务器" : "MCP Server for Calling";
  }
  if (owner === "siopenany" && slug === "hiring-signal-research-mcp") {
    return locale === "zh" ? "招聘信号 MCP 服务器" : "Hiring Signal MCP Server";
  }
  if (owner === "siopenany" && slug === "remote-job-research-mcp") {
    return locale === "zh" ? "职位搜索 MCP 服务器" : "Job Search MCP Server";
  }
  if (owner === "supabase" && slug === "mcp") {
    return locale === "zh" ? "Supabase MCP 服务器" : "Supabase MCP Server";
  }
  if (owner === "just-done" && slug === "just") {
    return locale === "zh" ? "Just. MCP 服务器" : "Just. MCP Server";
  }
  if (owner === "eximagent" && slug === "eximagent") {
    return locale === "zh" ? "EximAgent MCP 服务器" : "EximAgent MCP Server";
  }
  if (owner === "outset-ai" && slug === "mcp") {
    return locale === "zh" ? "Outset MCP 服务器" : "Outset MCP Server";
  }
  if (owner === "oathbreaker-ai" && slug === "oathbreaker") {
    return locale === "zh" ? "Oathbreaker MCP 服务器" : "Oathbreaker MCP Server";
  }
  if (owner === "codecarversdev" && slug === "owlray") {
    return locale === "zh" ? "OwlRay MCP 服务器" : "OwlRay MCP Server";
  }
  if (owner === "twelvetake-studios" && slug === "reaper-mcp") {
    return locale === "zh" ? "REAPER MCP 服务器" : "REAPER MCP Server";
  }
  if (owner === "khwanlabs" && slug === "khwan-mcp") {
    return locale === "zh" ? "Khwan MCP 服务器" : "Khwan MCP Server";
  }
  if (owner === "siopenany" && slug === "china-company-risk-mcp") {
    return locale === "zh" ? "中国企业风险 MCP 服务器" : "China Company Risk MCP Server";
  }
  if (owner === "siopenany" && slug === "xiaohongshu-research-mcp") {
    return locale === "zh" ? "小红书调研 MCP 服务器" : "Xiaohongshu MCP Server";
  }
  if (owner === "smartbear" && slug === "smartbear-mcp") {
    return locale === "zh" ? "SmartBear MCP 服务器" : "SmartBear MCP Server";
  }
  if (owner === "easydeploy-ai" && slug === "easydeploy-ai-mcp") {
    return locale === "zh" ? "EasyDeploy AI MCP 服务器" : "EasyDeploy AI MCP Server";
  }
  if (owner === "razzant" && slug === "claudexor") {
    return locale === "zh" ? "Claudexor MCP 服务器" : "Claudexor MCP Server";
  }
  return serverHeading(name, listingText);
}

const EN_QUERY_TITLES: Record<string, { titles: string[]; description?: string }> = {
  "stripe/agent-toolkit": {
    titles: [
      `Stripe MCP Server (mcp.stripe.com): Setup & OAuth${BRAND}`,
      `Stripe MCP Server: Hosted Setup & OAuth${BRAND}`,
    ],
    description:
      "Stripe MCP is hosted at https://mcp.stripe.com (Streamable HTTP, OAuth). The stripe/ai README deprecates the old toolkit. JustMCP has not called it.",
  },
  "siopenany/stackoverflow-question-research-mcp": {
    titles: [
      `Stack Overflow MCP: Search Research Questions${BRAND}`,
      `Stack Overflow MCP Server: Search Questions${BRAND}`,
    ],
    description:
      "Search Stack Overflow questions from Claude or Cursor. Unofficial siopenany MCP from OpenAny. npx -y @openanysi/stackoverflow-question-research-mcp.",
  },
  "graphify-labs/graphify": {
    titles: [
      `Graphify MCP: Hosted Code Graph Query${BRAND}`,
      `Graphify MCP Server: Hosted Graph Query${BRAND}`,
    ],
    description:
      "Graphify MCP queries a code graph at https://api.graphify.com/mcp (Streamable HTTP). Local stdio: uv tool install graphifyy mcp extra, then graphify-mcp.",
  },
  "tavily-ai/tavily-mcp": {
    titles: [`Tavily MCP Server (tavily-mcp): Setup & API Key${BRAND}`],
    description:
      "Tavily MCP server (tavily-mcp): web search and page extraction for agents. Needs TAVILY_API_KEY. Setup for Claude Code, Cursor, Codex, VS Code and more.",
  },
  "modelcontextprotocol/fetch": {
    titles: [`Fetch MCP Server: uvx mcp-server-fetch${BRAND}`],
    description:
      "Fetch MCP Server. It fetches one URL and returns markdown. Run uvx mcp-server-fetch. The PyPI package is mcp-server-fetch.",
  },
  "onkasolutions/songwriter": {
    titles: [`OnMusic Songwriter MCP: Song Prompts${BRAND}`],
    description: SONGWRITER_LEAD,
  },
  "j-acks0n/mcp": {
    titles: [`Clip Studio MCP: Generate Video & Images${BRAND}`],
    description:
      "Clip Studio MCP generates video and images at https://clipstudio.ai/api/mcp (OAuth). The listing is clipstudio.ai, not Clip Studio Paint.",
  },
  "automindz-solutions/hyreflow": {
    titles: [
      `Hyreflow MCP: Source & Sequence Candidates${BRAND}`,
      `Hyreflow MCP Server: Recruiting Setup${BRAND}`,
    ],
    description:
      "Hyreflow MCP sources, enriches, and sequences candidates, then pushes them to an ATS. Connect at https://recruit.hyreflow.ai/api/v2/mcp with OAuth.",
  },
  "mergetai/merget": {
    titles: [
      `Merget MCP: GitHub Semantic Merge Queue${BRAND}`,
      `Merget MCP Server: GitHub Merge Queue${BRAND}`,
    ],
    description:
      "Merget MCP connects a coding agent to Merget's semantic merge queue for GitHub at https://sema.merget.ai/mcp. JustMCP has not run it.",
  },
  "bobberrisford/affiliate-networks-mcp": {
    titles: [`Affiliate Networks MCP: Bring Your Keys${BRAND}`],
    description:
      "Affiliate Networks MCP reports affiliate networks over stdio: npx -y affiliate-networks-mcp. Bring your own keys. Most adapters are experimental.",
  },
  "ethandong16/chrome-cdp": {
    titles: [`Chrome CDP MCP Server: Local Chrome Window${BRAND}`],
    description:
      "Chrome CDP MCP drives a local Chrome window over the DevTools protocol. Install chrome-cdp, then run chrome-cdp mcp --native.",
  },
  "cursortouch/windows-mcp": {
    titles: [`Windows MCP Server: Desktop Automation${BRAND}`],
    description:
      "Windows MCP Server drives a Windows desktop from an MCP client. The listing command is uvx windows-mcp over stdio.",
  },
  "siopenany/walmart-product-research-mcp": {
    titles: [`Walmart MCP Server: Product Search Samples${BRAND}`],
    description:
      "Walmart MCP server researches Walmart product search results. Data tools need OPENANY_API_KEY. npx -y @openanysi/walmart-product-research-mcp.",
  },
  "siopenany/zillow-property-research-mcp": {
    titles: [`Zillow MCP Server: Property Listing Samples${BRAND}`],
    description:
      "Zillow MCP server researches Zillow property listings. Data tools need OPENANY_API_KEY. npx -y @openanysi/zillow-property-research-mcp.",
  },
  "siopenany/flight-fare-research-mcp": {
    titles: [`Flight Search MCP: Google Flights Fare Quotes${BRAND}`],
    description:
      "Flight search MCP researches Google Flights itineraries and fare quotes. Data tools need OPENANY_API_KEY. npx -y @openanysi/flight-fare-research-mcp.",
  },
  "callmcp/server": {
    titles: [`MCP Server for Calling: CallMCP Phone Calls${BRAND}`],
    description:
      "CallMCP is a phone-call MCP server. The listing says agents place and answer calls, text, email, and WhatsApp. Package @callmcp/server.",
  },
  "siopenany/hiring-signal-research-mcp": {
    titles: [`Hiring Signal MCP Server: Public Job Data${BRAND}`],
    description:
      "Hiring Signal MCP researches company hiring signals and public business changes. Data tools need OPENANY_API_KEY.",
  },
  "siopenany/remote-job-research-mcp": {
    titles: [`Job Search MCP Server: Remote Job Listings${BRAND}`],
    description:
      "Job search MCP researches public remote-job listings for a role and location. Data tools need OPENANY_API_KEY.",
  },
  "supabase/mcp": {
    titles: [`Supabase MCP Server: Hosted Project Tools${BRAND}`],
    description:
      "Supabase MCP server is hosted at https://mcp.supabase.com/mcp. The listing also notes a local endpoint when the Supabase CLI is running.",
  },
  "just-done/just": {
    titles: [`Just. MCP Server: Domain Names, Not JustMCP${BRAND}`],
    description:
      "Just. is an MCP server for domain names and websites. It is not the JustMCP directory. Connect at https://mcp.just-done.ai/.",
  },
  "eximagent/eximagent": {
    titles: [`EximAgent MCP Server: HS Codes and Tariffs${BRAND}`],
    description:
      "EximAgent MCP reads HS codes, tariffs, OFAC screening, and buyer search from customs shipment records. Hosted at https://mcp.eximagent.ai/mcp.",
  },
  "outset-ai/mcp": {
    titles: [`Outset MCP Server: AI-Moderated Studies${BRAND}`],
    description:
      "Outset MCP connects agents to Outset's AI-moderated research platform. Create and launch studies and query interview results at https://api.outset.ai/mcp/.",
  },
  "oathbreaker-ai/oathbreaker": {
    titles: [`Oathbreaker MCP: GLM, DeepSeek, and Kimi${BRAND}`],
    description:
      "Oathbreaker MCP asks abliterated GLM, DeepSeek, and Kimi models. Install npx -y oathbreaker-mcp. Needs OATHBREAKER_API_KEY. JustMCP has not run it.",
  },
  "codecarversdev/owlray": {
    titles: [`OwlRay MCP Server: Sourced Public-Record Brief${BRAND}`],
    description:
      "OwlRay MCP lets an agent produce a sourced OwlRay brief from public records. Connect at https://app.owlray.ai/mcp. JustMCP has not run it.",
  },
  "twelvetake-studios/reaper-mcp": {
    titles: [`REAPER MCP Server: Edit an Open Project${BRAND}`],
    description:
      "REAPER MCP edits levels, takes, and renders in an open REAPER project. Run uvx twelvetake-reaper-mcp. The bridge must be running. JustMCP has not run it.",
  },
  "khwanlabs/khwan-mcp": {
    titles: [`Khwan MCP Server: Durable AI Memory${BRAND}`],
    description:
      "Khwan MCP recalls distilled facts in a later session or subagent. Run uvx khwan-mcp. Needs KHWAN_API_KEY. JustMCP has not run it.",
  },
  "siopenany/china-company-risk-mcp": {
    titles: [`China Company Risk MCP: Supplier Screening${BRAND}`],
    description:
      "China company risk MCP reads risk scans, exceptions, penalties, and filings. npx -y @openanysi/china-company-risk-mcp. Data tools need OPENANY_API_KEY.",
  },
  "siopenany/xiaohongshu-research-mcp": {
    titles: [`Xiaohongshu MCP: No-Cookie Note Search${BRAND}`],
    description:
      "Xiaohongshu MCP searches notes and samples top comments without cookies. npx -y @openanysi/xiaohongshu-research-mcp. Data tools need OPENANY_API_KEY.",
  },
  "smartbear/smartbear-mcp": {
    titles: [`SmartBear MCP Server: BugSnag and Swagger${BRAND}`],
    description:
      "SmartBear MCP calls BugSnag, Swagger, Pact Broker, QMetry, and Reflect. npx -y @smartbear/mcp. Each product uses its own token. JustMCP has not run it.",
  },
  "easydeploy-ai/easydeploy-ai-mcp": {
    titles: [`EasyDeploy AI MCP: AutoML on CSV Files${BRAND}`],
    description:
      "EasyDeploy AI MCP trains AutoML models on CSV files and runs predictions. Run uvx easydeploy-ai-mcp. Needs EDA_API_KEY. JustMCP has not run it.",
  },
  "razzant/claudexor": {
    titles: [`Claudexor MCP: Codex, Claude Code, Cursor${BRAND}`],
    description:
      "Claudexor MCP runs Codex, Claude Code, Cursor, and other coding harnesses. Command: claudexor mcp serve. JustMCP has not run it.",
  },
};

const ZH_SERVER_QUERY: Record<string, string> = {
  "siopenany/stackoverflow-question-research-mcp": `Stack Overflow MCP：OpenAny 非官方按标签搜索${BRAND}`,
};

const ZH_QUERY_DESCRIPTIONS: Record<string, string> = {
  "siopenany/stackoverflow-question-research-mcp":
    "OpenAny（siopenany）发布的非官方 Stack Overflow MCP，按标签搜索问题。安装：npx -y @openanysi/stackoverflow-question-research-mcp。",
};

export function serverPageTitle(owner: string, slug: string, name: string, locale: "en" | "zh", listingText = ""): string {
  if (locale === "zh") {
    const zhTitle = ZH_SERVER_QUERY[`${owner}/${slug}`];
    if (zhTitle) return fitTitle([zhTitle]);
  }
  if (locale === "en") {
    const row = EN_QUERY_TITLES[`${owner}/${slug}`];
    if (row) return fitTitle(row.titles);
  }
  return serverTitle(name, locale, listingText);
}

export function serverPageDescription(owner: string, slug: string, locale: "en" | "zh"): string | undefined {
  if (locale === "zh") return ZH_QUERY_DESCRIPTIONS[`${owner}/${slug}`];
  return EN_QUERY_TITLES[`${owner}/${slug}`]?.description;
}

export function serverTitle(name: string, locale: "en" | "zh", listingText = ""): string {
  const labeledName = stackOverflowName(name, locale === "en" ? listingText : "");
  const labels = titleLabels(labeledName);
  const endedWithMcp = /(?:^|[\s-])MCP(?:\s+Server|-Server)?$/i.test(collapseRepeatedMcp(labeledName));
  const clipped = endedWithMcp
    ? fitMcpTail(labels.stem)
    : `${clipName(labels.stem, 60 - " MCP | JustMCP".length)} MCP${BRAND}`;
  if (locale === "zh") {
    return fitTitle([
      `${labels.server}：安装到 Claude、Cursor、Codex${BRAND}`,
      `${labels.short}：安装与认证${BRAND}`,
      clipped,
    ]);
  }
  return fitTitle([
    `${labels.server}: Install for Claude, Cursor${BRAND}`,
    `${labels.short}: Claude, Cursor, Codex${BRAND}`,
    `${labels.server}${BRAND}`,
    clipped,
  ]);
}

/** First paragraph for the Fetch listing. The command and package are the listing's install fields. */
export function fetchLead(input: { summary: string; command: string; pypi?: string }): string {
  const command = input.command.replace(/\s+/g, " ").trim();
  const pkg = input.pypi ? ` The PyPI package is ${input.pypi}.` : "";
  return `Fetch MCP Server. It fetches one URL and returns markdown. Run ${command}.${pkg}`;
}

export function skillTitle(name: string, locale: "en" | "zh"): string {
  const clean = fixSkillAcronyms(name.replace(/\s+/g, " ").trim());
  if (locale === "zh") {
    return fitTitle([
      `${clean} Agent Skill（SKILL.md）安装与用法${BRAND}`,
      `${clean} Agent Skill（SKILL.md）${BRAND}`,
      `${clipName(clean, 60 - " Skill（SKILL.md）| JustMCP".length)} Skill（SKILL.md）${BRAND}`,
    ]);
  }
  return fitTitle([
    `${clean} Agent Skill: Install & Use${BRAND}`,
    `${clean} Agent Skill${BRAND}`,
    `${clipName(clean, 60 - " Skill | JustMCP".length)} Skill${BRAND}`,
  ]);
}

/**
 * Locale-specific titles. The React Chinese page stays in Chinese: an English
 * title on /zh/ is what Search Console showed for the English query.
 * Other Chinese titles may still open with a name that is already English.
 */
const ZH_SKILL_QUERY: Record<string, { title: string; describe: (summary: string) => string }> = {
  "react-best-practices": {
    title: `React 与 Next.js 性能约定（Vercel）${BRAND}`,
    describe: (summary) => {
      const lead =
        "React best practices：Vercel 的 React 与 Next.js 性能约定。先消除请求瀑布，再减小打包体积，然后是服务端、客户端取数和重渲染。";
      return summary ? `${lead}${summary}` : `${lead}这是 Agent Skill，不是 MCP 服务器。`;
    },
  },
  "using-git-worktrees": {
    title: `Git list worktrees：列出并使用工作树${BRAND}`,
    describe: () => worktreeSkillMeta("zh"),
  },
  "stripe-docs": {
    title: `Stripe MCP 文档技能：用 CLI 查文档${BRAND}`,
    describe: () => "要找 Stripe MCP？这一页是 Stripe docs 技能，用 Stripe CLI 查文档。Stripe MCP 服务器在 mcp.stripe.com，另有条目。",
  },
  "expo-native-ui": {
    title: `Expo Native UI：iOS 与 Android 界面${BRAND}`,
    describe: () =>
      "Expo Native UI 按 Apple HIG（iOS）和 Material Design 3（Android）做界面，并写了 SF Symbols 与 @expo/ui。它是 Agent Skill，不是 MCP 服务器。",
  },
  "spec-driven-development": {
    title: `MCP Spec Driven：先写规格${BRAND}`,
    describe: () => "MCP spec driven development：先写规格，再计划、拆任务、实现。这是给 AI agent 的 Agent Skill，不是 MCP 服务器。",
  },
  docx: {
    title: `DOCX Skill：创建和编辑 Word 文档${BRAND}`,
    describe: () => "DOCX Skill 用来创建、阅读和编辑 Word 文档（.docx 和 .dotx）。它是 Agent Skill，不是 DOCX MCP 服务器。",
  },
  "frameworks-on-cloudflare": {
    title: `Cloudflare Workers 框架 Skill${BRAND}`,
    describe: () => "Frameworks on Cloudflare 是一份 Agent Skill，把 Web 框架部署到 Cloudflare Workers。它不是 MCP 服务器。",
  },
  "cloudflare-one": {
    title: `Cloudflare One MSSP：零信任与 SASE${BRAND}`,
    describe: () =>
      "Cloudflare One MSSP 技能用来设计或复查零信任与 SASE 部署，包括 Access、Gateway 和远程托管的 Tunnel。它不是 MCP 服务器。",
  },
  "supabase-postgres-best-practices": {
    title: `Supabase 最佳实践：Postgres 技能${BRAND}`,
    describe: () =>
      "Supabase best practices：Postgres 表结构、迁移、RLS、索引和查询性能。这是 Agent Skill，不是 Supabase MCP 服务器。",
  },
  "spanner-basics": {
    title: `Cloud Spanner：实例、schema 与查询${BRAND}`,
    describe: () =>
      "Spanner Basics 是一份 Agent Skill，用来在 Google Cloud 上创建 Cloud Spanner 实例和数据库、设计 schema 并查询数据。它不是 MCP 服务器。",
  },
  pdf: {
    title: `PDF Skill：阅读、合并和填写 PDF${BRAND}`,
    describe: () => "PDF Skill 用来阅读、合并、拆分和填写 PDF。它是 Agent Skill，不是 PDF MCP 服务器。",
  },
  "agents-md": {
    title: `AGENTS.md Skill：给仓库写说明${BRAND}`,
    describe: () => "agents-md 是一份 Agent Skill，用来给仓库写简短的 AGENTS.md 或 CLAUDE.md。它不是 MCP 服务器。",
  },
  "cloud-trace-querying": {
    title: `Cloud Trace Skill：查询 span${BRAND}`,
    describe: () => "Cloud Trace 是一份 Agent Skill，用来查询 Cloud Trace 的 span，并把慢请求对应到日志。它不是 MCP 服务器。",
  },
  "api-gateway-troubleshooting": {
    title: `API Gateway 排错 Skill${BRAND}`,
    describe: () => "API Gateway troubleshooting 是一份 Agent Skill，用来排查返回 4xx 或 5xx 的请求。它不是 MCP 服务器。",
  },
};

const EN_SKILL_QUERY: Record<string, { titles: string[]; description: string }> = {
  "react-best-practices": {
    titles: [
      `React Best Practices for React and Next.js${BRAND}`,
      `React Best Practices Skill (Vercel)${BRAND}`,
    ],
    description:
      "React best practices from Vercel for React and Next.js: eliminate waterfalls, shrink bundles, then server work, client fetching, and re-renders.",
  },
  "using-git-worktrees": {
    titles: [
      `Git List Worktrees: Using Git Worktrees Skill${BRAND}`,
      `List and Use Git Worktrees Skill${BRAND}`,
    ],
    description: worktreeSkillMeta("en"),
  },
  "frameworks-on-cloudflare": {
    titles: [`Frameworks on Cloudflare Workers Agent Skill${BRAND}`],
    description:
      "Frameworks on Cloudflare is an Agent Skill for deploying a web framework onto Cloudflare Workers. It is not an MCP server.",
  },
  "stripe-docs": {
    titles: [`Stripe MCP Docs Skill: CLI Docs Lookup${BRAND}`],
    description:
      "Looking for Stripe MCP? This page is the Stripe docs skill (stripe docs CLI). The Stripe MCP server is listed separately at mcp.stripe.com.",
  },
  "expo-native-ui": {
    titles: [`Expo Native UI: iOS and Android Screens${BRAND}`],
    description:
      "Expo Native UI: Apple HIG on iOS, Material Design 3 on Android, SF Symbols, and @expo/ui on SDK 56+. An Agent Skill, not an MCP server.",
  },
  "spec-driven-development": {
    titles: [`MCP Spec Driven Development Agent Skill${BRAND}`],
    description:
      "MCP spec driven development: write the spec before code, then plan, split tasks, and implement. An Agent Skill, not an MCP server.",
  },
  docx: {
    titles: [`DOCX Skill for Word Documents (.docx)${BRAND}`],
    description:
      "The DOCX skill creates, reads, and edits Word documents (.docx and .dotx). It is an Agent Skill, not a DOCX MCP server.",
  },
  "cloudflare-one": {
    titles: [`Cloudflare One MSSP Skill: Zero Trust${BRAND}`],
    description:
      "Cloudflare One MSSP skill for Zero Trust and SASE, including Access, Gateway, and remotely managed tunnels. It is not an MCP server.",
  },
  "supabase-postgres-best-practices": {
    titles: [
      `Supabase Best Practices for Postgres${BRAND}`,
      `Supabase Postgres Practices Skill${BRAND}`,
    ],
    description:
      "Supabase best practices for Postgres: schema, migrations, RLS, indexes, and query performance. An Agent Skill, not a Supabase MCP server.",
  },
  "spanner-basics": {
    titles: [
      `Spanner Basics: Cloud Spanner Skill${BRAND}`,
      `Cloud Spanner Skill: Schema and Queries${BRAND}`,
    ],
    description:
      "Spanner Basics is an Agent Skill for Cloud Spanner instances, schemas, primary keys, and queries on Google Cloud. It is not an MCP server.",
  },
  pdf: {
    titles: [`PDF Skill, Not a PDF MCP Server${BRAND}`],
    description:
      "The PDF skill reads, merges, splits, and fills PDF files. It is an Agent Skill, not a PDF MCP server.",
  },
  "agents-md": {
    titles: [`AGENTS.md Skill: Project Setup Notes${BRAND}`],
    description:
      "agents-md is an Agent Skill that writes a short AGENTS.md or CLAUDE.md for a repository. It is not an MCP server.",
  },
  "cloud-trace-querying": {
    titles: [`Cloud Trace Skill: Query Spans and Logs${BRAND}`],
    description:
      "Cloud Trace is an Agent Skill that queries Cloud Trace spans and ties slow requests to logs. It is not an MCP server.",
  },
  "api-gateway-troubleshooting": {
    titles: [`API Gateway Skill: Diagnose Gateway Errors${BRAND}`],
    description:
      "API Gateway troubleshooting is an Agent Skill for requests that return client or server errors. It is not an MCP server.",
  },
  "grill-me": {
    titles: [`Grill Me Skill: Pressure-Test a Plan${BRAND}`],
    description:
      "Grill Me is an Agent Skill that pressure-tests a plan until the weak points show. It is not an MCP server.",
  },
  impeccable: {
    titles: [`Impeccable Skill: Design and Critique UI${BRAND}`],
    description:
      "Impeccable is an Agent Skill that designs, critiques, audits, or polishes a frontend, including pages and components. It is not an MCP server.",
  },
  "writing-skills": {
    titles: [`Writing Skills: Author a SKILL.md${BRAND}`],
    description:
      "Writing Skills is an Agent Skill for creating, editing, and verifying a SKILL.md. It uses a TDD-style pressure scenario. It is not an MCP server.",
  },
  implement: {
    titles: [`Implement Skill: Spec or Ticket Work${BRAND}`],
    description:
      "Implement is an Agent Skill that implements work from a spec or tickets. It calls tdd, runs tests, commits, then code-review. It is not an MCP server.",
  },
  research: {
    titles: [`Research Skill: Primary Sources to Markdown${BRAND}`],
    description:
      "Research is an Agent Skill that investigates a question against primary sources and writes a cited Markdown file in the repo. It is not an MCP server.",
  },
  "accessibility-engineering": {
    titles: [`Accessibility Engineering Skill: WCAG 2.2 AA${BRAND}`],
    description:
      "Accessibility Engineering audits an interface for WCAG 2.2 AA with axe-core and pa11y, then remediates verified violations. It is not an MCP server.",
  },
  "writing-plans": {
    titles: [`Writing Plans Skill: Implementation Plan${BRAND}`],
    description:
      "Writing Plans is an Agent Skill that writes an implementation plan another agent can follow, as bite-sized tasks. It is not an MCP server.",
  },
  "firecrawl-build": {
    titles: [`Firecrawl Build Skill: Web Data in an App${BRAND}`],
    description:
      "Firecrawl Build integrates Firecrawl into application code for search, scrape, or interact. It needs FIRECRAWL_API_KEY. It is not an MCP server.",
  },
};

const EN_SKILL_HEADING: Record<string, string> = {
  "react-best-practices": "React best practices for React and Next.js",
  "using-git-worktrees": "List and use git worktrees",
  "stripe-docs": "Stripe MCP docs skill",
  "expo-native-ui": "Expo Native UI for iOS and Android",
  "spec-driven-development": "MCP spec driven development for AI agents",
  docx: "DOCX skill for Word documents",
  "frameworks-on-cloudflare": "Frameworks on Cloudflare Workers",
  "cloudflare-one": "Cloudflare One MSSP Zero Trust and SASE",
  "supabase-postgres-best-practices": "Supabase best practices for Postgres",
  "spanner-basics": "Cloud Spanner schema, keys, and queries",
  pdf: "PDF skill, not a PDF MCP server",
  "agents-md": "AGENTS.md skill for project setup",
  "cloud-trace-querying": "Cloud Trace skill",
  "api-gateway-troubleshooting": "API Gateway troubleshooting skill",
  "grill-me": "Grill Me skill",
  impeccable: "Impeccable skill for frontend design",
  "writing-skills": "Writing Skills: author a SKILL.md",
  implement: "Implement skill for spec or ticket work",
  research: "Research skill for primary sources",
  "accessibility-engineering": "Accessibility Engineering skill",
  "writing-plans": "Writing Plans skill",
  "firecrawl-build": "Firecrawl Build skill",
};

const ZH_SKILL_HEADING: Record<string, string> = {
  "react-best-practices": "React best practices：React 与 Next.js",
  "using-git-worktrees": "Git list worktrees：列出并使用工作树",
  "stripe-docs": "Stripe MCP 文档技能",
  "expo-native-ui": "Expo Native UI：iOS 与 Android",
  "spec-driven-development": "MCP spec driven development：先写规格",
  docx: "DOCX Skill：Word 文档",
  "frameworks-on-cloudflare": "Cloudflare Workers 上的框架",
  "cloudflare-one": "Cloudflare One MSSP：零信任与 SASE",
  "supabase-postgres-best-practices": "Supabase best practices：Postgres",
  "spanner-basics": "Cloud Spanner：schema、主键与查询",
  pdf: "PDF Skill：阅读和填写 PDF",
  "agents-md": "AGENTS.md Skill：项目说明",
  "cloud-trace-querying": "Cloud Trace Skill",
  "api-gateway-troubleshooting": "API Gateway 排错 Skill",
};

export function skillPageTitle(slug: string, name: string, locale: "en" | "zh"): string {
  if (locale === "en") {
    const row = EN_SKILL_QUERY[slug];
    if (row) return fitTitle(row.titles);
  }
  const row = locale === "zh" ? ZH_SKILL_QUERY[slug] : undefined;
  if (row) return fitTitle([row.title]);
  return skillTitle(name, locale);
}

export function skillPageDescription(slug: string, summary: string, locale: "en" | "zh"): string {
  if (locale === "en") {
    const row = EN_SKILL_QUERY[slug];
    if (row?.description) return metaDescription(row.description);
  }
  const row = locale === "zh" ? ZH_SKILL_QUERY[slug] : undefined;
  if (row) return metaDescription(row.describe(summary));
  return metaDescription(summary);
}

/** English document title with the brand suffix removed, for the zh language switch. */
export function skillTitlePlain(slug: string, name: string): string {
  return skillPageTitle(slug, name, "en").replace(/\s*\|\s*JustMCP\s*$/, "");
}

export function skillHeading(name: string, locale: "en" | "zh"): string {
  const clean = fixSkillAcronyms(name.replace(/\s+/g, " ").trim());
  if (locale === "zh") return `${clean} Agent Skill（SKILL.md）`;
  return clean;
}

export function skillPageHeading(slug: string, name: string, locale: "en" | "zh"): string {
  if (locale === "en" && EN_SKILL_HEADING[slug]) return EN_SKILL_HEADING[slug];
  if (locale === "zh" && ZH_SKILL_HEADING[slug]) return ZH_SKILL_HEADING[slug];
  return skillHeading(name, locale);
}

const SKILL_LEADS = new Set([
  "react-best-practices",
  "stripe-docs",
  "expo-native-ui",
  "spec-driven-development",
  "docx",
  "frameworks-on-cloudflare",
  "cloudflare-one",
  "supabase-postgres-best-practices",
  "spanner-basics",
  "pdf",
  "agents-md",
  "cloud-trace-querying",
  "api-gateway-troubleshooting",
  "grill-me",
  "impeccable",
  "writing-skills",
  "implement",
  "research",
  "accessibility-engineering",
  "writing-plans",
  "firecrawl-build",
]);

/** First paragraph for a skill page when the summary alone does not answer the query. */
export function skillPageLead(slug: string, locale: "en" | "zh"): string | undefined {
  if (slug === "using-git-worktrees") return worktreeSkillLead(locale);
  if (!SKILL_LEADS.has(slug)) return undefined;
  if (locale === "zh") return ZH_SKILL_QUERY[slug]?.describe("");
  return EN_SKILL_QUERY[slug]?.description || undefined;
}

/**
 * Visible first paragraph for a server page. Facts are the listing summary,
 * install command, and named secret. Returns undefined for the generic answer.
 */
export function serverPageLead(input: {
  owner: string;
  slug: string;
  locale: "en" | "zh";
  command: string;
}): string | undefined {
  const id = `${input.owner}/${input.slug}`;
  const command = input.command.replace(/\s+/g, " ").trim();
  if (id === "siopenany/stackoverflow-question-research-mcp") {
    if (input.locale === "zh") {
      return `Stack Overflow MCP 按标签搜索公开问题，用来做有来源的技术研究。用 stdio 连接：${command}。辅助工具不需要密钥。数据工具需要 OPENANY_API_KEY。`;
    }
    return `Stack Overflow MCP searches questions from Claude or Cursor. ${command}. Data tools need OPENANY_API_KEY.`;
  }
  if (id === "graphify-labs/graphify" && input.locale === "en") {
    return `Graphify MCP queries a code graph at ${command} (Streamable HTTP). Local stdio: uv tool install graphifyy mcp extra, then graphify-mcp.`;
  }
  if (id === "fortisil/gateco" && input.locale === "en") {
    return `Gateco is an MCP server for permission-aware retrieval for AI systems. Connect with ${command}. It requires GATECO_API_KEY.`;
  }
  if (id === "midasai/finvector" && input.locale === "en") {
    return `FinVector searches SEC filings by meaning and cites each result on sec.gov. Connect at ${command}. It does not mention Finviz.`;
  }
  if (id === "onkasolutions/songwriter" && input.locale === "en") return SONGWRITER_LEAD;
  if (id === "onkasolutions/songwriter" && input.locale === "zh") {
    return `OnMusic Songwriter MCP 免费、无需登录，提供写歌提示、歌词检查、结构和流派指南。连接 ${command}。`;
  }
  if (id === "stripe/agent-toolkit" && input.locale === "en") {
    return `Stripe MCP is hosted at ${command} (Streamable HTTP, OAuth). The stripe/ai README deprecates the old toolkit. JustMCP has not called it.`;
  }
  if (id === "j-acks0n/mcp" && input.locale === "en") {
    return `Clip Studio MCP generates video and images at ${command} (OAuth). The listing is clipstudio.ai, not Clip Studio Paint.`;
  }
  if (id === "automindz-solutions/hyreflow" && input.locale === "en") {
    return `Hyreflow MCP sources, enriches, and sequences candidates, then pushes them to an ATS. Connect at ${command} with OAuth.`;
  }
  if (id === "mergetai/merget" && input.locale === "en") {
    return `Merget MCP connects a coding agent to Merget's semantic merge queue for GitHub at ${command}. JustMCP has not run it.`;
  }
  if (id === "bobberrisford/affiliate-networks-mcp" && input.locale === "en") {
    return `Affiliate Networks MCP reports affiliate networks over stdio: ${command}. Bring your own keys. Most adapters are experimental.`;
  }
  if (id === "ethandong16/chrome-cdp" && input.locale === "en") {
    return `Chrome CDP MCP drives a local Chrome window over the DevTools protocol. Run ${command}.`;
  }
  if (id === "cursortouch/windows-mcp" && input.locale === "en") {
    return `Windows MCP Server drives a Windows desktop from an MCP client. Run ${command}.`;
  }
  if (id === "siopenany/walmart-product-research-mcp" && input.locale === "en") {
    return `Walmart MCP server researches Walmart product search results. Run ${command}. Data tools need OPENANY_API_KEY.`;
  }
  if (id === "siopenany/zillow-property-research-mcp" && input.locale === "en") {
    return `Zillow MCP server researches Zillow property listings. Run ${command}. Data tools need OPENANY_API_KEY.`;
  }
  if (id === "siopenany/flight-fare-research-mcp" && input.locale === "en") {
    return `Flight search MCP researches Google Flights itineraries and fare quotes. Run ${command}. Data tools need OPENANY_API_KEY.`;
  }
  if (id === "callmcp/server" && input.locale === "en") {
    return `CallMCP is a phone-call MCP server. The listing says agents place and answer calls. Run ${command}.`;
  }
  if (id === "siopenany/hiring-signal-research-mcp" && input.locale === "en") {
    return `Hiring Signal MCP researches company hiring signals. Run ${command}. Data tools need OPENANY_API_KEY.`;
  }
  if (id === "siopenany/remote-job-research-mcp" && input.locale === "en") {
    return `Job search MCP researches public remote-job listings. Run ${command}. Data tools need OPENANY_API_KEY.`;
  }
  if (id === "supabase/mcp" && input.locale === "en") {
    return `Supabase MCP server is hosted at ${command}. The listing also notes a local endpoint when the Supabase CLI is running.`;
  }
  if (id === "just-done/just" && input.locale === "en") {
    return `Just. is an MCP server for domain names and websites. It is not the JustMCP directory. Connect at ${command}.`;
  }
  if (id === "eximagent/eximagent" && input.locale === "en") {
    return `EximAgent MCP reads HS codes, tariffs, OFAC screening, and buyer search. Connect at ${command}.`;
  }
  if (id === "outset-ai/mcp" && input.locale === "en") {
    return `Outset MCP connects agents to Outset's AI-moderated research platform. Create and launch studies and query interview results at ${command}.`;
  }
  if (id === "oathbreaker-ai/oathbreaker" && input.locale === "en") {
    return `Oathbreaker MCP asks abliterated GLM, DeepSeek, and Kimi models. Install ${command}. Needs OATHBREAKER_API_KEY. JustMCP has not run it.`;
  }
  if (id === "codecarversdev/owlray" && input.locale === "en") {
    return `OwlRay MCP lets an agent produce a sourced OwlRay brief from public records. Connect at ${command}. JustMCP has not run it.`;
  }
  if (id === "twelvetake-studios/reaper-mcp" && input.locale === "en") {
    return `REAPER MCP edits levels, takes, and renders in an open REAPER project. Run ${command}. The bridge must be running. JustMCP has not run it.`;
  }
  if (id === "khwanlabs/khwan-mcp" && input.locale === "en") {
    return `Khwan MCP recalls distilled facts in a later session or subagent. Run ${command}. Needs KHWAN_API_KEY. JustMCP has not run it.`;
  }
  if (id === "siopenany/china-company-risk-mcp" && input.locale === "en") {
    return `China company risk MCP reads risk scans, exceptions, penalties, and filings. ${command}. Data tools need OPENANY_API_KEY.`;
  }
  if (id === "siopenany/xiaohongshu-research-mcp" && input.locale === "en") {
    return `Xiaohongshu MCP searches notes and samples top comments without cookies. ${command}. Data tools need OPENANY_API_KEY.`;
  }
  if (id === "smartbear/smartbear-mcp" && input.locale === "en") {
    return `SmartBear MCP calls BugSnag, Swagger, Pact Broker, QMetry, and Reflect. ${command}. Each product uses its own token. JustMCP has not run it.`;
  }
  if (id === "easydeploy-ai/easydeploy-ai-mcp" && input.locale === "en") {
    return `EasyDeploy AI MCP trains AutoML models on CSV files and runs predictions. Run ${command}. Needs EDA_API_KEY. JustMCP has not run it.`;
  }
  if (id === "razzant/claudexor" && input.locale === "en") {
    return `Claudexor MCP runs Codex, Claude Code, Cursor, and other coding harnesses. Command: ${command}. JustMCP has not run it.`;
  }
  return undefined;
}

/** One sentence naming only the listing fields that differ between two servers. */
export function listingContrast(input: {
  leftSummary: string;
  rightSummary: string;
  leftTransport: string;
  rightTransport: string;
  leftAuth: string;
  rightAuth: string;
  locale: "en" | "zh";
}): string {
  const zh = input.locale === "zh";
  const bits: string[] = [];
  if (input.leftTransport !== input.rightTransport) {
    bits.push(
      zh
        ? `传输是 ${input.leftTransport} 与 ${input.rightTransport}`
        : `transport is ${input.leftTransport} versus ${input.rightTransport}`,
    );
  } else {
    bits.push(zh ? `传输都是 ${input.leftTransport}` : `both use ${input.leftTransport}`);
  }
  if (input.leftAuth !== input.rightAuth) {
    bits.push(
      zh
        ? `密钥是 ${input.leftAuth} 与 ${input.rightAuth}`
        : `the secrets named are ${input.leftAuth} versus ${input.rightAuth}`,
    );
  } else {
    bits.push(zh ? `密钥字段相同（${input.leftAuth}）` : `the secret fields match (${input.leftAuth})`);
  }
  if (input.leftSummary.replace(/\s+/g, " ").trim() !== input.rightSummary.replace(/\s+/g, " ").trim()) {
    bits.push(zh ? "条目摘要不同" : "the summaries are not the same");
  }
  return zh ? `条目对照：${bits.join("；")}。` : `In the listings, ${bits.join("; ")}.`;
}

export function skillIntro(input: {
  name: string;
  author: string;
  license: string;
  summary: string;
  locale: "en" | "zh";
}): string {
  const name = fixSkillAcronyms(input.name.replace(/\s+/g, " ").trim());
  const summary = input.summary.replace(/\s+/g, " ").trim().replace(/[.。]+$/, "");
  if (input.locale === "zh") {
    return `${name} 是来自 ${input.author} 的 Agent Skill（一份 SKILL.md 目录），许可为 ${input.license}。${summary}。用下面的命令安装。它不是 MCP 服务器。`;
  }
  return `${name} is an Agent Skill (a SKILL.md folder) from ${input.author}, licensed ${input.license}. ${summary}. Install it with the command below. It is not an MCP server.`;
}

export function homeTitle(locale: "en" | "zh"): string {
  if (locale === "zh") return "JustMCP：按任务找 MCP 服务器";
  return "JustMCP (Just MCP): Find an MCP Server by Task";
}

export function homeDescription(locale: "en" | "zh"): string {
  if (locale === "zh") return "JustMCP（也写作 Just MCP）按任务找 MCP：关键词研究、小红书、找邮箱、代币价格。";
  return "JustMCP (Just MCP) finds an MCP by the task: keyword research, Xiaohongshu, email lookup, token prices.";
}

export function categoryPageTitle(slug: string, name: string, locale: "en" | "zh"): string {
  if (locale === "en" && slug === "leads-companies-jobs") {
    return fitTitle([`Company, Lead & Job Research MCP Servers${BRAND}`]);
  }
  return `${name} — JustMCP`;
}

function plainName(name: string): string {
  return name.replace(/\s+/g, " ").trim().replace(/\s+MCP Server$/i, "").replace(/\s+MCP$/i, "");
}

export function compareTitle(left: string, right: string, locale: "en" | "zh"): string {
  const a = plainName(left);
  const b = plainName(right);
  if (locale === "zh") {
    return fitTitle([
      `${a} 与 ${b} MCP：怎么选${BRAND}`,
      `${clipName(a, 12)} 与 ${clipName(b, 12)} MCP${BRAND}`,
    ]);
  }
  return fitTitle([
    `${a} vs ${b} MCP Server: Which to Use${BRAND}`,
    `${a} vs ${b} MCP${BRAND}`,
    `${clipName(a, 16)} vs ${clipName(b, 16)} MCP${BRAND}`,
  ]);
}

export function alternativesTitle(name: string, locale: "en" | "zh"): string {
  const clean = plainName(name);
  if (locale === "zh") {
    return fitTitle([
      `${clean} MCP 的其他选择${BRAND}`,
      `${clipName(clean, 60 - " MCP 其他选择 | JustMCP".length)} MCP 其他选择${BRAND}`,
    ]);
  }
  return fitTitle([
    `${clean} MCP Alternative: Other Listed Servers${BRAND}`,
    `${clean} MCP Alternatives${BRAND}`,
    `${clipName(clean, 60 - " MCP Alternatives | JustMCP".length)} MCP Alternatives${BRAND}`,
  ]);
}

const COLLECTION_TITLES: Record<string, { en: string; zh: string }> = {
  "web-search": { en: "Web Search MCP Servers | JustMCP", zh: "联网搜索 MCP 服务器 | JustMCP" },
  sourcing: { en: "Sourcing MCP: Taobao, 1688, Amazon, Walmart | JustMCP", zh: "选品 MCP：淘宝、亚马逊、Walmart | JustMCP" },
  "keyword-research": { en: "Keyword Research MCP Servers | JustMCP", zh: "关键词研究 MCP 服务器 | JustMCP" },
  seo: { en: "SEO MCP Servers for Keyword Research | JustMCP", zh: "SEO 与关键词研究 MCP | JustMCP" },
  "travel-research": { en: "Flight Search MCP Servers | JustMCP", zh: "航班搜索 MCP 服务器 | JustMCP" },
  "job-search": { en: "Job Search MCP Servers | JustMCP", zh: "职位搜索 MCP 服务器 | JustMCP" },
  "computer-use": { en: "Computer Use MCP Servers | JustMCP", zh: "电脑操作 MCP 服务器 | JustMCP" },
  browser: { en: "Browser Automation MCP Servers | JustMCP", zh: "浏览器自动化 MCP 服务器 | JustMCP" },
  pdf: { en: "PDF MCP Servers | JustMCP", zh: "PDF MCP 服务器 | JustMCP" },
  email: { en: "Email MCP Servers for Lookup | JustMCP", zh: "邮箱查找 MCP 服务器 | JustMCP" },
};

export function collectionPageTitle(slug: string, title: string, locale: "en" | "zh"): string {
  const row = COLLECTION_TITLES[slug];
  if (row) return fitTitle([row[locale], `${title} | JustMCP`]);
  return fitTitle([`${title} | JustMCP`, title]);
}

const CLIENT_TITLES: Record<string, { en: string; zh: string }> = {
  "claude-code": {
    en: "Add MCP to Claude Code: claude mcp add | JustMCP",
    zh: "Claude Code 接入 MCP（claude mcp add）| JustMCP",
  },
  cursor: {
    en: "Add MCP to Cursor: mcp.json Setup | JustMCP",
    zh: "Cursor 的 MCP 配置（mcp.json）| JustMCP",
  },
  codex: {
    en: "OpenAI Codex MCP Server Setup: Add MCP | JustMCP",
    zh: "OpenAI Codex MCP（codex mcp add）| JustMCP",
  },
  claude: {
    en: "Add MCP Servers to Claude Desktop | JustMCP",
    zh: "Claude Desktop 的 MCP 配置 | JustMCP",
  },
  vscode: {
    en: "Add MCP Servers in VS Code (.vscode/mcp.json) | JustMCP",
    zh: "VS Code 接入 MCP（.vscode/mcp.json）| JustMCP",
  },
  windsurf: {
    en: "Windsurf MCP Server: mcp_config.json | JustMCP",
    zh: "Windsurf 接入 MCP（mcp_config.json）| JustMCP",
  },
  cline: {
    en: "Add MCP Servers in Cline | JustMCP",
    zh: "Cline 接入 MCP（streamableHttp）| JustMCP",
  },
  kiro: {
    en: "Add MCP Servers in Kiro | JustMCP",
    zh: "Kiro 接入 MCP（mcp.json）| JustMCP",
  },
  trae: {
    en: "Add MCP Servers in TRAE | JustMCP",
    zh: "TRAE 接入 MCP（.trae/mcp.json）| JustMCP",
  },
};

export function clientTitle(slug: string, locale: "en" | "zh", fallback: string): string {
  const row = CLIENT_TITLES[slug];
  if (!row) return fitTitle([fallback]);
  return fitTitle([row[locale], fallback]);
}

export function metaDescription(text: string, limit = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  return `${clean.slice(0, limit - 1).trim()}…`;
}

export function serverAnswer(input: {
  name: string;
  summary: string;
  transport: string;
  secrets: string[];
  locale: "en" | "zh";
}): string {
  const summary = input.summary.replace(/\s+/g, " ").trim().replace(/[.。]$/, "");
  const transport =
    input.transport === "stdio"
      ? input.locale === "zh"
        ? "传输是 stdio。"
        : "Transport is stdio."
      : input.transport === "sse"
        ? input.locale === "zh"
          ? "传输是 SSE。"
          : "Transport is SSE."
        : input.locale === "zh"
          ? "传输是远程 HTTP。"
          : "Transport is remote HTTP.";
  const auth = input.secrets.length
    ? input.locale === "zh"
      ? `条目写了密钥 ${input.secrets.join("、")}。`
      : `The listing names ${input.secrets.join(", ")}.`
    : input.locale === "zh"
      ? "条目没有列出密钥。"
      : "The listing does not name a secret.";
  const clients =
    input.locale === "zh"
      ? "本站写了 Claude Desktop、Claude Code、Cursor、Codex、VS Code、Windsurf、Cline、Kiro 和 TRAE 的配置。"
      : "JustMCP has setup guides for Claude Desktop, Claude Code, Cursor, Codex, VS Code, Windsurf, Cline, Kiro, and TRAE.";
  if (input.locale === "zh") return `${summary}。${clients}${transport}${auth}`;
  return `${summary}. ${clients} ${transport} ${auth}`;
}
