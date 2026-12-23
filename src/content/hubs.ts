/**
 * First batch of entity hubs. Membership is explicit or by GitHub org.
 * A hub is indexed only when it has at least three listings and a written intro.
 * Thinner hubs stay noindex and out of the sitemaps.
 */

export interface ServiceServerRef {
  id: string;
  /** official: the vendor's server, as the listing describes it. vendor: published by the vendor, with a caveat in the listing. */
  role: "official" | "vendor" | "community";
}

export interface HubFaq {
  q: string;
  a: string;
}

export interface ServiceHubDef {
  slug: string;
  name: string;
  name_zh: string;
  lede_en: string;
  lede_zh: string;
  servers: ServiceServerRef[];
  skillSlugs?: string[];
  /** Every skill whose repository is under this GitHub org. */
  skillOrgs?: string[];
  /** Author hub to cross-link, when this batch has one. */
  authorSlug?: string;
  faqs_en?: HubFaq[];
  faqs_zh?: HubFaq[];
}

export interface AuthorHubDef {
  slug: string;
  name: string;
  name_zh: string;
  lede_en: string;
  lede_zh: string;
  /** GitHub orgs. A listing belongs here when its repository is under one of these orgs. */
  orgs: string[];
  /** Service hub to cross-link, when this batch has one. */
  serviceSlug?: string;
}

