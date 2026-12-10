import importedServers from "../data/imported-servers.json";

export interface CollectionMember {
  id: string;
  note_en: string;
  note_zh: string;
  fit_en: string;
  fit_zh: string;
}

export interface CollectionDef {
  slug: string;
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
      "A Xiaohongshu MCP should search public notes and read note or comment samples you can cite. It should not post, like, or message for you.",
    lede_zh: "小红书 MCP 应该能搜索公开笔记，并读取可引用的笔记或评论样本。它不应该替你发帖、点赞或发私信。",
    card_en: "Search public notes and read one note or a short comment sample.",
    card_zh: "搜索公开笔记，并读取一条笔记或一小段评论。",
    updated: "2026-12-10",
    members: [
      {
        id: "siopenany/xiaohongshu-research-mcp",
        fit_en: "Keyword note search, note details, and a small comment sample without a Xiaohongshu cookie.",
        fit_zh: "不使用小红书 Cookie，按关键词搜笔记、读笔记详情和一小页评论。",
        note_en:
          "Searches notes by keyword, reads one note, and returns a short comment sample. Use it for a sourced comparison of public posts or for questions that show up in comments. It does not post, like, or reach private content, and a missing note in the sample is not proof the note does not exist.",
        note_zh:
          "按关键词搜索笔记，读取单条笔记，并返回一小段评论样本。适合整理公开帖子的对照，或查看评论里反复出现的问题。它不会发帖、点赞，也读不到私密内容。样本里没有某条笔记，不能说明那条笔记不存在。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Can this post to Xiaohongshu?",
        a: "No. The listed server only reads public note and comment samples. Publishing, likes, and messages are out of scope.",
      },
      {
        q: "Do I need a Xiaohongshu cookie?",
        a: "Not for this server. Data tools use an API key from the publisher. Utility tools that show the schema run without that key.",
      },
    ],
    faq_zh: [
      {
        q: "它能发小红书吗？",
        a: "不能。这里列出的服务器只读取公开笔记和评论样本。发帖、点赞和私信都不在范围内。",
      },
      {
        q: "需要小红书 Cookie 吗？",
        a: "这个服务器不需要。数据工具使用发布方的 API Key。只查看参数的工具可以不填密钥。",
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
    title_en: "Douyin and TikTok content research MCP servers",
    title_zh: "抖音与 TikTok 内容研究 MCP",
    lede_en:
      "Use one server for Douyin video search and comments, and a different server for international TikTok. They read public samples. They do not post or download video files.",
    lede_zh: "抖音和国际版 TikTok 是两个服务器。它们读取公开的视频和评论样本，不发帖，也不下载视频文件。",
    card_en: "Search Douyin or international TikTok videos and read a comment sample.",
    card_zh: "搜索抖音或 TikTok 国际版视频，并读取评论样本。",
    updated: "2026-12-10",
    members: [
      {
        id: "siopenany/douyin-content-research-mcp",
        fit_en: "Douyin video search, one video's details, and a comment sample.",
        fit_zh: "搜索抖音视频，读取一条视频的详情和评论样本。",
        note_en:
          "Searches Douyin videos, reads one video's details, and reads a comment sample. A missing video in the sample is not proof it does not exist. Data tools need an API key; the schema, workflow, and capability-search tools do not.",
        note_zh:
          "搜索抖音视频，读取单条视频详情和评论样本。样本里没有某条视频，不能说明它不存在。数据工具需要 API Key；查看参数、任务指南和能力搜索不需要。",
      },
      {
        id: "siopenany/tiktok-content-research-mcp",
        fit_en: "International TikTok video search and comment samples.",
        fit_zh: "搜索 TikTok 国际版视频并读取评论样本。",
        note_en:
          "Searches international TikTok videos and reads comment samples. It is not the Douyin server and it does not cover TikTok Shop. Data tools need an API key; the utility tools do not.",
        note_zh:
          "搜索 TikTok 国际版视频并读取评论样本。它不是抖音服务器，也不覆盖 TikTok Shop。数据工具需要 API Key；工具信息不需要。",
      },
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Is Douyin the same server as TikTok?",
        a: "No. douyin-content-research-mcp reads Douyin. tiktok-content-research-mcp reads international TikTok. TikTok Shop is a third package.",
      },
      {
        q: "Can these download or post videos?",
        a: "No. The tool lists are search, video details, and comments. They do not publish posts or save video files.",
      },
    ],
    faq_zh: [
      {
        q: "抖音和 TikTok 是同一个服务器吗？",
        a: "不是。douyin-content-research-mcp 读抖音。tiktok-content-research-mcp 读 TikTok 国际版。TikTok Shop 是另一个包。",
      },
      {
        q: "能下载或发布视频吗？",
        a: "不能。工具是搜索、视频详情和评论。它们不发帖，也不保存视频文件。",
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
    title_zh: "联网搜索 MCP",
    lede_en:
      "Tavily, Exa, and Brave Search each document a web-search tool. Keys and plan limits differ. This directory has not called them.",
    lede_zh: "Tavily、Exa 和 Brave Search 的 README 都写了网页搜索工具。密钥和套餐限制不一样。本站没有调用它们。",
    card_en: "Web search from Tavily, Exa, or Brave Search. Keys and plans differ.",
    card_zh: "用 Tavily、Exa 或 Brave Search 做网页搜索。密钥和套餐各自不同。",
    updated: "2026-12-10",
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
      "Playwright MCP drives a local browser with accessibility snapshots. The README's standard install does not use an API key. This directory has not run it.",
    lede_zh: "Playwright MCP 用无障碍快照驱动本机浏览器。README 的标准安装没有 API Key。本站没有运行它。",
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
    title_en: "Commerce sourcing and product-data MCP servers",
    title_zh: "电商选品与平台数据 MCP",
    lede_en:
      "These servers read product, review, or supplier samples from Taobao, 1688, Amazon, AliExpress, a known Shopify store, or TikTok Shop. They do not place orders.",
    lede_zh: "这些服务器读取淘宝、1688、亚马逊、AliExpress、已知 Shopify 店铺或 TikTok Shop 的商品、评论或供应商样本。它们不下单。",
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
    ],
    criteria_en: criteriaEn,
    criteria_zh: criteriaZh,
    faq_en: [
      {
        q: "Can these place an order?",
        a: "No. The tools read product, review, factory, or showcase samples.",
      },
    ],
    faq_zh: [
      {
        q: "这些能下单吗？",
        a: "不能。工具读取的是商品、评论、工厂或橱窗样本。",
      },
    ],
  },
];

interface ImportedServerRow {
  owner: string;
  slug: string;
  collection?: string;
  summary_en: string;
  description_en?: string;
}

/** Curated collections plus community servers whose task clearly matches a group. */
export function siteCollections(): CollectionDef[] {
  const rows = importedServers as ImportedServerRow[];
  return COLLECTIONS.map((collection) => {
    const extras: CollectionMember[] = rows
      .filter((row) => row.collection === collection.slug)
      .map((row) => ({
        id: `${row.owner}/${row.slug}`,
        fit_en: row.summary_en,
        fit_zh: "社区收录，任务和这一组相同。",
        note_en: row.description_en || row.summary_en,
        note_zh: "社区收录。本站没有运行过它。安装片段和仓库链接在服务器页面。",
      }));
    return { ...collection, members: [...collection.members, ...extras] };
  });
}

export function collectionBySlug(slug: string): CollectionDef | undefined {
  return siteCollections().find((item) => item.slug === slug);
}
