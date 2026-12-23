import importedServers from "../data/imported-servers.json" with { type: "json" };
import { collectionText, fitsCollection } from "../../scripts/lib/collection-fit.mjs";
import { allListings } from "../lib/load.ts";
import { intentCollections } from "./intent-pages.ts";

export interface CollectionMember {
  id: string;
  note_en: string;
  note_zh: string;
  fit_en: string;
  fit_zh: string;
  /** Read-only or posting, copied from the README or listing. */
  posts_en?: string;
  posts_zh?: string;
  access_en?: string;
  access_zh?: string;
  risk_en?: string;
  risk_zh?: string;
  /** Default-branch commit date checked on the collection's updated day. */
  commit?: string;
  install_en?: string;
  install_zh?: string;
}

export interface LeadLink {
  href: string;
  label_en: string;
  label_zh: string;
}

export interface CollectionDef {
  slug: string;
  /** False keeps the page reachable and out of the sitemap. Omitted means indexable when it has three members. */
  indexable?: boolean;
  title_en: string;
  title_zh: string;
  lede_en: string;
  lede_zh: string;
  /** Short homepage card text. Collection pages keep lede_en / lede_zh. */
  card_en: string;
  card_zh: string;
  updated: string;
  members: CollectionMember[];
  criteria_en: string[];
  criteria_zh: string[];
  faq_en: { q: string; a: string }[];
  faq_zh: { q: string; a: string }[];
  /** How to read the table. Written from the listings, not a ranking claim. */
  decision_en?: string;
  decision_zh?: string;
  /** Keep the members array order. Used when completeness would place a publisher row above the others. */
  listed_order?: boolean;
  /** Links that belong in the lead paragraph. */
  lead_links?: LeadLink[];
  /** Second paragraph under the lead. */
  detail_en?: string;
  detail_zh?: string;
}

const criteriaEn = [
  "Task match: the tools and task words fit the job in the title.",
  "Documentation: tools, example prompts, and limits are written down.",
  "Maintenance: the repository is public. Archived repositories fail review.",
  "Install: the page has a config you can copy. A secret is named, never filled in.",
];

const criteriaZh = [
  "任务是否对得上：工具和任务词要覆盖标题里的那件事。",
  "文档是否写全：有工具列表、示例提示词和限制说明。",
  "仓库是否还在：公开且未归档。归档的仓库不能通过审核。",
  "能否直接装上：页面有可复制的配置。密钥只写名称，不写真值。",
];