export const SERVICE_HUBS: ServiceHubDef[] = [
  {
    slug: "stackoverflow",
    name: "Stack Overflow",
    name_zh: "Stack Overflow",
    lede_en:
      "The listed Stack Overflow server is OpenAny's stackoverflow-question-research-mcp. It searches questions by tag and returns a source-linked reading list. The npm package is @openanysi/stackoverflow-question-research-mcp. The listing says data tools need OPENANY_API_KEY, and the tools that show the schema, load a workflow guide, or search capabilities do not. It is not published by Stack Overflow. The official Stack Overflow MCP is at https://mcp.stackoverflow.com.",
    lede_zh:
      "目录里这条 Stack Overflow 服务器是 OpenAny 的 stackoverflow-question-research-mcp，按标签搜索问题，并整理带来源的阅读列表。npm 包是 @openanysi/stackoverflow-question-research-mcp。条目写明数据工具需要 OPENANY_API_KEY，查看参数、任务指南和能力搜索不需要。它不是 Stack Overflow 发布的。Stack Overflow 官方 MCP 在 https://mcp.stackoverflow.com。",
    servers: [{ id: "siopenany/stackoverflow-question-research-mcp", role: "community" }],
    authorSlug: "siopenany",
    faqs_en: [
      {
        q: "Does the catalog list an MCP server published by Stack Overflow?",
        a: "No. The listing is OpenAny's stackoverflow-question-research-mcp, package @openanysi/stackoverflow-question-research-mcp. It searches questions by tag. It is not published by Stack Overflow. The official Stack Overflow MCP is at https://mcp.stackoverflow.com.",
      },
    ],
    faqs_zh: [
      {
        q: "目录里有 Stack Overflow 自己发布的 MCP 服务器吗？",
        a: "没有。这一条是 OpenAny 的 stackoverflow-question-research-mcp，包名 @openanysi/stackoverflow-question-research-mcp，按标签搜索问题。它不是 Stack Overflow 发布的。官方 MCP 在 https://mcp.stackoverflow.com。",
      },
    ],
  },
  {
    slug: "stripe",
    name: "Stripe",
    name_zh: "Stripe",
    lede_en:
      "Stripe's listing points at the hosted MCP server https://mcp.stripe.com and says it uses OAuth. The repository field is https://github.com/stripe/ai. That README says the older agent toolkit packages are deprecated. The same repository publishes five Agent Skills: stripe-docs reads the docs with the Stripe CLI, stripe-best-practices plans an integration, stripe-implementation-planner picks products for a business model, stripe-apps covers Dashboard apps, and stripe-pay sends funds to a Stripe business or Profile handle.",
    lede_zh:
      "Stripe 的条目指向托管 MCP 服务器 https://mcp.stripe.com，并写明使用 OAuth。仓库字段是 https://github.com/stripe/ai。README 写明旧的 agent toolkit 包已弃用。同一仓库还有五项 Agent Skill：stripe-docs 用 Stripe CLI 查文档，stripe-best-practices 规划接入，stripe-implementation-planner 按商业模式选产品，stripe-apps 涉及 Dashboard 应用，stripe-pay 向 Stripe 商家或 Profile 转账。",
    servers: [{ id: "stripe/agent-toolkit", role: "official" }],
    skillOrgs: ["stripe"],
    faqs_en: [
      {
        q: "Where does the Stripe MCP listing point?",
        a: "https://mcp.stripe.com. The listing says the hosted server uses OAuth, and the repository is https://github.com/stripe/ai.",
      },
    ],
    faqs_zh: [
      {
        q: "Stripe MCP 条目指向哪里？",
        a: "https://mcp.stripe.com。条目写明托管服务器使用 OAuth，仓库是 https://github.com/stripe/ai。",
      },
    ],
  },
  {
    slug: "fetch",
    name: "Fetch",
    name_zh: "Fetch",
    lede_en:
      "The Fetch listing is the server in modelcontextprotocol/servers, folder src/fetch. The package is mcp-server-fetch and the command in the listing is uvx mcp-server-fetch. Its fetch tool reads one URL and returns markdown. The listing says a start_index argument continues a long page, the server follows robots.txt unless started with --ignore-robots-txt, and it refuses private addresses unless started with --allow-private-ips. It does not crawl a site. This page also lists web-content-extraction-mcp, which fetches a URL and extracts page text, and Parallel Search MCP, which searches the web and fetches a page.",
    lede_zh:
      "Fetch 条目是 modelcontextprotocol/servers 仓库里 src/fetch 的服务器。包名是 mcp-server-fetch，条目里的命令是 uvx mcp-server-fetch。fetch 工具读取一个 URL 并返回 markdown。条目写明 start_index 可以继续读长页面，默认遵守 robots.txt，除非启动时加上 --ignore-robots-txt；默认拒绝私有地址，除非加上 --allow-private-ips。它不爬整站。同页还有 web-content-extraction-mcp 和 Parallel Search MCP，它们的摘要也写了抓取 URL。",
    servers: [
      { id: "modelcontextprotocol/fetch", role: "official" },
      { id: "siopenany/web-content-extraction-mcp", role: "community" },
      { id: "parallel-web/search-mcp", role: "community" },
    ],
    faqs_en: [
      {
        q: "Is this the Fetch server from modelcontextprotocol/servers?",
        a: "Yes. The listing's repo is https://github.com/modelcontextprotocol/servers, subfolder src/fetch. The package is mcp-server-fetch and the command is uvx mcp-server-fetch.",
      },
      {
        q: "Which other listed servers fetch a URL?",
        a: "web-content-extraction-mcp fetches a URL and extracts page text. Parallel Search MCP searches the web and fetches a page. Each listing names its own install line.",
      },
    ],
    faqs_zh: [
      {
        q: "这是 modelcontextprotocol/servers 里的 Fetch 服务器吗？",
        a: "是。条目的仓库是 https://github.com/modelcontextprotocol/servers，子目录 src/fetch。包名 mcp-server-fetch，命令 uvx mcp-server-fetch。",
      },
      {
        q: "还有哪些条目会抓取 URL？",
        a: "web-content-extraction-mcp 抓取 URL 并提取页面文字。Parallel Search MCP 搜索网页并抓取页面。各自的安装行写在条目里。",
      },
    ],
  },
  {
    slug: "codex",
    name: "Codex",
    name_zh: "Codex",
    lede_en:
      "Codex is a client, and this catalog does not list an MCP server whose subject is Codex. OpenAI's migrate-to-codex skill moves instruction files, skills, and MCP config into Codex. Its install command is npx skills add https://github.com/openai/skills/tree/main/skills/.curated/migrate-to-codex. To add a server, the Codex guide on this site uses codex mcp add <name> --url <url> for a remote address and codex mcp add <name> -- <command> for local stdio. The config file documented there is ~/.codex/config.toml.",
    lede_zh:
      "Codex 是客户端。本目录没有一条以 Codex 本身为对象的 MCP 服务器。OpenAI 的 migrate-to-codex 技能把说明文件、技能和 MCP 配置迁到 Codex。安装命令是 npx skills add https://github.com/openai/skills/tree/main/skills/.curated/migrate-to-codex。添加服务器时，本站的 Codex 指南写明：远程地址用 codex mcp add <名字> --url <url>，本地 stdio 用 codex mcp add <名字> -- <命令>。那里记录的配置文件是 ~/.codex/config.toml。",
    servers: [],
    skillSlugs: ["migrate-to-codex"],
    authorSlug: "openai",
    faqs_en: [
      {
        q: "How do I add an MCP server to Codex?",
        a: "A remote address uses codex mcp add <name> --url <url>. Local stdio uses codex mcp add <name> -- <command>. The guide on this site says the default file is ~/.codex/config.toml, and codex mcp list shows what was added.",
      },
    ],
    faqs_zh: [
      {
        q: "怎么把 MCP 服务器加到 Codex？",
        a: "远程地址用 codex mcp add <名字> --url <url>。本地 stdio 用 codex mcp add <名字> -- <命令>。本站指南写明默认文件是 ~/.codex/config.toml，codex mcp list 可以查看已添加的服务器。",
      },
    ],
  },
  {
    slug: "google",
    name: "Google",
    name_zh: "Google",
    lede_en:
      "The catalog does not list an MCP server published by Google. It does list Google's agent skills from google/skills and google/agents-cli, covering gcloud, BigQuery, GKE, Cloud Run, Cloud Storage, Firebase, and the Gemini API. A separate community server from foreverworks searches and edits Gmail, Calendar, Drive, Docs, Sheets, and Slides across Google accounts. That server's package is @foreverworks/mcp-google.",
    lede_zh:
      "目录里没有 Google 自己发布的 MCP 服务器。有 Google 在 google/skills 和 google/agents-cli 发布的 Agent Skill，涵盖 gcloud、BigQuery、GKE、Cloud Run、Cloud Storage、Firebase 和 Gemini API。另有 foreverworks 的社区服务器，可在多个 Google 账号里搜索和编辑 Gmail、日历、云端硬盘、文档、表格和幻灯片。它的包名是 @foreverworks/mcp-google。",
    servers: [{ id: "foreverworks/google", role: "community" }],
    skillOrgs: ["google"],
    authorSlug: "google",
  },
  {
    slug: "cloudflare",
    name: "Cloudflare",
    name_zh: "Cloudflare",
    lede_en:
      "Cloudflare's listing points at the remote API server https://mcp.cloudflare.com/mcp. The repository is https://github.com/cloudflare/mcp, license Apache-2.0. The same org's skills repo covers Workers, Wrangler, Durable Objects, Agents SDK, Turnstile, Email, K2 logs, and Cloudflare One, including a skill for moving a Sandbox app onto the preview SDK.",
    lede_zh:
      "Cloudflare 的条目指向远程 API 服务器 https://mcp.cloudflare.com/mcp。仓库是 https://github.com/cloudflare/mcp，许可 Apache-2.0。同一组织的技能仓库涵盖 Workers、Wrangler、Durable Objects、Agents SDK、Turnstile、Email、K2 日志和 Cloudflare One，其中包括把 Sandbox 应用迁到预览 SDK 的技能。",
    servers: [{ id: "cloudflare/mcp", role: "official" }],
    skillOrgs: ["cloudflare"],
    authorSlug: "cloudflare",
  },
  {
    slug: "terraform",
    name: "Terraform",
    name_zh: "Terraform",
    lede_en:
      "HashiCorp's Terraform listing points at the hosted server https://mcp.terraform.io/mcp. The README also documents a local Docker image, hashicorp/terraform-mcp-server, for stdio clients. The license on the listing is MPL-2.0. HashiCorp's agent skills for Terraform cover provider configuration, resources, modules, policy, stacks, tests, and importing unmanaged resources. Packer image skills from the same org are on the HashiCorp author page, not here.",
    lede_zh:
      "HashiCorp 的 Terraform 条目指向托管服务器 https://mcp.terraform.io/mcp。README 还写了本地 Docker 镜像 hashicorp/terraform-mcp-server，给 stdio 客户端使用。条目上的许可是 MPL-2.0。HashiCorp 的 Terraform 技能涵盖 provider 配置、资源、模块、策略、stacks、测试，以及导入未管理的资源。同一组织的 Packer 镜像技能在 HashiCorp 作者页，不在本页。",
    servers: [{ id: "hashicorp/terraform-mcp-server", role: "official" }],
    skillSlugs: [
      "provider-configuration",
      "refactor-module",
      "terraform-policy",
      "terraform-stacks",
      "terraform-style-guide",
      "terraform-test",
      "new-terraform-provider",
      "provider-actions",
      "provider-docs",
      "provider-ephemeral-resources",
      "provider-framework-migration",
      "provider-resources",
      "provider-test-patterns",
      "run-acceptance-tests",
      "terraform-search-import",
    ],
    authorSlug: "hashicorp",
  },
  {
    slug: "expo",
    name: "Expo",
    name_zh: "Expo",
    lede_en:
      "The catalog does not list an MCP server published by Expo. It lists the skills in expo/skills: EAS Build and store submit, EAS Hosting, EAS Update, workflows, Expo Router, native modules, dev clients, and upgrades. expo-overview is the skill that points at the others. Each skill page has its own npx skills add command.",
    lede_zh:
      "目录里没有 Expo 自己发布的 MCP 服务器。有 expo/skills 里的技能：EAS 构建与商店提交、EAS Hosting、EAS Update、工作流、Expo Router、原生模块、开发客户端和升级。expo-overview 用来指向其他技能。每个技能页有自己的 npx skills add 命令。",
    servers: [],
    skillOrgs: ["expo"],
    authorSlug: "expo",
  },
  {
    slug: "vercel",
    name: "Vercel",
    name_zh: "Vercel",
    lede_en:
      "The catalog does not list an MCP server published by Vercel. vercel-labs/agent-skills includes react-best-practices for React and Next.js performance, deploy-to-vercel, vercel-cli-with-tokens, vercel-optimize, and the web interface guidelines. vercel/next.js includes skills for Cache Components, the dev loop, and slow routes. vercel-labs/agent-browser and vercel-labs/skills add agent-browser and find-skills. Install commands are on each skill page.",
    lede_zh:
      "目录里没有 Vercel 自己发布的 MCP 服务器。vercel-labs/agent-skills 包括 React 与 Next.js 性能技能 react-best-practices、deploy-to-vercel、vercel-cli-with-tokens、vercel-optimize，以及网页界面指南。vercel/next.js 包括 Cache Components、开发循环和慢路由的技能。vercel-labs/agent-browser 和 vercel-labs/skills 还有 agent-browser 与 find-skills。安装命令在每个技能页上。",
    servers: [],
    skillOrgs: ["vercel-labs", "vercel"],
    authorSlug: "vercel-labs",
  },
  {
    slug: "huggingface",
    name: "Hugging Face",
    name_zh: "Hugging Face",
    lede_en:
      "The catalog does not list an MCP server published by Hugging Face. huggingface/skills includes the Hub CLI, dataset rows, Spaces, Gradio, paper pages, Trackio, Transformers.js, TRL fine-tuning, and sentence-transformer training. hf-mem estimates whether a model fits in the GPU memory you have. Each skill page has its install command.",
    lede_zh:
      "目录里没有 Hugging Face 自己发布的 MCP 服务器。huggingface/skills 包括 Hub CLI、数据集行、Spaces、Gradio、论文页、Trackio、Transformers.js、TRL 微调和句向量训练。hf-mem 用来估计模型是否放得进现有 GPU 内存。每个技能页有安装命令。",
    servers: [],
    skillOrgs: ["huggingface"],
    authorSlug: "huggingface",
  },
  {
    slug: "grafana",
    name: "Grafana",
    name_zh: "Grafana",
    lede_en:
      "Grafana's listing runs mcp-grafana with uvx mcp-grafana against a Grafana URL. The README also documents a Docker image, and Grafana Cloud uses the instance URL. grafana/skills covers dashboards as JSON, alert rules, Loki LogQL, Tempo TraceQL, Prometheus, PromQL, OpenTelemetry, and k6 load tests including browser journeys.",
    lede_zh:
      "Grafana 的条目用 uvx mcp-grafana 对着 Grafana 的 URL 运行 mcp-grafana。README 还写了 Docker 镜像，Grafana Cloud 使用实例 URL。grafana/skills 涵盖用 JSON 做仪表盘、告警规则、Loki 的 LogQL、Tempo 的 TraceQL、Prometheus、PromQL、OpenTelemetry，以及包含浏览器路径的 k6 压测。",
    servers: [{ id: "grafana/mcp-grafana", role: "official" }],
    skillOrgs: ["grafana"],
  },
  {
    slug: "github",
    name: "GitHub",
    name_zh: "GitHub",
    lede_en:
      "GitHub's listing points at the hosted MCP server https://api.githubcopilot.com/mcp/. The repository is https://github.com/github/github-mcp-server. The listing says a local Docker image is also published for clients that cannot open a remote server. OpenAny's github-repository-research-mcp reads public repository metadata, a dated trending sample, and a known user's public repositories. Separate skills inspect failing GitHub Actions checks, reply to review comments, add a linked issue to a pull request, and review workflow files.",
    lede_zh:
      "GitHub 的条目指向托管 MCP 服务器 https://api.githubcopilot.com/mcp/。仓库是 https://github.com/github/github-mcp-server。条目写明无法打开远程服务器的客户端还可以用本地 Docker 镜像。OpenAny 的 github-repository-research-mcp 读取公开仓库信息、带日期的趋势样本，以及已知用户的公开仓库。另有技能用于查看失败的 GitHub Actions 检查、回复评审评论、在拉取请求描述里补上关联 issue，以及审查工作流文件。",
    servers: [
      { id: "github/github-mcp-server", role: "official" },
      { id: "siopenany/github-repository-research-mcp", role: "community" },
    ],
    skillSlugs: ["gh-fix-ci", "gh-address-comments", "pr-link-issue", "gha-security-review", "ci-cd-security", "yeet"],
  },
  {
    slug: "notion",
    name: "Notion",
    name_zh: "Notion",
    lede_en:
      "makenotion/notion-mcp-server is published by Notion. The listing says Notion's hosted MCP server is the one they support, and that this repository is a separate self-hosted server they no longer maintain. The package is still @notionhq/notion-mcp-server and the local setup reads NOTION_TOKEN. foreverworks/notion is a community server, package @foreverworks/mcp-notion, for searching and editing workspaces with pages as Markdown. OpenAI's four Notion skills turn notes into a page, a meeting brief, a research doc, or tasks from a spec.",
    lede_zh:
      "makenotion/notion-mcp-server 由 Notion 发布。条目写明 Notion 支持的是他们的托管 MCP 服务器，这个仓库是另一套他们不再维护的自托管服务器。包名仍是 @notionhq/notion-mcp-server，本地配置读取 NOTION_TOKEN。foreverworks/notion 是社区服务器，包名 @foreverworks/mcp-notion，用 Markdown 页面搜索和编辑工作区。OpenAI 的四项 Notion 技能把笔记整理成页面、会议简报、调研文档，或从规格拆出任务。",
    servers: [
      { id: "makenotion/notion-mcp-server", role: "vendor" },
      { id: "foreverworks/notion", role: "community" },
    ],
    skillSlugs: [
      "notion-knowledge-capture",
      "notion-meeting-intelligence",
      "notion-research-documentation",
      "notion-spec-to-implementation",
    ],
    faqs_en: [
      {
        q: "Is makenotion/notion-mcp-server the hosted Notion MCP?",
        a: "The listing says no. Notion's hosted server is the one they support. This repository is a self-hosted server they no longer maintain. The package is @notionhq/notion-mcp-server and it reads NOTION_TOKEN.",
      },
    ],
    faqs_zh: [
      {
        q: "makenotion/notion-mcp-server 是 Notion 的托管 MCP 吗？",
        a: "条目写明不是。Notion 支持的是托管服务器。这个仓库是他们不再维护的自托管服务器。包名是 @notionhq/notion-mcp-server，读取 NOTION_TOKEN。",
      },
    ],
  },
  {
    slug: "postgres",
    name: "Postgres",
    name_zh: "Postgres",
    lede_en:
      "The reference package @modelcontextprotocol/server-postgres is archived and is not listed. crystaldba/postgres-mcp inspects schemas, runs SQL, and reviews query plans with uvx postgres-mcp. Kaiva's server is a read-only replacement, npx -y @kaiva/postgres-mcp. Hovecapital's server is also read-only, npx -y @hovecapital/read-only-postgres-mcp-server. DBHub, npx -y @bytebase/dbhub@latest, queries PostgreSQL, MySQL, SQLite, and other databases in one process. Twinning, npx -y @cmdrvl/twinning-mcp, works with a declared subset of Postgres and a REST spec.",
    lede_zh:
      "参考包 @modelcontextprotocol/server-postgres 已归档，目录里没有这一条。crystaldba/postgres-mcp 用 uvx postgres-mcp 查看结构、运行 SQL 并审查查询计划。Kaiva 的服务器是只读替代，命令 npx -y @kaiva/postgres-mcp。Hovecapital 的服务器也是只读，命令 npx -y @hovecapital/read-only-postgres-mcp-server。DBHub 的命令是 npx -y @bytebase/dbhub@latest，一个进程查询 PostgreSQL、MySQL、SQLite 和其他数据库。Twinning 的命令是 npx -y @cmdrvl/twinning-mcp，处理声明过的 Postgres 子集和 REST 规格。",
    servers: [
      { id: "crystaldba/postgres-mcp", role: "community" },
      { id: "ai-kaiva/postgres", role: "community" },
      { id: "hovecapital/read-only-local-postgres-mcp-server", role: "community" },
      { id: "bytebase/dbhub", role: "community" },
      { id: "cmdrvl/twinning", role: "community" },
    ],
    faqs_en: [
      {
        q: "Where is the official Postgres MCP?",
        a: "The reference package @modelcontextprotocol/server-postgres is archived and is not in this catalog. The servers on this page are the Postgres listings that are.",
      },
    ],
    faqs_zh: [
      {
        q: "官方的 Postgres MCP 在哪里？",
        a: "参考包 @modelcontextprotocol/server-postgres 已归档，不在本目录。本页列出的是目录里现有的 Postgres 条目。",
      },
    ],
  },
  {
    slug: "playwright",
    name: "Playwright",
    name_zh: "Playwright",
    lede_en:
      "Microsoft's Playwright MCP listing starts a local browser with npx -y @playwright/mcp@latest and does not name an API key. The listing says the client drives the browser through accessibility snapshots. Documented tool names include browser_navigate, browser_snapshot, browser_click, and browser_type. Skills from microsoft/playwright cover the CLI, component tests, and traces. openai/skills adds a Playwright CLI skill and a persistent repl. Anthropic's webapp-testing skill exercises a local app with Playwright.",
    lede_zh:
      "Microsoft 的 Playwright MCP 条目用 npx -y @playwright/mcp@latest 启动本机浏览器，没有列出 API Key。条目写明客户端通过无障碍快照操作浏览器。文档里的工具名包括 browser_navigate、browser_snapshot、browser_click 和 browser_type。microsoft/playwright 的技能涵盖 CLI、组件测试和 trace。openai/skills 还有 Playwright CLI 和持久 repl。Anthropic 的 webapp-testing 用 Playwright 操作本地应用。",
    servers: [{ id: "microsoft/playwright-mcp", role: "official" }],
    skillSlugs: [
      "playwright-cli",
      "playwright-component-testing",
      "playwright-trace",
      "playwright",
      "playwright-interactive",
      "webapp-testing",
    ],
  },
  {
    slug: "supabase",
    name: "Supabase",
    name_zh: "Supabase",
    lede_en:
      "Supabase MCP is the hosted server at https://mcp.supabase.com/mcp. The listing says a local endpoint is also available when the Supabase CLI is already running. The same vendor publishes Agent Skills: supabase covers the product, and supabase-postgres-best-practices covers schema, migrations, RLS, indexes, and query performance. Those skills are not the MCP server.",
    lede_zh:
      "Supabase MCP 是托管服务器 https://mcp.supabase.com/mcp。条目写明，Supabase CLI 已在运行时还有本地地址。同一厂商还发布了 Agent Skill：supabase 覆盖产品本身，supabase-postgres-best-practices 覆盖表结构、迁移、RLS、索引和查询性能。这些技能不是 MCP 服务器。",
    servers: [{ id: "supabase/mcp", role: "official" }],
    skillSlugs: ["supabase", "supabase-postgres-best-practices"],
    faqs_en: [
      {
        q: "Where does the Supabase MCP listing point?",
        a: "https://mcp.supabase.com/mcp. The listing says the README also documents a local endpoint when the Supabase CLI is already running.",
      },
      {
        q: "Is the Postgres practices skill a Supabase MCP server?",
        a: "No. supabase-postgres-best-practices is a SKILL.md. The hosted MCP server is the supabase/mcp listing.",
      },
    ],
    faqs_zh: [
      {
        q: "Supabase MCP 条目指向哪里？",
        a: "https://mcp.supabase.com/mcp。条目写明 README 还记录了 Supabase CLI 已在运行时的本地地址。",
      },
      {
        q: "Postgres 实践技能是 Supabase MCP 服务器吗？",
        a: "不是。supabase-postgres-best-practices 是一份 SKILL.md。托管 MCP 服务器是 supabase/mcp 这一条。",
      },
    ],
  },
];

export const AUTHOR_HUBS: AuthorHubDef[] = [
  {
    slug: "siopenany",
    name: "OpenAny",
    name_zh: "OpenAny",
    lede_en:
      "OpenAny publishes these research MCP servers from https://github.com/siopenany/just-mcps. Each package is aimed at one public source. Two examples are Stack Overflow question search (@openanysi/stackoverflow-question-research-mcp) and GitHub repository research. On these listings, data tools need OPENANY_API_KEY. The tools that show the schema, load a workflow guide, or search capabilities do not.",
    lede_zh:
      "OpenAny 在 https://github.com/siopenany/just-mcps 发布这些研究用 MCP 服务器。每个包针对一种公开来源。两个例子是 Stack Overflow 问题搜索（@openanysi/stackoverflow-question-research-mcp）和 GitHub 仓库研究。这些条目上，数据工具需要 OPENANY_API_KEY。查看参数、任务指南和能力搜索不需要。",
    orgs: ["siopenany"],
  },
  {
    slug: "google",
    name: "Google",
    name_zh: "Google",
    lede_en:
      "Skills published from google/skills and google/agents-cli. They cover gcloud, IAM, BigQuery, GKE, Cloud Run, Cloud Storage, Firebase, Spanner, and the Gemini API, plus a skill that deploys an agent with agents-cli. This page is what that org published. Community servers that talk to Google products are not included.",
    lede_zh:
      "来自 google/skills 和 google/agents-cli 的技能。涵盖 gcloud、IAM、BigQuery、GKE、Cloud Run、Cloud Storage、Firebase、Spanner 和 Gemini API，以及用 agents-cli 部署 agent 的技能。本页只列这个组织发布的内容，不包括连接 Google 产品的社区服务器。",
    orgs: ["google"],
    serviceSlug: "google",
  },
  {
    slug: "anthropics",
    name: "Anthropic",
    name_zh: "Anthropic",
    lede_en:
      "Skills from anthropics/skills and anthropics/claude-plugins-official. The set includes docx, pdf, pptx, and xlsx, the Claude API lookup, and skills for building an MCP server, an MCP app UI, and an MCPB package. Other files cover hooks, plugins, and Claude Code session notes.",
    lede_zh:
      "来自 anthropics/skills 和 anthropics/claude-plugins-official 的技能。其中包括 docx、pdf、pptx、xlsx、Claude API 查询，以及构建 MCP 服务器、MCP 应用界面和 MCPB 包的技能。其余文件涉及 hooks、插件和 Claude Code 会话记录。",
    orgs: ["anthropics"],
  },
  {
    slug: "getsentry",
    name: "Sentry",
    name_zh: "Sentry",
    lede_en:
      "Skills from getsentry/skills. The catalog's author field is getsentry on most of them and Sentry on the rest. They cover commit messages, pull request text, review loops, Django access checks, Django query cost, GitHub Actions abuse, and writing or scanning a SKILL.md. The Sentry-named files include the blog voice, brand copy, and triaging JavaScript issues.",
    lede_zh:
      "来自 getsentry/skills 的技能。目录里的作者字段多数是 getsentry，其余是 Sentry。内容涵盖提交说明、拉取请求文本、评审循环、Django 访问检查、Django 查询成本、GitHub Actions 滥用，以及编写或扫描 SKILL.md。署名 Sentry 的文件包括博客语气、品牌文案，以及分流 JavaScript 问题。",
    orgs: ["getsentry"],
  },
  {
    slug: "openai",
    name: "OpenAI",
    name_zh: "OpenAI",
    lede_en:
      "Skills from openai/skills. openai-docs looks up how to call an OpenAI product. speech generates narration. migrate-to-codex moves instruction files, skills, and MCP config into Codex. The same repo also has skills for GitHub checks, Notion pages, Sentry issues, Playwright, and deploying to Vercel, Netlify, Cloudflare, or Render.",
    lede_zh:
      "来自 openai/skills 的技能。openai-docs 查询如何调用 OpenAI 的产品。speech 生成旁白。migrate-to-codex 把说明文件、技能和 MCP 配置迁到 Codex。同一仓库还有 GitHub 检查、Notion 页面、Sentry 问题、Playwright，以及部署到 Vercel、Netlify、Cloudflare 或 Render 的技能。",
    orgs: ["openai"],
  },
  {
    slug: "mattpocock",
    name: "mattpocock",
    name_zh: "mattpocock",
    lede_en:
      "Engineering skills from mattpocock/skills. to-spec turns the conversation into a spec, to-tickets splits a plan into tickets, tdd writes the test first, and triage sorts an issue into a brief. setup-matt-pocock-skills sets up issue tracking and domain docs before the other skills.",
    lede_zh:
      "来自 mattpocock/skills 的工程技能。to-spec 把对话写成规格，to-tickets 把计划拆成工单，tdd 先写测试，triage 把问题整理成可执行的简报。setup-matt-pocock-skills 在其他技能之前先建好问题跟踪和领域文档。",
    orgs: ["mattpocock"],
  },
  {
    slug: "cloudflare",
    name: "Cloudflare",
    name_zh: "Cloudflare",
    lede_en:
      "Cloudflare publishes the remote API server at https://mcp.cloudflare.com/mcp from github.com/cloudflare/mcp, and the skills in cloudflare/skills. Those skills cover Workers, Wrangler, Durable Objects, the Agents SDK, Turnstile, and Cloudflare One. This page is that org's listings. It does not add community servers that merely mention Cloudflare.",
    lede_zh:
      "Cloudflare 在 github.com/cloudflare/mcp 发布远程 API 服务器 https://mcp.cloudflare.com/mcp，并在 cloudflare/skills 发布技能。技能涵盖 Workers、Wrangler、Durable Objects、Agents SDK、Turnstile 和 Cloudflare One。本页是这个组织的条目，不加入只是提到 Cloudflare 的社区服务器。",
    orgs: ["cloudflare"],
    serviceSlug: "cloudflare",
  },
  {
    slug: "addyosmani",
    name: "addyosmani",
    name_zh: "addyosmani",
    lede_en:
      "Practice skills from addyosmani/agent-skills. They cover accessibility against WCAG 2.2 AA, test-driven development, API boundaries, debugging, CI checks, and a launch pass. using-agent-skills is the file that picks which of the others applies.",
    lede_zh:
      "来自 addyosmani/agent-skills 的实践技能。涵盖对照 WCAG 2.2 AA 的无障碍、测试驱动开发、API 边界、调试、CI 检查和上线前核对。using-agent-skills 用来选择该用其中哪一项。",
    orgs: ["addyosmani"],
  },
  {
    slug: "sprites-ai",
    name: "Sprites",
    name_zh: "Sprites",
    lede_en:
      "Hosted MCP servers from sprites-ai for ads, analytics, CRM, and CMS tools. The repositories include google-ads, meta-ads, shopify, hubspot, salesforce, and search-console. The Meta Ads and Shopify listings say changes wait for approval.",
    lede_zh:
      "sprites-ai 发布的托管 MCP 服务器，面向广告、分析、CRM 和 CMS。仓库包括 google-ads、meta-ads、shopify、hubspot、salesforce 和 search-console。Meta Ads 和 Shopify 的条目写明修改需要先批准。",
    orgs: ["sprites-ai"],
  },
  {
    slug: "hashicorp",
    name: "HashiCorp",
    name_zh: "HashiCorp",
    lede_en:
      "HashiCorp publishes the Terraform MCP server at https://mcp.terraform.io/mcp and the skills in hashicorp/agent-skills. The skills cover Terraform providers, modules, policy, stacks, and tests, plus Packer builds for AWS, Azure, Windows, and the HCP Packer registry.",
    lede_zh:
      "HashiCorp 发布 Terraform MCP 服务器 https://mcp.terraform.io/mcp，以及 hashicorp/agent-skills 里的技能。技能涵盖 Terraform provider、模块、策略、stacks 和测试，以及面向 AWS、Azure、Windows 和 HCP Packer 注册表的 Packer 构建。",
    orgs: ["hashicorp"],
    serviceSlug: "terraform",
  },
  {
    slug: "expo",
    name: "Expo",
    name_zh: "Expo",
    lede_en:
      "Skills from expo/skills for EAS Build, store submit, EAS Hosting, EAS Update, workflow YAML, Expo Router, native modules, and SDK upgrades. There is no Expo MCP server in this org's listings.",
    lede_zh:
      "来自 expo/skills 的技能，涵盖 EAS 构建、商店提交、EAS Hosting、EAS Update、工作流 YAML、Expo Router、原生模块和 SDK 升级。这个组织的条目里没有 Expo MCP 服务器。",
    orgs: ["expo"],
    serviceSlug: "expo",
  },
  {
    slug: "obra",
    name: "obra",
    name_zh: "obra",
    lede_en:
      "Skills from obra/superpowers. systematic-debugging looks for a cause before changing code, test-driven-development writes a failing test first, and using-git-worktrees does the work in a separate worktree. writing-plans and executing-plans are the pair for a written plan. using-superpowers decides which of the others applies.",
    lede_zh:
      "来自 obra/superpowers 的技能。systematic-debugging 在改代码之前先找原因，test-driven-development 先写失败的测试，using-git-worktrees 在单独的 worktree 里工作。writing-plans 和 executing-plans 是成对的书面计划。using-superpowers 决定该用其中哪一项。",
    orgs: ["obra"],
  },
  {
    slug: "lead788",
    name: "APICK",
    name_zh: "APICK",
    lede_en:
      "APICK MCP servers from lead788/apick-mcp and lead788/apick-mcp-servers. They cover YouTube search, channel metadata, subtitles, and thumbnails; web pages as Markdown; Google keyword search; and product lookup for Amazon and Coupang.",
    lede_zh:
      "来自 lead788/apick-mcp 和 lead788/apick-mcp-servers 的 APICK MCP 服务器。涵盖 YouTube 搜索、频道信息、字幕和缩略图；把网页转成 Markdown；Google 关键词搜索；以及 Amazon 和 Coupang 的商品查询。",
    orgs: ["lead788"],
  },
  {
    slug: "huggingface",
    name: "Hugging Face",
    name_zh: "Hugging Face",
    lede_en:
      "Skills from huggingface/skills for the Hub CLI, dataset rows, Spaces, Gradio, papers, and training jobs such as TRL and sentence-transformers. There is no Hugging Face MCP server in this org's listings.",
    lede_zh:
      "来自 huggingface/skills 的技能，涵盖 Hub CLI、数据集行、Spaces、Gradio、论文，以及 TRL 和句向量等训练任务。这个组织的条目里没有 Hugging Face MCP 服务器。",
    orgs: ["huggingface"],
    serviceSlug: "huggingface",
  },
  {
    slug: "dinglebear-ai",
    name: "dinglebear-ai",
    name_zh: "dinglebear-ai",
    lede_en:
      "Homelab MCP servers from dinglebear-ai. The set includes UniFi (runifi), Unraid, Tailscale (rtailscale), Docker and Compose (rarcane and synapse), Gotify notifications, and a media fleet across Sonarr, Radarr, and Plex (yarr).",
    lede_zh:
      "dinglebear-ai 的 homelab MCP 服务器。其中包括 UniFi（runifi）、Unraid、Tailscale（rtailscale）、Docker 与 Compose（rarcane 和 synapse）、Gotify 通知，以及覆盖 Sonarr、Radarr 和 Plex 的媒体服务（yarr）。",
    orgs: ["dinglebear-ai"],
  },
  {
    slug: "vercel-labs",
    name: "Vercel Labs",
    name_zh: "Vercel Labs",
    lede_en:
      "Skills whose repository is under vercel-labs. react-best-practices applies Vercel's React and Next.js performance guidelines. deploy-to-vercel, vercel-cli-with-tokens, and vercel-optimize are in vercel-labs/agent-skills. agent-browser is in vercel-labs/agent-browser, and find-skills is in vercel-labs/skills. Next.js skills that live in vercel/next.js are on the Vercel service page, not in this org.",
    lede_zh:
      "仓库位于 vercel-labs 下的技能。react-best-practices 采用 Vercel 的 React 与 Next.js 性能指南。deploy-to-vercel、vercel-cli-with-tokens 和 vercel-optimize 在 vercel-labs/agent-skills。agent-browser 在 vercel-labs/agent-browser，find-skills 在 vercel-labs/skills。放在 vercel/next.js 里的 Next.js 技能在 Vercel 服务页，不属于这个组织。",
    orgs: ["vercel-labs"],
    serviceSlug: "vercel",
  },
];