export const COLLECTIONS: CollectionDef[] = [
  {
    slug: "seo",
    title_en: "SEO MCP servers for keyword research and competitor analysis",
    lead_links: [
      { href: "/best/keyword-research/", label_en: "Keyword research MCP", label_zh: "关键词研究 MCP" },
    ],
    title_zh: "SEO 与关键词研究 MCP",
    lede_en:
      "Use these servers to pull ranked-keyword samples, backlink summaries, AI-search mentions, or a page audit. They read data. They do not publish pages or raise rankings.",
    lede_zh:
      "这些服务器用来取排名关键词样本、外链概览、AI 搜索提及，或检查单个页面。它们只读取数据，不会发布页面，也不会提高排名。",
    card_en: "Pull ranked-keyword samples, backlink summaries, AI mentions, or a single-page audit.",
    card_zh: "取排名关键词样本、外链概览、AI 提及，或检查单个页面。",
    updated: "2026-12-10",
    members: [
      {
        id: "siopenany/competitor-seo-research-mcp",
        fit_en: "Keyword gap and backlink comparison between domains.",
        fit_zh: "比较域名之间的关键词差距和外链概览。",
        note_en:
          "Pulls a ranked-keyword sample, a backlink summary, and metrics for a keyword list you supply. Use the same market and language when you compare two domains. It does not crawl a whole site or export every backlink. Data tools need an API key; the schema, pricing, and workflow tools do not.",
        note_zh:
          "查询一个域名的排名关键词样本、外链概览，以及你给出的关键词指标。对比两个域名时要用相同的市场和语言。它不抓整站，也不导出全部外链。数据工具需要 API Key；查看参数、价格和任务指南不需要。",
      },
      {
        id: "siopenany/ai-search-visibility-mcp",
        fit_en: "Brand and domain mentions in Google AI surfaces and ChatGPT.",
        fit_zh: "查看品牌和域名在 Google AI 结果与 ChatGPT 中的提及。",
        note_en:
          "Reads Google AI Overview, Google AI Mode, and indexed brand or domain mentions in Google and ChatGPT. Use it when the question is where a name shows up in AI answers, not how to change those answers. A mention sample does not show that a ranking will move.",
        note_zh:
          "读取 Google AI Overview、Google AI Mode，以及 Google 和 ChatGPT 中已索引的品牌或域名提及。适合回答“这个名字出现在哪些 AI 回答里”。一条提及样本不能说明排名会变化。",
      },
      {
        id: "siopenany/website-quality-audit-mcp",
        fit_en: "Sitemap discovery and a single-page technical or Lighthouse check.",
        fit_zh: "发现 sitemap 链接，并检查单个页面的技术与 Lighthouse 数据。",
        note_en:
          "Finds sitemap URLs and inspects one page at a time with technical and Lighthouse audit fields. Use it for a page you can name. It is not a full-site crawler and it does not deploy fixes.",
        note_zh:
          "发现 sitemap 里的链接，并逐页查看技术和 Lighthouse 审计字段。适合检查你能指出的那个页面。它不是全站爬虫，也不会替你上线修改。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "What can an SEO MCP do?",
        a: "These servers return keyword samples, backlink summaries, AI-mention samples, or a single-page audit. Your agent writes the brief. They do not change a site or a search account.",
      },
      {
        q: "Do I have to pay?",
        a: "The packages are open source. Data tools on the OpenAny-published servers bill per call with an API key. Utility tools that only show the schema or a workflow guide do not. Client model fees are separate.",
      },
      {
        q: "How is this different from SEO software?",
        a: "An MCP server answers inside Claude, Cursor, Claude Code, or Codex. It does not replace a suite that crawls, publishes, and tracks rankings.",
      },
    ],
    faq_zh: [
      {
        q: "SEO MCP 能做什么？",
        a: "这些服务器返回关键词样本、外链概览、AI 提及样本，或单页审计。简报由你的 Agent 来写。它们不会改网站，也不会登录搜索引擎账号。",
      },
      {
        q: "要付费吗？",
        a: "安装包本身开源。OpenAny 出品的服务器里，数据工具按次计费并需要 API Key；只查看参数或任务指南的工具不需要。客户端的模型费用另算。",
      },
      {
        q: "和 SEO 软件有什么区别？",
        a: "MCP 服务器是在 Claude、Cursor、Claude Code 或 Codex 里回答问题。它不代替会抓站、发布和跟踪排名的整套软件。",
      },
    ],
  },
  {
    slug: "xiaohongshu",
    title_en: "Xiaohongshu (RedNote) MCP servers",
    title_zh: "小红书 MCP",
    lede_en:
      "Xiaohongshu does not publish a public MCP for reading or posting notes. The open-platform quick start documents OAuth login and the authorized user's basic profile, and an app has to be reviewed. Those pages do not show a note MCP an individual can paste into an agent. Last checked 2026-12-17.",
    lede_zh:
      "小红书没有公开发布、可供外部 Agent 读取或发布笔记的官方 MCP。开放平台快速接入写的是 OAuth 登录和授权用户的基本信息，应用要审核。这些页面没有给出个人能粘贴进 Agent 的笔记 MCP。最后核对 2026-12-17。",
    card_en: "Compare the official login docs, login-based publishers, and a read-only research server.",
    card_zh: "对照官方登录文档、要登录的发布工具，和一台只读调研服务器。",
    updated: "2026-12-17",
    listed_order: true,
    lead_links: [
      {
        href: "https://openaccount.xiaohongshu.com/docs/quick-start",
        label_en: "Open platform quick start",
        label_zh: "开放平台快速接入",
      },
      {
        href: "https://miniapp.xiaohongshu.com/doc/DC358293",
        label_en: "In-platform agent introduction",
        label_zh: "站内智能体介绍",
      },
      {
        href: "https://mcpcoverage.com/",
        label_en: "MCP Coverage index",
        label_zh: "MCP 开放观察首页",
      },
    ],
    detail_en:
      "The agent introduction, updated 2026-02-05, describes note search, publishing, and an in-site trend MCP plugin for agents deployed as Xiaohongshu cloud functions. That page does not give a public MCP URL for Cursor, and it does not say whether a personal developer can turn the plugins on. A REDSkill rank page loads, but this check did not read a skill list from it, and that page is not a note MCP. MCP Coverage's Xiaohongshu row says that, through 2026-12-07, no public content MCP was found. Its /apps/xiaohongshu/ path returned 404 on 2026-12-17. A sandbox mini-tool document describes a CLI that can configure a developer MCP. This check did not find that document on the production mini-app host, so whether individuals can use it in production is unclear.",
    detail_zh:
      "智能体介绍的更新时间是 2026-02-05。它写了部署在小红书云函数上的智能体可以使用笔记检索、发布和站内趋势检索 MCP 插件。该页没有给出能粘贴到 Cursor 的公开 MCP 地址，也没有写个人开发者能否开通这些插件。REDSkill 排行榜页面能打开，这次核对没有从上面读到技能列表，那个页面也不是笔记 MCP。MCP 开放观察首页的小红书一行写，截至 2026-12-07 没有找到公开的内容 MCP。它的 /apps/xiaohongshu/ 在 2026-12-17 返回 404。一份沙箱小工具文档写了可以配置开发用 MCP 的 CLI。这次核对没有在正式小程序站点上找到同一份文档，所以个人能否在正式环境使用，并不清楚。",
    members: [
      {
        id: "xpzouying/xiaohongshu-mcp",
        fit_en: "Log in locally, then search, publish image or video notes, comment, like, and save.",
        fit_zh: "本机登录后搜索，并发布图文或视频、评论、点赞和收藏。",
        note_en:
          "Use this when the agent should act as your Xiaohongshu account. The README's client config is an HTTP URL on localhost port 18060. Login is a separate binary or QR tool, and the same account cannot stay signed in on another web client.",
        note_zh:
          "要让 Agent 以你的小红书账号操作时用这台。README 的客户端配置是本机 18060 端口上的 HTTP 地址。登录是单独的二进制或二维码工具，同一账号不能同时留在另一个网页端。",
        posts_en: "Can publish. The README names publish_content, publish_with_video, post_comment_to_feed, reply_comment_in_feed, like_feed, and favorite_feed, plus search and detail reads.",
        posts_zh: "能发。README 列出 publish_content、publish_with_video、post_comment_to_feed、reply_comment_in_feed、like_feed、favorite_feed，同时可以搜索和读详情。",
        access_en: "Needs a Xiaohongshu login. The README stores cookies locally and includes a tool that deletes them. It does not use an open-platform app secret.",
        access_zh: "需要小红书登录。README 把 Cookie 存在本机，并有删除 Cookie 的工具。它不用开放平台的应用密钥。",
        risk_en:
          "The author writes that an earlier project ran for over a year without a ban and saw cookie expiry, and that a real-name prompt on a new account is not a ban. That is the author's report. The README does not quote a platform rule or a measured ban rate. There is no call fee in the README. The binary path downloads a headless browser on the run.",
        risk_zh:
          "作者写前一个项目跑了一年多没有封号，只遇到 Cookie 过期；新号被要求实名时，作者认为那不是封号。这是作者自述。README 没有引用平台规则，也没有给出封号比例。README 没有写调用费用。二进制方式在运行时会下载无头浏览器。",
        commit: "2026-12-12",
        install_en: `# In a clone. Docker path from the README:
docker compose -f docker/docker-compose.yml up -d

# Binary path from the README, macOS Apple Silicon. Log in, then start the server:
chmod +x xiaohongshu-login-darwin-arm64
./xiaohongshu-login-darwin-arm64
chmod +x xiaohongshu-mcp-darwin-arm64
./xiaohongshu-mcp-darwin-arm64

# Cursor .cursor/mcp.json from the README:
{
  "mcpServers": {
    "xiaohongshu-mcp": {
      "url": "http://localhost:18060/mcp",
      "description": "小红书内容发布服务 - MCP Streamable HTTP"
    }
  }
}`,
        install_zh: `# 在克隆的仓库里。README 的 Docker 方式：
docker compose -f docker/docker-compose.yml up -d

# README 的二进制方式，以 macOS Apple Silicon 为例。先登录，再启动：
chmod +x xiaohongshu-login-darwin-arm64
./xiaohongshu-login-darwin-arm64
chmod +x xiaohongshu-mcp-darwin-arm64
./xiaohongshu-mcp-darwin-arm64

# README 里的 Cursor .cursor/mcp.json：
{
  "mcpServers": {
    "xiaohongshu-mcp": {
      "url": "http://localhost:18060/mcp",
      "description": "小红书内容发布服务 - MCP Streamable HTTP"
    }
  }
}`,
      },
      {
        id: "algovate/xhs-mcp",
        fit_en: "QR login, then search, read, comment, publish, or delete a creator-center note.",
        fit_zh: "扫码登录后搜索、阅读、评论、发布，或删除创作者中心的笔记。",
        note_en:
          "A Node rewrite of xpzouying/xiaohongshu-mcp. The README requires Node.js 20.19 or newer. The stdio client starts npx xhs-mcp mcp. From 0.8.16 it can read an existing cookie.",
        note_zh:
          "这是 xpzouying/xiaohongshu-mcp 的 Node 重构。README 要求 Node.js 20.19 或更高版本。stdio 客户端启动 npx xhs-mcp mcp。从 0.8.16 起可以读取已有 Cookie。",
        posts_en: "Can publish. The MCP guide names xhs_publish_content, xhs_comment_on_note, and xhs_delete_note, plus search and read tools.",
        posts_zh: "能发。MCP 指南列出 xhs_publish_content、xhs_comment_on_note 和 xhs_delete_note，同时可以搜索和阅读。",
        access_en: "Needs a QR login. The guide says to call xhs_auth_qrcode and then xhs_auth_status. It can reuse a saved cookie.",
        access_zh: "需要扫码登录。指南写先调用 xhs_auth_qrcode，再用 xhs_auth_status 核对。它可以复用已保存的 Cookie。",
        risk_en:
          "The README does not state a ban rate. Publish, comment, and delete run as the logged-in account. No call fee is stated. npm package xhs-mcp existed as 0.9.0 when checked.",
        risk_zh:
          "README 没有写封号比例。发布、评论和删除都用已登录账号执行。没有写调用费用。核定时 npm 上的 xhs-mcp 版本是 0.9.0。",
        commit: "2026-12-10",
        install_en: `# README quick start. Node.js 20.19 or newer:
npx xhs-mcp browser
npx xhs-mcp login --timeout 120
npx xhs-mcp status

# stdio client config from the README:
{
  "mcpServers": {
    "xhs-mcp": {
      "command": "npx",
      "args": ["-y", "xhs-mcp", "mcp"]
    }
  }
}`,
        install_zh: `# README 的快速开始。需要 Node.js 20.19 或更高版本：
npx xhs-mcp browser
npx xhs-mcp login --timeout 120
npx xhs-mcp status

# README 的 stdio 客户端配置：
{
  "mcpServers": {
    "xhs-mcp": {
      "command": "npx",
      "args": ["-y", "xhs-mcp", "mcp"]
    }
  }
}`,
      },
      {
        id: "siopenany/xiaohongshu-research-mcp",
        fit_en: "Keyword note search, one note, and a short comment sample. No Xiaohongshu cookie.",
        fit_zh: "按关键词搜笔记、读一条笔记和一小段评论。不使用小红书 Cookie。",
        note_en:
          "OpenAny publishes this server. It searches public note samples and does not post, like, or send messages. A missing note in the sample is not proof the note does not exist. Data tools need OPENANY_API_KEY. get_tool_info, get_workflow, and search_openany_capabilities do not.",
        note_zh:
          "这是 OpenAny 出品。它搜索公开笔记样本，不发帖、不点赞、不发私信。样本里没有某条笔记，不能说明那条笔记不存在。数据工具需要 OPENANY_API_KEY。get_tool_info、get_workflow 和 search_openany_capabilities 不需要。",
        posts_en: "Read-only. The listing limits name publishing, likes, saves, and direct messages as out of scope. Tools are search_notes, get_note, and get_comments.",
        posts_zh: "只读。条目限制写明不自动发帖、点赞、收藏或发私信。工具是 search_notes、get_note 和 get_comments。",
        access_en: "No Xiaohongshu cookie. Data tools use OPENANY_API_KEY. The three utility tools run without that key.",
        access_zh: "不需要小红书 Cookie。数据工具使用 OPENANY_API_KEY。三个辅助工具不需要这把密钥。",
        risk_en:
          "Requests are not made as your Xiaohongshu login, so the listing does not describe a platform-account ban. The package has no MCP subscription. Data tools are billed per OpenAny API call. Read get_tool_info for the current rate. This page does not copy a price.",
        risk_zh:
          "请求不使用你的小红书登录，条目因此没有写平台账号封号。开源包不收 MCP 订阅。数据工具按 OpenAny API 当次调用计费。当前费率用 get_tool_info 查看。本页不抄写价格。",
        commit: "2026-12-10",
        install_en: `{
  "mcpServers": {
    "xiaohongshu-research-mcp": {
      "command": "npx",
      "args": ["-y", "@openanysi/xiaohongshu-research-mcp"],
      "env": { "OPENANY_API_KEY": "" }
    }
  }
}`,
        install_zh: `{
  "mcpServers": {
    "xiaohongshu-research-mcp": {
      "command": "npx",
      "args": ["-y", "@openanysi/xiaohongshu-research-mcp"],
      "env": { "OPENANY_API_KEY": "" }
    }
  }
}`,
      },
    ],
    criteria_en: [
      "A server that can publish is labeled as such. A read-only server is labeled the same way. Posting is not a reason to leave a maintained server off this page.",
      "Login, cookies, account risk, and price are copied from the README or the listing. A missing ban rate or price stays unstated.",
      "Install commands are copied from the README or the listing. Commit dates are the default-branch commit read on 2026-12-17.",
      "The OpenAny server stays on the page and is labeled. It is not placed above the others because OpenAny published it.",
    ],
    criteria_zh: [
      "能发布的服务器标明能发布。只读的服务器同样标明。能发帖不是把一台仍在维护的服务器移出本页的理由。",
      "登录、Cookie、账号风险和价格都来自 README 或条目。README 没写封号比例或价格，本页就不补。",
      "安装命令来自 README 或条目。提交日期是 2026-12-17 读到的默认分支提交。",
      "OpenAny 出品的服务器留在本页并单独标注。不因为它是 OpenAny 出品就排到前面。",
    ],
    decision_en:
      "To publish, comment, or like as your own account, use a server whose README says it logs in. xpzouying/xiaohongshu-mcp and xhs-mcp both name publish tools. To search a public sample without a Xiaohongshu cookie, use xiaohongshu-research-mcp. That row is OpenAny's own server. The list order is this comparison, not a rank.",
    decision_zh:
      "要用你自己的账号发笔记、评论或点赞，选 README 写明会登录的服务器。xpzouying/xiaohongshu-mcp 和 xhs-mcp 都写了发布工具。不想交出小红书 Cookie、只要公开样本时，用 xiaohongshu-research-mcp。那一行是 OpenAny 自己的服务器。这里的顺序是对照顺序，不是名次。",
    faq_en: [
      {
        q: "Is there an official Xiaohongshu MCP for notes?",
        a: "Not a public one for an external agent, as checked on 2026-12-17. The open platform documents OAuth login and basic profile data. An in-platform agent document mentions MCP plugins for cloud-hosted agents and does not give a Cursor URL. Whether a person can enable those plugins is unclear.",
      },
      {
        q: "Which rows can post, and what is the account risk?",
        a: "xpzouying/xiaohongshu-mcp and xhs-mcp can publish and need your login. Their READMEs do not give a ban rate. xiaohongshu-research-mcp is read-only, uses an API key, and does not take a Xiaohongshu cookie. Its data tools bill per call. The current rate is in get_tool_info, not on this page.",
      },
    ],
    faq_zh: [
      {
        q: "小红书有官方笔记 MCP 吗？",
        a: "截至 2026-12-17，没有一份给外部 Agent 用的公开笔记 MCP。开放平台写的是 OAuth 登录和基本资料。站内智能体文档提到云端智能体的 MCP 插件，但没有 Cursor 地址。个人能否开通那些插件，并不清楚。",
      },
      {
        q: "哪些能发帖，账号风险是什么？",
        a: "xpzouying/xiaohongshu-mcp 和 xhs-mcp 能发布，并且需要你的登录。两份 README 都没有给出封号比例。xiaohongshu-research-mcp 只读，使用 API Key，不收小红书 Cookie。它的数据工具按次计费，当前费率在 get_tool_info，不在本页。",
      },
    ],
  },
  {
    slug: "crypto",
    title_en: "Crypto price and token-risk MCP servers",
    title_zh: "加密货币行情与代币风险 MCP",
    lede_en:
      "Use these servers to read market metadata, DEX pool data, a Solana token-risk report, or Hyperliquid perp candles and funding. They do not place trades.",
    lede_zh:
      "这些服务器用来读取行情元数据、DEX 池数据、Solana 代币风险报告，或 Hyperliquid 永续合约的 K 线和资金费率。它们不会下单。",
    card_en: "Read token metadata, DEX pools, a Solana risk report, or perp funding.",
    card_zh: "读取代币行情、DEX 池、Solana 风险报告或永续资金费率。",
    updated: "2026-12-10",
    members: [
      {
        id: "siopenany/crypto-market-research-mcp",
        fit_en: "Token market metadata and historical observations.",
        fit_zh: "代币行情元数据和历史观测。",
        note_en:
          "Reads cryptocurrency market metadata and historical observations for a token you name. Use it for a sourced price note. It does not predict a price or submit an order.",
        note_zh: "读取你指定代币的行情元数据和历史观测。适合写一份带来源的价格记录。它不预测价格，也不提交订单。",
      },
      {
        id: "siopenany/dex-liquidity-research-mcp",
        fit_en: "DEX pairs, pools, and liquidity or volume fields.",
        fit_zh: "DEX 交易对、池子，以及流动性或成交量字段。",
        note_en:
          "Reads DEX pairs, pools, and the liquidity or volume fields the source returns. Use it to compare pools you already identified. Missing fields stay unknown.",
        note_zh: "读取 DEX 交易对、池子，以及数据源返回的流动性或成交量字段。适合比较你已经确定的池子。没有的字段就保持未知。",
      },
      {
        id: "siopenany/solana-token-risk-research-mcp",
        fit_en: "Solana token-security flags and risk reports.",
        fit_zh: "Solana 代币安全标记和风险报告。",
        note_en:
          "Reads published Solana token-security flags and risk-report fields. A flag is a source field, not a conclusion that a token is safe or unsafe to buy.",
        note_zh: "读取已发布的 Solana 代币安全标记和风险报告字段。标记是数据源里的字段，不是“可以买”或“不能买”的结论。",
      },
      {
        id: "siopenany/hyperliquid-perps-research-mcp",
        fit_en: "Hyperliquid perp metadata, candles, and funding rates.",
        fit_zh: "Hyperliquid 永续合约元数据、K 线和资金费率。",
        note_en:
          "Reads Hyperliquid perpetual metadata, candles, and historical funding rates. Use it for a market note. It does not open or close a position.",
        note_zh: "读取 Hyperliquid 永续合约的元数据、K 线和历史资金费率。适合写市场记录。它不会开仓或平仓。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Will these servers trade for me?",
        a: "No. The servers on this page only read market, pool, risk, or funding data.",
      },
      {
        q: "Are the prices live?",
        a: "Each tool returns what its source documents. This directory has not run the tools. Treat the listing as documentation, and check the tool schema in the client before you pay for a call.",
      },
    ],
    faq_zh: [
      {
        q: "这些服务器会帮我交易吗？",
        a: "不会。本页的服务器只读取行情、池子、风险或资金费率数据。",
      },
      {
        q: "价格是实时的吗？",
        a: "每个工具返回它的数据源所记录的内容。本站没有实际调用这些工具。请把条目当成文档，付费调用前先在客户端里查看工具参数。",
      },
    ],
  },
  {
    slug: "douyin-tiktok",
    title_en: "Douyin and TikTok MCP servers",
    title_zh: "抖音与 TikTok MCP",
    lede_en:
      "Douyin has an official MCP. The service-square document gives the SSE address https://open.douyin.com/sse and requires a token. Official capabilities need an application, and the document says review finishes within 5 business days. The join table lists mini apps for a personal subject and lists mobile and website apps on the enterprise row. It does not say a personal subject can open the app where this MCP lives, so whether an individual can use it is unclear. Last checked 2026-12-17.",
    lede_zh:
      "抖音有官方 MCP。服务广场文档给出的 SSE 地址是 https://open.douyin.com/sse，并且要求 token。官方能力要申请，文档写审批在 5 个工作日内完成。入驻表里个人主体对应小程序一类，移动应用和网站应用写在企业一行。表上没有写个人主体可以创建这个 MCP 所在的应用，所以个人能否使用并不清楚。最后核对 2026-12-17。",
    card_en: "Compare Douyin's official MCP, self-hosted readers, and OpenAny's research servers.",
    card_zh: "对照抖音官方 MCP、自建读取工具，和 OpenAny 的调研服务器。",
    updated: "2026-12-17",
    listed_order: true,
    lead_links: [
      {
        href: "https://developer.open-douyin.com/docs/resource/zh-CN/dop/ability/mcp-service/mcp-service-desc",
        label_en: "Douyin MCP service square",
        label_zh: "抖音 MCP 服务广场",
      },
      {
        href: "https://developer.open-douyin.com/docs/resource/zh-CN/developer/join/join-into-developer-platform",
        label_en: "Douyin developer join rules",
        label_zh: "抖音开放平台入驻",
      },
      {
        href: "https://mcpcoverage.com/apps/douyin/",
        label_en: "MCP Coverage: Douyin",
        label_zh: "MCP 开放观察：抖音",
      },
    ],
    detail_en:
      "The service-square introduction names Douyin video search, image-text search, jump links, and the business task system. That page does not say video search is closed. MCP Coverage, with its own check date 2026-12-05, says video search is experimental and not offered publicly. The same page answers personal use with 仅企业, and describes the threshold as a business or sole proprietorship with a license and corporate-account verification. The join document also lists 个体工商户. In the table fetched on 2026-12-17, that row's cell for which apps it can create was empty, so this page does not say whether a sole proprietorship can create the mobile or website app. This page did not submit an application. A separate Douyin Open CLI is documented as a CLI and skill, not as this MCP. Its current command set was not re-run here. International TikTok is a different network and stays in its own row.",
    detail_zh:
      "服务广场的功能介绍写了抖音视频搜索、图文搜索、跳转链接和经营任务系统。该页没有写视频搜索是否关闭。MCP 开放观察自己的核对日期是 2026-12-05，它写视频搜索是实验能力、暂不对外；同一页把个人能否用答成「仅企业」，门槛写成企业或个体户，需要营业执照和对公验证。入驻文档另有个体工商户一行。2026-12-17 取到的表格里，这一行「支持创建应用」是空的，所以本页不判断个体户能否创建移动应用或网站应用。本页没有提交开通申请。抖音开放 CLI 的文档写的是 CLI 和 Skill，不是这个 MCP。这次没有重跑它的当前命令。TikTok 国际版是另一个网络，单独成行。",
    members: [
      {
        id: "evil0ctal/douyin-tiktok-download-api",
        fit_en: "Self-host a reader for Douyin and TikTok posts, authors, and comments, and store media locally.",
        fit_zh: "自建服务，读取抖音和 TikTok 的作品、作者和评论，并把媒体存到本机。",
        note_en:
          "The Chinese README says the software is open source and free to run on your machine. MCP does not publish a post. Search is on the REST API, not in the ten MCP tools. v5 mints guest identities. A logged-in cookie is optional.",
        note_zh:
          "中文 README 写软件开源，在你自己的机器上运行，不收费。MCP 不投稿。搜索在 REST，不在这十个 MCP 工具里。v5 签发游客身份。已登录 Cookie 是可选的。",
        posts_en: "Does not publish. download_media and transcribe_video write files on the operator's machine. The other tools read.",
        posts_zh: "不投稿。download_media 和 transcribe_video 把文件写在运行者的机器上。其余工具是读取。",
        access_en:
          "Default v5 does not need your Douyin cookie. The MCP client needs a key created in the local console, sent as Authorization: Bearer. That key is not a Douyin open-platform token.",
        access_zh:
          "默认的 v5 不需要你的抖音 Cookie。MCP 客户端需要本机控制台签发的密钥，放在 Authorization: Bearer。这不是抖音开放平台的 token。",
        risk_en:
          "The Chinese README says importing a logged-in cookie is your own risk: platforms rarely ban an account for reading, but a ban cannot be ruled out. Guest identities do not use your Douyin account. The public demo is described as read-only and not a service to build on.",
        risk_zh:
          "中文 README 写：导入已登录 Cookie 的后果自行承担；各平台一般不会因为读取数据而封号，但不排除封号。游客身份不使用你的抖音账号。公开演示被写成只读，并写明不要拿它当正式服务。",
        commit: "2026-12-06",
        install_en: `# In a clone. Chinese README:
docker compose -p dtk -f docker/compose.yml up -d

# Claude Code example from the README. Create the key in the local console.
# Do not paste a real key into a file.
claude mcp add --transport http dtk http://127.0.0.1:8000/mcp/ \\
  --header "Authorization: Bearer dtk_YOUR_API_KEY"`,
        install_zh: `# 在克隆的仓库里。中文 README：
docker compose -p dtk -f docker/compose.yml up -d

# README 的 Claude Code 例子。密钥在本机控制台创建。
# 不要把真密钥写进文件。
claude mcp add --transport http dtk http://127.0.0.1:8000/mcp/ \\
  --header "Authorization: Bearer dtk_YOUR_API_KEY"`,
      },
      {
        id: "kuhakucai/douyin-mcp",
        fit_en: "Read one logged-in Douyin creator account's visible metrics on your own computer.",
        fit_zh: "在你自己的电脑上读取一个已登录抖音创作者账号的可见指标。",
        note_en:
          "Unofficial, and the README says so. It drives a dedicated Chrome profile, stores metrics in local SQLite, and can transcribe a soundtrack later. macOS or Windows, one account. The default branch last moved on 2026-07-29.",
        note_zh:
          "README 写明这是非官方工具。它使用专用 Chrome profile，把指标存进本机 SQLite，之后可以转写音轨。范围是 macOS 或 Windows、一个账号。默认分支最近一次提交是 2026-07-29。",
        posts_en: "Does not publish. The tools checked on 2026-12-17 sync, compare, review, and optionally transcribe. No publish tool is in that list.",
        posts_zh: "不发帖。2026-12-17 核对的工具是同步、对比、复盘，以及可选的音轨转写。列表里没有投稿工具。",
        access_en: "Needs your Douyin account to scan a QR code in the project's Chrome. Cookies stay in that local profile. The README says the MCP does not return cookies to the agent.",
        access_zh: "需要你的抖音账号在项目专用 Chrome 里扫码。Cookie 留在那个本机 profile。README 写 MCP 不把 Cookie 返回给 Agent。",
        risk_en:
          "The README says reading visible data in your own account may violate platform terms or trigger risk controls. It does not give a ban count. Confirm PLATFORM_COMPLIANCE.md before use. No call fee is stated. The license is AGPL-3.0.",
        risk_zh:
          "README 写即使只读取本人账号里可见的数据，也可能违反平台条款或触发风控。它没有给出封号次数。使用前要确认 PLATFORM_COMPLIANCE.md。没有写调用费用。许可证是 AGPL-3.0。",
        commit: "2026-07-29",
        install_en: `git clone https://github.com/Kuhakucai/douyin-mcp.git
cd douyin-mcp
bash ./easy-install.sh

# Windows, from the README:
# powershell -ExecutionPolicy Bypass -File .\\easy-install.ps1

# init prints mcp_config. The source shape is:
{
  "mcpServers": {
    "douyin-creator": {
      "command": "<Python path printed by init>",
      "args": ["-m", "douyin_creator_mcp.server"]
    }
  }
}`,
        install_zh: `git clone https://github.com/Kuhakucai/douyin-mcp.git
cd douyin-mcp
bash ./easy-install.sh

# Windows，来自 README：
# powershell -ExecutionPolicy Bypass -File .\\easy-install.ps1

# init 会打印 mcp_config。源码里的结构是：
{
  "mcpServers": {
    "douyin-creator": {
      "command": "<init 打印的 Python 路径>",
      "args": ["-m", "douyin_creator_mcp.server"]
    }
  }
}`,
      },
      {
        id: "siopenany/douyin-content-research-mcp",
        fit_en: "Search Douyin videos and read one video plus a comment sample. No Douyin cookie.",
        fit_zh: "搜索抖音视频，读取一条视频和评论样本。不使用抖音 Cookie。",
        note_en:
          "OpenAny publishes this server. It searches video records and comment samples. A missing video in the sample is not proof it does not exist. Data tools need OPENANY_API_KEY. get_tool_info, get_workflow, and search_openany_capabilities do not.",
        note_zh:
          "这是 OpenAny 出品。它搜索视频记录和评论样本。样本里没有某条视频，不能说明它不存在。数据工具需要 OPENANY_API_KEY。get_tool_info、get_workflow 和 search_openany_capabilities 不需要。",
        posts_en: "Read-only. The tool list is search_videos, get_video, and get_video_comments. It does not publish or download a video file.",
        posts_zh: "只读。工具是 search_videos、get_video 和 get_video_comments。它不投稿，也不下载视频文件。",
        access_en: "No Douyin cookie. Data tools use OPENANY_API_KEY. The utility tools run without that key.",
        access_zh: "不需要抖音 Cookie。数据工具使用 OPENANY_API_KEY。辅助工具不需要这把密钥。",
        risk_en:
          "Requests are not made as your Douyin login, so the listing does not describe a platform-account ban. Data tools bill per OpenAny API call. Read get_tool_info for the current rate. This page does not copy a price.",
        risk_zh:
          "请求不使用你的抖音登录，条目因此没有写平台账号封号。数据工具按 OpenAny API 当次调用计费。当前费率用 get_tool_info 查看。本页不抄写价格。",
        commit: "2026-12-10",
        install_en: `{
  "mcpServers": {
    "douyin-content-research-mcp": {
      "command": "npx",
      "args": ["-y", "@openanysi/douyin-content-research-mcp"],
      "env": { "OPENANY_API_KEY": "" }
    }
  }
}`,
        install_zh: `{
  "mcpServers": {
    "douyin-content-research-mcp": {
      "command": "npx",
      "args": ["-y", "@openanysi/douyin-content-research-mcp"],
      "env": { "OPENANY_API_KEY": "" }
    }
  }
}`,
      },
      {
        id: "siopenany/tiktok-content-research-mcp",
        fit_en: "International TikTok search and comment samples. This row is not Douyin.",
        fit_zh: "搜索 TikTok 国际版并读取评论样本。这一行不是抖音。",
        note_en:
          "OpenAny publishes this server. It reads international TikTok, not Douyin, and it does not cover TikTok Shop. Data tools need OPENANY_API_KEY. The utility tools do not.",
        note_zh:
          "这是 OpenAny 出品。它读 TikTok 国际版，不是抖音，也不覆盖 TikTok Shop。数据工具需要 OPENANY_API_KEY。辅助工具不需要。",
        posts_en: "Read-only. Tools are search_videos and get_video_comments. It does not publish or download a video file.",
        posts_zh: "只读。工具是 search_videos 和 get_video_comments。它不投稿，也不下载视频文件。",
        access_en: "No TikTok cookie. Data tools use OPENANY_API_KEY.",
        access_zh: "不需要 TikTok Cookie。数据工具使用 OPENANY_API_KEY。",
        risk_en:
          "The listing does not describe a platform-account ban. Data tools bill per OpenAny API call. Read get_tool_info for the current rate. This page does not copy a price.",
        risk_zh: "条目没有写平台账号封号。数据工具按 OpenAny API 当次调用计费。当前费率用 get_tool_info 查看。本页不抄写价格。",
        commit: "2026-12-10",
        install_en: `{
  "mcpServers": {
    "tiktok-content-research-mcp": {
      "command": "npx",
      "args": ["-y", "@openanysi/tiktok-content-research-mcp"],
      "env": { "OPENANY_API_KEY": "" }
    }
  }
}`,
        install_zh: `{
  "mcpServers": {
    "tiktok-content-research-mcp": {
      "command": "npx",
      "args": ["-y", "@openanysi/tiktok-content-research-mcp"],
      "env": { "OPENANY_API_KEY": "" }
    }
  }
}`,
      },
    ],
    criteria_en: [
      "A server that can publish is labeled as such. A read-only server is labeled the same way. Posting is not a reason to leave a maintained server off this page.",
      "Login, cookies, account risk, and price are copied from the README or the listing. A missing ban rate or price stays unstated.",
      "Install commands are copied from the README or the listing. Commit dates are the default-branch commit read on 2026-12-17.",
      "OpenAny's servers stay on the page and are labeled. They are not placed above the others because OpenAny published them.",
    ],
    criteria_zh: [
      "能发布的服务器标明能发布。只读的服务器同样标明。能发帖不是把一台仍在维护的服务器移出本页的理由。",
      "登录、Cookie、账号风险和价格都来自 README 或条目。README 没写封号比例或价格，本页就不补。",
      "安装命令来自 README 或条目。提交日期是 2026-12-17 读到的默认分支提交。",
      "OpenAny 出品的服务器留在本页并单独标注。不因为它是 OpenAny 出品就排到前面。",
    ],
    decision_en:
      "For a self-hosted Douyin and TikTok reader, start with Douyin_TikTok_Download_API. Its MCP tools do not publish. For your own creator-center metrics, douyin-mcp needs a QR login and states a platform-risk warning. For a Douyin search without your cookie, use douyin-content-research-mcp. tiktok-content-research-mcp is international TikTok, not Douyin. Both of those are OpenAny's own servers. The list order is this comparison, not a rank.",
    decision_zh:
      "要在自己的机器上读抖音和 TikTok，从 Douyin_TikTok_Download_API 开始。它的 MCP 工具不投稿。要读你自己的创作者中心指标，用 douyin-mcp，它需要扫码，并写了平台风险。不想交出抖音 Cookie 时，用 douyin-content-research-mcp。tiktok-content-research-mcp 是 TikTok 国际版，不是抖音。后两台是 OpenAny 自己的服务器。这里的顺序是对照顺序，不是名次。",
    faq_en: [
      {
        q: "Can an individual use Douyin's official MCP?",
        a: "Unclear from the pages checked on 2026-12-17. The MCP lives under a mobile or website app. The join table lists those apps on the enterprise row and lists mini apps for a personal subject. It does not say a personal subject can create the mobile or website app. The sole-proprietorship cell for creatable apps was empty in that table. MCP Coverage's Douyin page, dated 2026-12-05, answers personal use with 仅企业 and describes a business or sole proprietorship with a license and corporate-account verification. This page did not submit an application.",
      },
      {
        q: "Which rows post, download, or stay read-only?",
        a: "None of the rows publish a Douyin post. Douyin_TikTok_Download_API can store media on your machine. douyin-mcp reads one creator account after QR login and warns about platform risk. The two OpenAny servers are read-only, use an API key, and bill data tools per call. The current rate is in get_tool_info.",
      },
    ],
    faq_zh: [
      {
        q: "个人能用抖音官方 MCP 吗？",
        a: "按 2026-12-17 核对的页面，并不清楚。这个 MCP 在移动应用或网站应用里。入驻表把这两类应用写在企业一行，个人一行写的是小程序一类。表上没有写个人可以创建移动应用或网站应用。个体工商户那一格在取到的表格里是空的。MCP 开放观察的抖音页（它自己的日期是 2026-12-05）把个人能否用答成「仅企业」，门槛写成企业或个体户加营业执照和对公验证。本页没有提交开通申请。",
      },
      {
        q: "哪些会发帖、下载，或保持只读？",
        a: "本页没有一行会向抖音投稿。Douyin_TikTok_Download_API 可以把媒体存到你的机器。douyin-mcp 在扫码后读取一个创作者账号，并写了平台风险。两台 OpenAny 服务器只读，使用 API Key，数据工具按次计费。当前费率在 get_tool_info。",
      },
    ],
  },
  {
    slug: "email",
    title_en: "Email lookup and contact-check MCP servers",
    title_zh: "邮箱查找与联系方式核对 MCP",
    lede_en:
      "One server looks up business email records for a domain or a named person. Another only checks an address you already have. Neither sends mail.",
    lede_zh: "一个服务器按域名或人名查找商务邮箱记录。另一个只核对你已经有的地址。它们都不发信。",
    card_en: "Look up a domain or person email, or check an address you already have.",
    card_zh: "按域名或人名查商务邮箱，或核对你已有的地址。",
    updated: "2026-12-10",
    members: [
      {
        id: "siopenany/b2b-prospect-research-mcp",
        fit_en: "Find company matches, then domain email records or a person-and-domain match.",
        fit_zh: "先找公司，再查域名上的邮箱记录，或某人加域名的匹配。",
        note_en:
          "discover_companies finds companies for a written ICP. find_domain_emails returns business email records for a domain. find_person_email looks up a match for a specific person and domain. It does not send outreach, and a returned address is not proof of deliverability or consent.",
        note_zh:
          "discover_companies 按文字描述的理想客户找公司。find_domain_emails 返回一个域名上的商务邮箱记录。find_person_email 查某个人加域名的匹配。它不发信。返回的地址不能说明一定能送达，也不能说明对方同意联系。",
      },
      {
        id: "siopenany/contact-hygiene-mcp",
        fit_en: "Check an email you already have, including a disposable-address flag.",
        fit_zh: "核对你已经有的邮箱，包括是否为一次性邮箱。",
        note_en:
          "verify_email and check_disposable_email take an address you supply. validate_phone_format checks a phone number's formatting. This server does not search for an address.",
        note_zh:
          "verify_email 和 check_disposable_email 核对你提供的地址。validate_phone_format 核对电话号码格式。这个服务器不搜索邮箱。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Does the LinkedIn server find email addresses?",
        a: "No. linkedin-research-mcp searches public company profiles and posts. It is not on this page.",
      },
      {
        q: "Will a found address definitely deliver?",
        a: "No. The B2B server's own limits say not to treat a returned address as confirmed deliverability or consent.",
      },
    ],
    faq_zh: [
      {
        q: "LinkedIn 服务器能找邮箱吗？",
        a: "不能。linkedin-research-mcp 搜索公开的公司资料和帖子。它不在本页。",
      },
      {
        q: "查到的地址一定能送达吗？",
        a: "不能。B2B 服务器自己的限制写明，不要把返回的地址当成已确认可送达或已获同意。",
      },
    ],
  },
  {
    slug: "scraping",
    title_en: "Web scraping and page-fetch MCP servers",
    title_zh: "网页抓取 MCP",
    lede_en:
      "Fetch reads one URL into markdown. Firecrawl's README adds scrape, search, and parse tools, with a key for the full local profile. Neither listing was run by this directory.",
    lede_zh: "Fetch 把一个 URL 读成 markdown。Firecrawl 的 README 还写了抓取、搜索和解析，完整本地模式需要密钥。本站没有实际调用它们。",
    card_en: "Read one URL as markdown, or scrape and search with Firecrawl.",
    card_zh: "把一个 URL 读成 markdown，或用 Firecrawl 抓取和搜索。",
    updated: "2026-12-10",
    members: [
      {
        id: "modelcontextprotocol/fetch",
        fit_en: "Read one public URL as markdown.",
        fit_zh: "把一个公开 URL 读成 markdown。",
        note_en:
          "The fetch tool takes a url and returns markdown, with start_index to continue a long page. The README says it follows robots.txt and refuses private addresses unless you change the process flags. It does not crawl a site. No API key is listed.",
        note_zh:
          "fetch 工具接收一个 url，返回 markdown，并用 start_index 继续读长页面。README 写明默认遵守 robots.txt，并拒绝私有地址，除非改启动参数。它不爬整站。没有列出 API Key。",
      },
      {
        id: "firecrawl/firecrawl-mcp-server",
        fit_en: "Scrape, search, or parse a page when a Firecrawl key or keyless endpoint is acceptable.",
        fit_zh: "在接受 Firecrawl 密钥或无密钥端点时，抓取、搜索或解析页面。",
        note_en:
          "The README names firecrawl_scrape, firecrawl_search, and firecrawl_parse on the hosted keyless endpoint. A full local profile uses FIRECRAWL_API_KEY. This page does not repeat tool counts from the README as if we counted them.",
        note_zh:
          "README 写明托管的无密钥端点提供 firecrawl_scrape、firecrawl_search 和 firecrawl_parse。完整本地模式使用 FIRECRAWL_API_KEY。本页不把 README 里的工具数量写成我们清点过的数字。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Is there an OpenAny package for scraping?",
        a: "No published package. web-content-extraction-mcp exists only as source in just-mcps and is not listed.",
      },
      {
        q: "Were these servers tried here?",
        a: "No. Facts are from each repository README, read on 2026-12-10.",
      },
    ],
    faq_zh: [
      {
        q: "OpenAny 有抓取包吗？",
        a: "没有已发布的包。web-content-extraction-mcp 只在 just-mcps 里有源码，未收录。",
      },
      {
        q: "本站调用过这些服务器吗？",
        a: "没有。事实来自各仓库 README，阅读日期是 2026-12-10。",
      },
    ],
  },
  {
    slug: "web-search",
    title_en: "Web search MCP servers",
    title_zh: "联网搜索 MCP 服务器",
    lede_en:
      "These are web search MCP servers. Tavily, Exa, and Brave Search each document a web-search tool. Keys and plan limits differ, and this directory has not called them.",
    lede_zh: "这一页收录联网搜索 MCP 服务器。Tavily、Exa 和 Brave Search 的说明都写了网页搜索工具。密钥和套餐限制不一样，本站没有调用它们。",
    card_en: "Web search from Tavily, Exa, or Brave Search. Keys and plans differ.",
    card_zh: "用 Tavily、Exa 或 Brave Search 做网页搜索。密钥和套餐各自不同。",
    updated: "2026-12-16",
    members: [
      {
        id: "tavily-ai/tavily-mcp",
        fit_en: "Web search plus page extraction from the local npx server.",
        fit_zh: "用本地 npx 服务器做网页搜索和页面提取。",
        note_en:
          "The README lists search, extract, map, and crawl tools. The local config is npx -y tavily-mcp@latest with TAVILY_API_KEY. Default search settings can be passed in DEFAULT_PARAMETERS.",
        note_zh:
          "README 列出搜索、提取、地图和爬取工具。本地配置是 npx -y tavily-mcp@latest，并设置 TAVILY_API_KEY。搜索默认参数可以放在 DEFAULT_PARAMETERS 里。",
      },
      {
        id: "exa-labs/exa-mcp-server",
        fit_en: "Hosted web search and fetching a page as markdown.",
        fit_zh: "托管的网页搜索，以及把页面读成 markdown。",
        note_en:
          "Default tools in the README are web_search_exa and web_fetch_exa. The hosted endpoint is the install URL on the detail page. agent_run is optional and requires OAuth or an API key.",
        note_zh:
          "README 的默认工具是 web_search_exa 和 web_fetch_exa。托管地址写在详情页的安装配置里。agent_run 是可选工具，需要 OAuth 或 API Key。",
      },
      {
        id: "brave/brave-search-mcp-server",
        fit_en: "Web, video, and local search with a Brave Search API key.",
        fit_zh: "用 Brave Search API Key 做网页、视频和本地搜索。",
        note_en:
          "brave_web_search, brave_video_search, and brave_local_search are named in the README. The stdio command needs BRAVE_API_KEY. The README says full local-search results need a Pro plan.",
        note_zh:
          "README 写了 brave_web_search、brave_video_search 和 brave_local_search。stdio 命令需要 BRAVE_API_KEY。README 写明完整的本地搜索结果需要 Pro 套餐。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Do these work without a key?",
        a: "Tavily's local server and Brave Search document a required API key. Exa's README says the Agent tool needs OAuth or a key; it does not say the two default tools do.",
      },
    ],
    faq_zh: [
      {
        q: "没有密钥能用吗？",
        a: "Tavily 的本地服务器和 Brave Search 都写了必须有 API Key。Exa 的 README 写明 Agent 工具需要 OAuth 或密钥；它没有写两个默认工具也需要。",
      },
    ],
  },
  {
    slug: "databases",
    title_en: "Database MCP servers for PostgreSQL, MySQL, and SQLite",
    lead_links: [
      { href: "/mcp/supabase/", label_en: "Supabase MCP", label_zh: "Supabase MCP" },
      { href: "/skills/supabase-postgres-best-practices/", label_en: "Supabase best practices", label_zh: "Supabase 最佳实践" },
    ],
    title_zh: "数据库 MCP（PostgreSQL、MySQL、SQLite）",
    lede_en:
      "DBHub is the server whose README documents PostgreSQL, MySQL, and SQLite in one process. The older reference Postgres server is archived, so it is not listed.",
    lede_zh: "DBHub 的 README 写明一个进程可以连接 PostgreSQL、MySQL 和 SQLite。旧的参考 Postgres 服务器已归档，所以不收录。",
    card_en: "Query PostgreSQL, MySQL, or SQLite through DBHub.",
    card_zh: "通过 DBHub 查询 PostgreSQL、MySQL 或 SQLite。",
    updated: "2026-12-10",
    members: [
      {
        id: "bytebase/dbhub",
        fit_en: "Explore schema and run SQL against a database you already host.",
        fit_zh: "查看你已经有的数据库的结构，并运行 SQL。",
        note_en:
          "search_objects looks up tables and columns. execute_sql runs a statement and can write unless you set readonly mode. The README's npx example passes the database URL with --dsn. Use a database user that cannot write if you only want reads.",
        note_zh:
          "search_objects 查找表和列。execute_sql 执行语句，除非设置只读模式，否则可以写入。README 的 npx 示例用 --dsn 传入数据库地址。如果只想读取，请使用没有写权限的数据库用户。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Where is the official Postgres MCP?",
        a: "DBHub's README says @modelcontextprotocol/server-postgres is archived and unmaintained. It is not listed here.",
      },
      {
        q: "Does this page include MySQL and SQLite?",
        a: "Yes, as databases DBHub's README says it can connect to. There is not a separate MySQL-only or SQLite-only server on this page.",
      },
    ],
    faq_zh: [
      {
        q: "官方的 Postgres MCP 在哪里？",
        a: "DBHub 的 README 写明 @modelcontextprotocol/server-postgres 已归档且不再维护。这里不收录。",
      },
      {
        q: "这一页包括 MySQL 和 SQLite 吗？",
        a: "包括，作为 DBHub README 写明可以连接的数据库。本页没有单独的 MySQL 或 SQLite 服务器。",
      },
    ],
  },
  {
    slug: "browser",
    title_en: "Browser automation MCP servers",
    title_zh: "浏览器自动化 MCP",
    lede_en:
      "These browser automation MCP servers drive a local browser. Playwright uses accessibility snapshots. Chrome DevTools MCP inspects a live Chrome tab. Browser MCP drives a signed-in Chrome profile through its extension.",
    lede_zh: "这些浏览器自动化 MCP 驱动本机浏览器。Playwright 使用无障碍快照。Chrome DevTools MCP 检查打开的 Chrome 标签。Browser MCP 通过扩展驱动已登录的 Chrome 配置。",
    card_en: "Open a URL in a local browser, read a snapshot, then click or type.",
    card_zh: "在本机浏览器打开 URL，读取快照，然后点击或输入。",
    updated: "2026-12-10",
    members: [
      {
        id: "microsoft/playwright-mcp",
        fit_en: "Open a URL, read an accessibility snapshot, then click or type.",
        fit_zh: "打开 URL，读取无障碍快照，然后点击或输入。",
        note_en:
          "Install with npx @playwright/mcp@latest. browser_navigate opens a URL. browser_snapshot returns an accessibility snapshot. browser_click and browser_type act on elements from that snapshot. The README lists many more browser tools. No API key is in the standard config.",
        note_zh:
          "用 npx @playwright/mcp@latest 安装。browser_navigate 打开 URL。browser_snapshot 返回无障碍快照。browser_click 和 browser_type 操作快照里的元素。README 还列出更多浏览器工具。标准配置里没有 API Key。",
      },
      {
        id: "chromedevtools/chrome-devtools-mcp",
        fit_en: "Inspect a live Chrome tab: load a page, run JavaScript, and take a screenshot.",
        fit_zh: "检查一个打开的 Chrome 标签：加载页面、运行 JavaScript、截图。",
        note_en:
          "The listing command is npx -y chrome-devtools-mcp@latest. The process needs a current Chrome install. Usage statistics stay on unless the process starts with --no-usage-statistics.",
        note_zh:
          "条目命令是 npx -y chrome-devtools-mcp@latest。进程需要本机已安装当前版本的 Chrome。除非启动时加上 --no-usage-statistics，否则会开着使用统计。",
      },
      {
        id: "browsermcp/mcp",
        fit_en: "Drive the signed-in Chrome profile on this computer through one browser tool.",
        fit_zh: "通过一个浏览器工具驱动本机已登录的 Chrome 配置。",
        note_en:
          "The listing command is npx -y @browsermcp/mcp@latest. The README says the server drives Chrome, Edge, or Brave through the Browser MCP extension, and that Firefox is not supported.",
        note_zh:
          "条目命令是 npx -y @browsermcp/mcp@latest。README 写明服务器通过 Browser MCP 扩展驱动 Chrome、Edge 或 Brave，并且不支持 Firefox。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Does this run in the cloud?",
        a: "The standard config in the README starts a local Playwright browser. A different Microsoft cloud-browser product is not listed here.",
      },
    ],
    faq_zh: [
      {
        q: "它在云端运行吗？",
        a: "README 的标准配置启动本机 Playwright 浏览器。另一个微软云浏览器产品不在本页。",
      },
    ],
  },
  {
    slug: "sourcing",
    title_en: "Sourcing MCP servers for Taobao, 1688, Amazon, and Walmart",
    lead_links: [
      { href: "/servers/siopenany/taobao-product-research-mcp/", label_en: "Taobao MCP", label_zh: "淘宝 MCP" },
      { href: "/servers/siopenany/1688-sourcing-research-mcp/", label_en: "1688 MCP", label_zh: "1688 MCP" },
    ],
    title_zh: "选品 MCP：商品与供应商样本",
    lede_en:
      "Sourcing MCP servers read product, review, factory, or showcase samples from Taobao, 1688, Amazon, AliExpress, or TikTok Shop. They do not place orders.",
    lede_zh: "这一页的选品 MCP 读取淘宝、1688、亚马逊、AliExpress、已知 Shopify 店铺或 TikTok Shop 的商品、评论、工厂或橱窗样本。它们不下单。",
    card_en: "Read product, review, or supplier samples from Taobao, 1688, Amazon, and other shops.",
    card_zh: "读取淘宝、1688、亚马逊等平台的商品、评论或供应商样本。",
    updated: "2026-12-10",
    members: [
      {
        id: "siopenany/taobao-product-research-mcp",
        fit_en: "Search Taobao and Tmall products and read a review sample.",
        fit_zh: "搜索淘宝和天猫商品，并读取评论样本。",
        note_en:
          "search_products, get_product, and get_product_reviews read Taobao and Tmall samples. A sample is not a complete review set. Data tools need an API key.",
        note_zh: "search_products、get_product 和 get_product_reviews 读取淘宝和天猫样本。样本不是全部评论。数据工具需要 API Key。",
      },
      {
        id: "siopenany/1688-sourcing-research-mcp",
        fit_en: "Search 1688 products and factory listings, then read one product.",
        fit_zh: "搜索 1688 商品和工厂，再读取一条商品详情。",
        note_en:
          "search_products and search_factories cover 1688 product and factory results. get_product reads one product. It does not place a purchase order.",
        note_zh: "search_products 和 search_factories 覆盖 1688 的商品和工厂结果。get_product 读取一条商品。它不会下采购单。",
      },
      {
        id: "siopenany/amazon-review-research-mcp",
        fit_en: "Read an Amazon product and one review sample by URL or ASIN.",
        fit_zh: "按 URL 或 ASIN 读取亚马逊商品和一条评论样本。",
        note_en:
          "get_product, get_reviews, and get_top_reviews read one product and one review sample. The listing limits say this is not every review and not a defect-rate estimate. It does not post reviews or change a listing.",
        note_zh:
          "get_product、get_reviews 和 get_top_reviews 读取一个商品和一条评论样本。条目限制写明这不是全部评论，也不是缺陷率估计。它不发评论，也不改商品页。",
      },
      {
        id: "siopenany/aliexpress-product-research-mcp",
        fit_en: "Search AliExpress and read one product record.",
        fit_zh: "搜索 AliExpress 并读取一条商品记录。",
        note_en:
          "search_products and get_product read AliExpress search results and one product. Field coverage depends on the source. It does not check out.",
        note_zh: "search_products 和 get_product 读取 AliExpress 搜索结果和一条商品。字段是否齐全取决于数据源。它不结账。",
      },
      {
        id: "siopenany/shopify-store-research-mcp",
        fit_en: "List public products from a Shopify store you already know.",
        fit_zh: "列出你已经知道的 Shopify 店铺的公开商品。",
        note_en:
          "list_store_products reads the public catalog of a known store. It does not discover stores for you and it does not edit the catalog.",
        note_zh: "list_store_products 读取已知店铺的公开目录。它不替你发现店铺，也不修改目录。",
      },
      {
        id: "siopenany/tiktok-shop-research-mcp",
        fit_en: "Search TikTok Shop products, reviews, and a known creator's showcase.",
        fit_zh: "搜索 TikTok Shop 商品和评论，以及已知达人的橱窗。",
        note_en:
          "search_shop_products, get_shop_product, and get_shop_product_reviews read product and review samples. get_creator_profile and get_creator_showcase need a known handle. The limits say it does not report 7-day or 30-day sales, and it does not publish videos.",
        note_zh:
          "search_shop_products、get_shop_product 和 get_shop_product_reviews 读取商品和评论样本。get_creator_profile 和 get_creator_showcase 需要已知账号。限制写明它不提供 7 天或 30 天销量，也不发布视频。",
      },
      {
        id: "siopenany/walmart-product-research-mcp",
        fit_en: "Research Walmart product search results and available product information.",
        fit_zh: "研究 Walmart 商品搜索结果和可获得的商品信息。",
        note_en:
          "The listing summary is Walmart product search and product information. Data tools need OPENANY_API_KEY. It does not place an order.",
        note_zh: "条目摘要写的是 Walmart 商品搜索和商品信息。数据工具需要 OPENANY_API_KEY。它不下单。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Can these place an order?",
        a: "No. The tools read product, review, factory, or showcase samples.",
      },
      {
        q: "Which sources do the curated rows cover?",
        a: "Taobao and Tmall, 1688, Amazon, AliExpress, a known Shopify store, and TikTok Shop. Community rows also appear when an imported listing's task matches sourcing.",
      },
      {
        q: "Does the 1688 listing place a purchase order?",
        a: "No. search_products and search_factories cover 1688 product and factory results. get_product reads one product. It does not place a purchase order.",
      },
      {
        q: "Does the Amazon listing return every review?",
        a: "No. get_product, get_reviews, and get_top_reviews read one product and one review sample. The listing limits say this is not every review and not a defect-rate estimate.",
      },
    ],
    faq_zh: [
      {
        q: "这些能下单吗？",
        a: "不能。工具读取的是商品、评论、工厂或橱窗样本。",
      },
      {
        q: "精选行列出哪些来源？",
        a: "淘宝和天猫、1688、亚马逊、AliExpress、已知 Shopify 店铺，以及 TikTok Shop。导入条目的任务对得上选品时，社区行也会出现。",
      },
      {
        q: "1688 条目会下采购单吗？",
        a: "不会。search_products 和 search_factories 覆盖 1688 的商品和工厂结果。get_product 读取一条商品。它不会下采购单。",
      },
      {
        q: "亚马逊条目会返回全部评论吗？",
        a: "不会。get_product、get_reviews 和 get_top_reviews 读取一个商品和一条评论样本。条目限制写明这不是全部评论，也不是缺陷率估计。",
      },
    ],
  },
];

interface ImportedServerRow {
  owner: string;
  slug: string;
  name?: string;
  collection?: string;
  summary_en: string;
  description_en?: string;
  summary_zh?: string;
}

/**
 * /best/pdf/ exists when at least three indexable listings mention PDF
 * in the name or the English summary.
 */
function pdfTaskPage(): CollectionDef | null {
  const matches = allListings()
    .filter(
      (server) =>
        server.indexable &&
        server.status !== "deprecated" &&
        /pdf/i.test(`${server.name}\n${server.summary_en || ""}`),
    )
    .sort((a, b) => `${a.owner}/${a.slug}`.localeCompare(`${b.owner}/${b.slug}`));
  if (matches.length < 3) return null;
  return {
    slug: "pdf",
    title_en: "PDF MCP servers",
    title_zh: "PDF MCP 服务器",
    lede_en: "These listings mention PDF in the name or the English summary. The PDF skill is a SKILL.md, not a PDF MCP server.",
    lede_zh: "这些条目的名称或英文摘要里写了 PDF。PDF 技能是一份 SKILL.md，不是 PDF MCP 服务器。",
    card_en: "Listings that mention PDF in the name or the English summary.",
    card_zh: "名称或英文摘要里写了 PDF 的条目。",
    updated: "2026-12-16",
    lead_links: [
      {
        href: "/skills/pdf/",
        label_en: "PDF skill",
        label_zh: "PDF 技能",
      },
    ],
    members: matches.map((server) => ({
      id: `${server.owner}/${server.slug}`,
      fit_en: server.summary_en,
      fit_zh: server.summary_zh || server.summary_en,
      note_en: server.summary_en,
      note_zh: server.summary_zh || server.summary_en,
    })),
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    decision_en: "A listing is on this page when its name or English summary contains PDF and the listing is indexable.",
    decision_zh: "名称或英文摘要里含有 PDF，并且条目可被索引时，才会出现在这一页。",
    faq_en: [
      {
        q: "What does this page list?",
        a: "Indexable listings whose name or English summary contains PDF.",
      },
    ],
    faq_zh: [
      {
        q: "这一页列出什么？",
        a: "名称或英文摘要里含有 PDF，并且可被索引的条目。",
      },
    ],
  };
}

/** Curated collections plus community servers whose task clearly matches a group. */
export function siteCollections(): CollectionDef[] {
  const rows = importedServers as ImportedServerRow[];
  const pages = COLLECTIONS.map((collection) => {
    const extras: CollectionMember[] = rows
      .filter((row) => row.collection === collection.slug && fitsCollection(collection.slug, collectionText(row)))
      .map((row) => ({
        id: `${row.owner}/${row.slug}`,
        fit_en: row.summary_en,
        fit_zh: "社区收录，任务和这一组相同。",
        note_en: row.description_en || row.summary_en,
        note_zh: "社区收录。本站没有运行过它。安装片段和仓库链接在服务器页面。",
      }));
    return { ...collection, members: [...collection.members, ...extras] };
  }).concat(intentCollections());
  const pdf = pdfTaskPage();
  return pdf ? [...pages, pdf] : pages;
}

export function collectionBySlug(slug: string): CollectionDef | undefined {
  return siteCollections().find((item) => item.slug === slug);
}

export function collectionIndexable(collection: CollectionDef): boolean {
  return collection.indexable !== false && collection.members.length >= 3;
}
