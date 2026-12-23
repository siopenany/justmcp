import type { CollectionDef } from "./collections.ts";
import { allListings } from "../lib/load.ts";

interface IntentTask {
  slug: string;
  title_en: string;
  title_zh: string;
  lede_en: string;
  lede_zh: string;
  card_en: string;
  card_zh: string;
  decision_en: string;
  decision_zh: string;
  ids: string[];
  indexable?: boolean;
}

const criteriaEn = [
  "The listing text names this task. A shared category is not enough.",
  "Auth is whatever secret the listing names. No secret listed means the install block does not name one.",
  "Price is stated only when the listing states it. Otherwise the price is not on this page.",
  "Transport and the install snippet are copied from the listing.",
];

const criteriaZh = [
  "条目原文点名了这个任务。只靠分类相同不够。",
  "密钥以条目写出的名称为准。安装块没有密钥，就写成未列出密钥。",
  "只有条目写了价格，本页才写价格。没写的就不补。",
  "传输方式和安装片段都来自条目。",
];

const TASKS: IntentTask[] = [
  {
    slug: "keyword-research",
    title_en: "Keyword research MCP servers",
    title_zh: "关键词研究 MCP",
    lede_en: "These listings say they return keyword, ranking, or Search Console data for a domain or a query.",
    lede_zh: "这些条目写明会返回域名或查询的关键词、排名或 Search Console 数据。",
    card_en: "Keyword, ranking, or Search Console data from the listing text.",
    card_zh: "条目写明的关键词、排名或 Search Console 数据。",
    decision_en:
      "competitor-seo-research-mcp is the row whose tools include ranked keywords and a backlink summary, and it names an API key for the data tools. Robot Speed's listing names keyword ideas next to a URL audit. OpenSEO, AltoRank, bisibility, DidYouSEO, and CallAI SEO also name keyword or rank data. Use a remote HTTP row when the install cell is a URL. Use a stdio row when the install cell is a local command.",
    decision_zh:
      "competitor-seo-research-mcp 这一行写了排名关键词和外链概览，数据工具需要 API Key。OpenSEO、AltoRank、bisibility、DidYouSEO 和 CallAI SEO 也写了关键词或排名数据。安装格是网址时用远程 HTTP。安装格是本地命令时用 stdio。",
    ids: [
      "siopenany/competitor-seo-research-mcp",
      "robot-speed/mcp",
      "every-app/openseo",
      "altorank/altorank",
      "corgicorner/mcp",
      "sathish27/mcp",
      "hanshengcc/seo",
    ],
  },
  {
    slug: "competitor-analysis",
    title_en: "Competitor research MCP servers",
    title_zh: "竞品研究 MCP",
    lede_en: "These listings compare a domain's keywords, read ad-library creatives, or read AI-answer mentions.",
    lede_zh: "这些条目比较域名关键词、读取广告资料库素材，或读取 AI 回答里的提及。",
    card_en: "Keyword gap, ad-library creatives, or AI-answer mentions.",
    card_zh: "关键词差距、广告资料库素材，或 AI 回答提及。",
    decision_en:
      "Use competitor-seo-research-mcp when the question is ranked keywords and backlinks for a domain. Use ad-creative-research-mcp when the question is a Meta or Google ad creative. Use ai-search-visibility-mcp when the question is where a name shows up in Google AI answers or ChatGPT. All three name an API key for the data tools.",
    decision_zh:
      "问题是域名的排名关键词和外链时，用 competitor-seo-research-mcp。问题是 Meta 或 Google 广告素材时，用 ad-creative-research-mcp。问题是名字出现在 Google AI 回答或 ChatGPT 里时，用 ai-search-visibility-mcp。三者的数据工具都写了 API Key。",
    ids: [
      "siopenany/competitor-seo-research-mcp",
      "siopenany/ad-creative-research-mcp",
      "siopenany/ai-search-visibility-mcp",
    ],
  },
  {
    slug: "backlink-analysis",
    title_en: "Backlink research MCP servers",
    title_zh: "外链研究 MCP",
    lede_en: "These listings name backlinks, a backlink summary, or a backlink gap. They do not publish links.",
    lede_zh: "这些条目写了外链、外链概览或外链差距。它们不发布链接。",
    card_en: "Backlink summaries or gap data named in the listing.",
    card_zh: "条目写明的外链概览或差距数据。",
    decision_en:
      "competitor-seo-research-mcp returns a backlink summary together with ranked keywords and names an API key. Referradar's listing says it is a backlink opportunity library. SEOpen, CallAI SEO, and DidYouSEO name backlinks next to Search Console or SERP data. Read the limits on each row before treating a sample as a full export.",
    decision_zh:
      "competitor-seo-research-mcp 返回外链概览和排名关键词，并写了 API Key。Referradar 的条目写的是外链机会库。SEOpen、CallAI SEO 和 DidYouSEO 把外链和 Search Console 或搜索结果写在一起。把样本当成全量导出之前，先看每一行的限制。",
    ids: [
      "siopenany/competitor-seo-research-mcp",
      "referadar/mcp",
      "seopen/seopen",
      "hanshengcc/seo",
      "sathish27/mcp",
    ],
  },
  {
    slug: "lead-generation",
    title_en: "Lead lookup MCP servers",
    title_zh: "线索查找 MCP",
    lede_en: "These listings search companies or people and return contact fields. A returned address is not consent to email them.",
    lede_zh: "这些条目搜索公司或个人并返回联系字段。返回的地址不是对方同意你发信。",
    card_en: "Company or person lookup that returns contact fields.",
    card_zh: "返回联系字段的公司或个人查找。",
    decision_en:
      "b2b-prospect-research-mcp finds companies and domain or person email records and names an API key. Leadsets adds company-site and jobs scraping on a remote server and also names a key. Evaboot's listing says it extracts Sales Navigator leads and checks professional emails, and its install block does not name a secret.",
    decision_zh:
      "b2b-prospect-research-mcp 查找公司以及域名或个人邮箱，并写了 API Key。Leadsets 在远程服务器上还写了公司站点和职位抓取，同样写了密钥。Evaboot 的条目写的是提取 Sales Navigator 线索并核对职业邮箱，安装块没有列出密钥。",
    ids: ["siopenany/b2b-prospect-research-mcp", "leadsets/leadsets", "evaboot-team/evaboot"],
  },
  {
    slug: "company-research",
    title_en: "Company research MCP servers",
    title_zh: "公司研究 MCP",
    lede_en: "These listings read a company record, a public profile, a filing, a hiring signal, or a funding round. They do not update the registry.",
    lede_zh: "这些条目读取公司记录、公开资料、备案、招聘信号或融资轮次。它们不修改登记信息。",
    card_en: "Company records, profiles, filings, hiring signals, or funding rounds.",
    card_zh: "公司记录、公开资料、备案、招聘信号或融资轮次。",
    decision_en:
      "Start with company-registry-filings-mcp for a registered identity and filing metadata. Use linkedin-research-mcp for a public company profile and posts. Use china-company-risk-mcp for risk scans and penalties, china-tender-bid-mcp for tender records, hiring-signal-research-mcp for hiring signals, and vc-startup-funding-research-mcp for a funding round. Each of these names an API key for the data tools.",
    decision_zh:
      "查注册身份和备案元数据，从 company-registry-filings-mcp 开始。公开公司资料和帖子用 linkedin-research-mcp。风险扫描和处罚用 china-company-risk-mcp。招标记录用 china-tender-bid-mcp。招聘信号用 hiring-signal-research-mcp。融资轮次用 vc-startup-funding-research-mcp。这些数据工具都写了 API Key。",
    ids: [
      "siopenany/company-registry-filings-mcp",
      "siopenany/linkedin-research-mcp",
      "siopenany/china-company-risk-mcp",
      "siopenany/china-tender-bid-mcp",
      "siopenany/hiring-signal-research-mcp",
      "siopenany/vc-startup-funding-research-mcp",
    ],
  },
  {
    slug: "web-scraping",
    title_en: "Web scraping and page-fetch MCP servers",
    title_zh: "网页抓取与页面读取 MCP",
    lede_en: "These listings fetch a URL, scrape a page, or extract page text. A search-only server is not listed here unless it also names extraction.",
    lede_zh: "这些条目抓取 URL、抓取页面或提取页面文字。只写了搜索、没写提取的服务器不在这里。",
    card_en: "Fetch a URL or scrape and extract page text.",
    card_zh: "抓取 URL，或抓取并提取页面文字。",
    decision_en:
      "modelcontextprotocol/fetch reads one URL as markdown and its listing does not name a secret. web-content-extraction-mcp also fetches a URL and names an API key. Firecrawl adds scrape, search, and parse and names a key. Tavily adds web search plus page extraction and names a key. Use fetch when you only need one public URL.",
    decision_zh:
      "modelcontextprotocol/fetch 把一个 URL 读成 markdown，条目没有列出密钥。web-content-extraction-mcp 也抓取 URL，并写了 API Key。Firecrawl 加上抓取、搜索和解析，并写了密钥。Tavily 是网页搜索加页面提取，也写了密钥。只需要一个公开 URL 时用 fetch。",
    ids: [
      "modelcontextprotocol/fetch",
      "siopenany/web-content-extraction-mcp",
      "firecrawl/firecrawl-mcp-server",
      "tavily-ai/tavily-mcp",
    ],
  },
  {
    slug: "financial-research",
    title_en: "Financial and market research MCP servers",
    title_zh: "金融与市场研究 MCP",
    lede_en: "These listings read financial statements, economic series, market calendars, token metadata, or protocol TVL. They do not place orders.",
    lede_zh: "这些条目读取财务报表、经济序列、市场日历、代币元数据或协议 TVL。它们不下单。",
    card_en: "Statements, economic series, calendars, token metadata, or protocol TVL.",
    card_zh: "报表、经济序列、日历、代币元数据或协议 TVL。",
    decision_en:
      "Use stock-fundamentals-research-mcp for company facts and statements. Use macro-economic-research-mcp for an economic series with its unit and date. Use us-market-catalyst-research-mcp for analyst, M&A, and FDA calendar fields. Use crypto-market-research-mcp for token market metadata and defi-protocol-research-mcp for one protocol's TVL. They name an API key and do not submit an order.",
    decision_zh:
      "公司事实和报表用 stock-fundamentals-research-mcp。带单位和日期的经济序列用 macro-economic-research-mcp。分析师、并购和 FDA 日历用 us-market-catalyst-research-mcp。代币行情元数据用 crypto-market-research-mcp。单个协议的 TVL 用 defi-protocol-research-mcp。它们写了 API Key，也不提交订单。",
    ids: [
      "siopenany/stock-fundamentals-research-mcp",
      "siopenany/macro-economic-research-mcp",
      "siopenany/us-market-catalyst-research-mcp",
      "siopenany/crypto-market-research-mcp",
      "siopenany/defi-protocol-research-mcp",
    ],
  },
  {
    slug: "academic-research",
    title_en: "Academic and dataset research MCP servers",
    title_zh: "学术与数据集研究 MCP",
    lede_en: "These listings search papers, dataset metadata, model cards, or a Wikipedia article and its references.",
    lede_zh: "这些条目搜索论文、数据集元数据、模型卡，或维基百科文章及其参考文献。",
    card_en: "Papers, dataset metadata, model cards, or Wikipedia references.",
    card_zh: "论文、数据集元数据、模型卡或维基百科参考文献。",
    decision_en:
      "academic-paper-research-mcp reads paper metadata, references, and public reviews and names an API key. The adamamer20 paper server searches arXiv, PubMed, bioRxiv, medRxiv, and related indexes on a remote URL, and its install block does not name a secret. Use kaggle-dataset-research-mcp for a dataset record, huggingface-model-research-mcp for a model or dataset card, and wikipedia-source-research-mcp for an article and its references.",
    decision_zh:
      "academic-paper-research-mcp 读取论文元数据、参考文献和公开评审，并写了 API Key。adamamer20 的论文服务器在远程地址上搜索 arXiv、PubMed、bioRxiv、medRxiv 及相关索引，安装块没有列出密钥。数据集记录用 kaggle-dataset-research-mcp。模型或数据集卡片用 huggingface-model-research-mcp。文章和参考文献用 wikipedia-source-research-mcp。",
    ids: [
      "siopenany/academic-paper-research-mcp",
      "adamamer20/adamamer20-paper-search-mcp-openai",
      "siopenany/kaggle-dataset-research-mcp",
      "siopenany/huggingface-model-research-mcp",
      "siopenany/wikipedia-source-research-mcp",
    ],
  },
  {
    slug: "database-sql",
    title_en: "SQL database MCP servers",
    title_zh: "SQL 数据库 MCP",
    lede_en: "These listings connect to PostgreSQL, MySQL, SQLite, ClickHouse, DuckDB, or MotherDuck. They are not a hosted app platform.",
    lede_zh: "这些条目连接 PostgreSQL、MySQL、SQLite、ClickHouse、DuckDB 或 MotherDuck。它们不是托管应用平台。",
    card_en: "Query PostgreSQL, MySQL, SQLite, ClickHouse, DuckDB, or MotherDuck.",
    card_zh: "查询 PostgreSQL、MySQL、SQLite、ClickHouse、DuckDB 或 MotherDuck。",
    decision_en:
      "DBHub is the row that names PostgreSQL, MySQL, and SQLite in one process and names a database URL. The two haymon-ai rows also name SQL databases. ClickHouse and MotherDuck are separate local commands for those engines. Neon is a hosted MCP URL for a Neon database, and its install block does not name a secret.",
    decision_zh:
      "DBHub 这一行写明一个进程连接 PostgreSQL、MySQL 和 SQLite，并写了数据库地址。两个 haymon-ai 条目也写了 SQL 数据库。ClickHouse 和 MotherDuck 是各自引擎的本地命令。Neon 是 Neon 数据库的托管 MCP 地址，安装块没有列出密钥。",
    ids: [
      "bytebase/dbhub",
      "haymon-ai/database",
      "haymon-ai/dbmcp",
      "clickhouse/mcp-clickhouse",
      "motherduckdb/mcp-server-motherduck",
      "neondatabase/mcp-server-neon",
    ],
  },
  {
    slug: "cloud-infrastructure",
    title_en: "Cloud and infrastructure MCP servers",
    title_zh: "云与基础设施 MCP",
    lede_en: "These listings talk to Cloudflare, Terraform, or a Kubernetes control plane. They are not a general web host review.",
    lede_zh: "这些条目连接 Cloudflare、Terraform 或 Kubernetes 控制面。它们不是泛泛的主机评测。",
    card_en: "Cloudflare, Terraform, or Kubernetes operations named in the listing.",
    card_zh: "条目写明的 Cloudflare、Terraform 或 Kubernetes 操作。",
    decision_en:
      "cloudflare/mcp and hashicorp/terraform-mcp-server are hosted URLs, and their install blocks do not name a secret. Ankra's listing says it deploys and operates Kubernetes clusters. American Cloud's listing says it manages that provider's VMs and Kubernetes and names an API key. Pick the row whose product name matches the account you already have.",
    decision_zh:
      "cloudflare/mcp 和 hashicorp/terraform-mcp-server 是托管地址，安装块没有列出密钥。Ankra 的条目写的是部署和操作 Kubernetes 集群。American Cloud 的条目写的是管理该服务商的虚拟机和 Kubernetes，并写了 API Key。选产品名称和你已有账号一致的那一行。",
    ids: ["cloudflare/mcp", "hashicorp/terraform-mcp-server", "ankraio/platform", "american-cloud/mcp"],
  },
  {
    slug: "email-automation",
    title_en: "Email campaign MCP servers",
    title_zh: "邮件活动 MCP",
    lede_en: "These listings run cold email, warm-up, or campaign sending. The lookup page is separate and does not send mail.",
    lede_zh: "这些条目运行冷邮件、预热或活动发送。查找页是另一页，那一页不发信。",
    card_en: "Cold email, mailbox warm-up, or campaign sending.",
    card_zh: "冷邮件、邮箱预热或活动发送。",
    decision_en:
      "Pipefire's listing names SPF, DKIM, DMARC, and campaigns. Acquisity's listing names cold email campaigns and an SDR inbox. emailwarmup's listing names mailbox warm-up and cold email. These are not the lookup servers on the email page. Read each row's key cell before connecting a mailbox.",
    decision_zh:
      "Pipefire 的条目写了 SPF、DKIM、DMARC 和活动。Acquisity 的条目写了冷邮件活动和 SDR 收件箱。emailwarmup 的条目写了邮箱预热和冷邮件。它们不是邮箱查找页上的那几台。连接邮箱之前先看每一行的密钥格。",
    ids: ["mikelovatt/pipefire", "acquisity/mcp", "agent-operating-system/emailwarmup"],
  },
  {
    slug: "travel-research",
    title_en: "Travel research MCP servers",
    title_zh: "出行研究 MCP",
    lede_en: "These listings read flight, rail, stay, or destination results for criteria you supply. They do not buy a ticket.",
    lede_zh: "这些条目按你给出的条件读取航班、铁路、住宿或目的地结果。它们不购票。",
    card_en: "Flights, rail, stays, or destination reviews for criteria you supply.",
    card_zh: "按你给出的条件读取航班、铁路、住宿或目的地点评。",
    decision_en:
      "Use flight-fare-research-mcp for an itinerary quote, airport-flight-status-research-mcp for an airport board, eurostar-fare-research-mcp for a rail quote, airbnb-listing-research-mcp for a stay search, and tripadvisor-travel-research-mcp for destination reviews. They name an API key and do not complete a booking.",
    decision_zh:
      "行程报价用 flight-fare-research-mcp。机场航班板用 airport-flight-status-research-mcp。铁路报价用 eurostar-fare-research-mcp。住宿搜索用 airbnb-listing-research-mcp。目的地点评用 tripadvisor-travel-research-mcp。它们写了 API Key，也不完成预订。",
    ids: [
      "siopenany/flight-fare-research-mcp",
      "siopenany/airport-flight-status-research-mcp",
      "siopenany/eurostar-fare-research-mcp",
      "siopenany/airbnb-listing-research-mcp",
      "siopenany/tripadvisor-travel-research-mcp",
    ],
  },
  {
    slug: "local-business",
    title_en: "Local business and property MCP servers",
    title_zh: "本地商家与房产 MCP",
    lede_en: "These listings read a map listing, a restaurant review, or a property record you can point at.",
    lede_zh: "这些条目读取你能指到的地图商家、餐厅点评或房产记录。",
    card_en: "Map listings, restaurant reviews, or property records.",
    card_zh: "地图商家、餐厅点评或房产记录。",
    decision_en:
      "Use google-maps-business-research-mcp for a place listing, restaurant-review-research-mcp for reviews and availability, zillow-property-research-mcp for a residential listing, and commercial-property-research-mcp for a commercial listing. They name an API key.",
    decision_zh:
      "地点列表用 google-maps-business-research-mcp。点评和可订信息用 restaurant-review-research-mcp。住宅房源用 zillow-property-research-mcp。商业房源用 commercial-property-research-mcp。它们写了 API Key。",
    ids: [
      "siopenany/google-maps-business-research-mcp",
      "siopenany/restaurant-review-research-mcp",
      "siopenany/zillow-property-research-mcp",
      "siopenany/commercial-property-research-mcp",
    ],
  },
  {
    slug: "social-research",
    title_en: "Social post research MCP servers",
    title_zh: "社交内容研究 MCP",
    lede_en: "These listings search public posts or profiles on YouTube, Instagram, TikTok, Reddit, Weibo, or X. They do not publish a post.",
    lede_zh: "这些条目搜索 YouTube、Instagram、TikTok、Reddit、微博或 X 上的公开帖子或资料。它们不发帖。",
    card_en: "Public posts or profiles on YouTube, Instagram, TikTok, Reddit, Weibo, or X.",
    card_zh: "YouTube、Instagram、TikTok、Reddit、微博或 X 上的公开帖子或资料。",
    decision_en:
      "Pick the row whose product name is the network you need. youtube-content-research-mcp, instagram-content-research-mcp, tiktok-content-research-mcp, reddit-hn-painpoint-mcp, weibo-topic-research-mcp, and x-social-research-mcp each name that network. Xiaohongshu and Douyin have their own task pages. These rows name an API key and do not publish.",
    decision_zh:
      "选产品名称就是你要的那个网络的一行。youtube、instagram、tiktok、reddit-hn、weibo 和 x-social 各自写了对应网络。小红书和抖音有单独的任务页。这些行写了 API Key，也不发帖。",
    ids: [
      "siopenany/youtube-content-research-mcp",
      "siopenany/instagram-content-research-mcp",
      "siopenany/tiktok-content-research-mcp",
      "siopenany/reddit-hn-painpoint-mcp",
      "siopenany/weibo-topic-research-mcp",
      "siopenany/x-social-research-mcp",
    ],
  },
  {
    slug: "news-research",
    title_en: "News and reference MCP servers",
    title_zh: "新闻与资料 MCP",
    lede_en: "These listings search news, a Wikipedia article, or a Reddit and Hacker News thread. They keep the source next to the hit.",
    lede_zh: "这些条目搜索新闻、维基百科文章，或 Reddit 和 Hacker News 讨论。命中旁边保留来源。",
    card_en: "News search, a Wikipedia article, or a public discussion thread.",
    card_zh: "新闻搜索、维基百科文章或公开讨论帖。",
    decision_en:
      "Use news-source-research-mcp for a news search or RSS source. Use wikipedia-source-research-mcp when you need the article and its references. Use reddit-hn-painpoint-mcp for a Reddit or Hacker News thread. They name an API key.",
    decision_zh:
      "新闻搜索或 RSS 来源用 news-source-research-mcp。需要文章和参考文献时用 wikipedia-source-research-mcp。Reddit 或 Hacker News 讨论用 reddit-hn-painpoint-mcp。它们写了 API Key。",
    ids: [
      "siopenany/news-source-research-mcp",
      "siopenany/wikipedia-source-research-mcp",
      "siopenany/reddit-hn-painpoint-mcp",
    ],
  },
  {
    slug: "job-search",
    title_en: "Job search MCP servers",
    title_zh: "职位搜索 MCP",
    lede_en: "These listings search public job posts, remote-job listings, or company hiring signals. Apply Guy's listing says it can also submit an application.",
    lede_zh: "这些条目搜索公开职位、远程职位列表，或公司招聘信号。Apply Guy 的条目写明还可以提交申请。",
    card_en: "Public job posts, remote-job listings, or company hiring signals.",
    card_zh: "公开职位、远程职位列表，或公司招聘信号。",
    decision_en:
      "remote-job-research-mcp reads public remote-job listings for a role and location. hiring-signal-research-mcp reads company hiring signals. Apply Guy's listing says it searches jobs and can submit an application. GWIX's listing names pay, hiring, and workforce notes. The OpenAny rows name an API key for the data tools.",
    decision_zh:
      "remote-job-research-mcp 按职位和地点读取公开远程职位。hiring-signal-research-mcp 读取公司招聘信号。Apply Guy 的条目写明搜索职位并可以提交申请。GWIX 的条目写了薪酬、招聘和劳动力说明。OpenAny 那几行的数据工具写了 API Key。",
    ids: [
      "siopenany/remote-job-research-mcp",
      "siopenany/hiring-signal-research-mcp",
      "applyguy/apply-guy",
      "gwix-ai/gwix",
    ],
  },
  {
    slug: "computer-use",
    title_en: "Computer use MCP servers",
    title_zh: "电脑操作 MCP",
    lede_en: "These listings drive a Windows desktop, local files and processes, or a computer-use session. They are not a browser-only snapshot tool.",
    lede_zh: "这些条目驱动 Windows 桌面、本机文件和进程，或一次电脑操作会话。它们不是只做浏览器快照的工具。",
    card_en: "Windows desktop control, local files and processes, or computer use.",
    card_zh: "Windows 桌面控制、本机文件和进程，或电脑操作。",
    decision_en:
      "Windows-MCP drives a Windows desktop with uvx windows-mcp. DesktopCommanderMCP reads local files, runs processes, and manages terminal sessions. Auten's listing says it covers computer use for Claude Code, Codex, Cursor, or any MCP client, including the computer and Android.",
    decision_zh:
      "Windows-MCP 用 uvx windows-mcp 驱动 Windows 桌面。DesktopCommanderMCP 读取本机文件、运行进程并管理终端会话。Auten 的条目写的是给 Claude Code、Codex、Cursor 或任意 MCP 客户端做电脑操作，包括本机和 Android。",
    ids: ["cursortouch/windows-mcp", "wonderwhy-er/desktopcommandermcp", "auten-ai/mcp"],
  },
  {
    slug: "github",
    title_en: "GitHub MCP servers",
    title_zh: "GitHub MCP 服务器",
    lede_en: "These listings connect to GitHub's hosted MCP, research public repositories, draw a repository diagram, or scan a GitHub repository.",
    lede_zh: "这些条目连接 GitHub 托管 MCP、研究公开仓库、画仓库结构图，或扫描一个 GitHub 仓库。",
    card_en: "GitHub's hosted MCP, repository research, diagrams, or a repository scan.",
    card_zh: "GitHub 托管 MCP、仓库研究、结构图或仓库扫描。",
    decision_en:
      "github/github-mcp-server is GitHub's hosted MCP URL. github-repository-research-mcp reads public repository samples and names an API key. GitDiagram reads architecture diagrams for public repositories. Sekura scans a GitHub repository for vulnerabilities.",
    decision_zh:
      "github/github-mcp-server 是 GitHub 的托管 MCP 地址。github-repository-research-mcp 读取公开仓库样本并写了 API Key。GitDiagram 读取公开仓库的结构图。Sekura 扫描 GitHub 仓库里的漏洞。",
    ids: [
      "github/github-mcp-server",
      "siopenany/github-repository-research-mcp",
      "ahmedkhaleel2004/gitdiagram",
      "sekuraai/sekura",
    ],
    indexable: false,
  },
  {
    slug: "slack",
    title_en: "Slack MCP servers",
    title_zh: "Slack MCP 服务器",
    lede_en: "These listings name Slack in the summary: agent chat in Slack, messages across networks that include Slack, or customer context from Slack.",
    lede_zh: "这些条目的摘要写了 Slack：在 Slack 里和 Agent 对话、读取包含 Slack 的消息，或从 Slack 取客户上下文。",
    card_en: "Slack agent chat, Slack messages, or Slack customer context.",
    card_zh: "Slack 里的 Agent 对话、Slack 消息，或 Slack 客户上下文。",
    decision_en:
      "Slackline chats with agents from Slack. Chesly reads messages on networks that include Slack. Backengine reads customer context from Slack, email, transcripts, and tickets.",
    decision_zh:
      "Slackline 从 Slack 和 Agent 对话。Chesly 读取包含 Slack 的消息网络。Backengine 从 Slack、邮件、转录和工单读取客户上下文。",
    ids: ["wakeshift/slackline", "chesly-app/chesly", "backengine-ai/backengine-mcp"],
    indexable: false,
  },
  {
    slug: "notion",
    title_en: "Notion MCP servers",
    title_zh: "Notion MCP 服务器",
    lede_en: "These listings query or edit Notion pages, or connect Notion with other workspace tools.",
    lede_zh: "这些条目查询或编辑 Notion 页面，或把 Notion 和其他工作区工具接在一起。",
    card_en: "Notion pages, workspaces, or a gateway that includes Notion.",
    card_zh: "Notion 页面、工作区，或包含 Notion 的网关。",
    decision_en:
      "makenotion/notion-mcp-server is the self-hosted Notion MCP. Foreverworks Notion searches and writes workspaces. DataToRAG is a hosted gateway that names Notion.",
    decision_zh:
      "makenotion/notion-mcp-server 是自托管的 Notion MCP。Foreverworks Notion 搜索并写入工作区。DataToRAG 是写了 Notion 的托管网关。",
    ids: ["makenotion/notion-mcp-server", "foreverworks/notion", "datatorag/mcp-gateway"],
    indexable: false,
  },
  {
    slug: "postgres",
    title_en: "Postgres MCP servers",
    title_zh: "Postgres MCP 服务器",
    lede_en: "These listings inspect Postgres schemas, run SQL, or query PostgreSQL through a local process.",
    lede_zh: "这些条目查看 Postgres 结构、运行 SQL，或通过本地进程查询 PostgreSQL。",
    card_en: "Inspect Postgres, run SQL, or query PostgreSQL locally.",
    card_zh: "查看 Postgres、运行 SQL，或在本地查询 PostgreSQL。",
    decision_en:
      "postgres-mcp inspects schemas, runs SQL, and reviews query plans. PostgreSQL Sharp MCP lists databases and keeps SQL read-only by default. DBHub names PostgreSQL among the databases one process can query. Kaiva Postgres is a read-only PostgreSQL server.",
    decision_zh:
      "postgres-mcp 查看结构、运行 SQL 并复查查询计划。PostgreSQL Sharp MCP 列出数据库，默认只读。DBHub 写明一个进程可以查询 PostgreSQL。Kaiva Postgres 是只读的 PostgreSQL 服务器。",
    ids: [
      "crystaldba/postgres-mcp",
      "codegiveness/postgresql-sharp-mcp",
      "bytebase/dbhub",
      "ai-kaiva/postgres",
    ],
    indexable: false,
  },
  {
    slug: "developer-research",
    title_en: "Developer research MCP servers",
    title_zh: "开发者研究 MCP 服务器",
    lede_en: "These listings search Stack Overflow questions, Wikipedia articles, scholarly papers, or Reddit and Hacker News threads.",
    lede_zh: "这些条目搜索 Stack Overflow 问题、维基百科文章、学术论文，或 Reddit 和 Hacker News 讨论。",
    card_en: "Stack Overflow, Wikipedia, papers, or Reddit and Hacker News.",
    card_zh: "Stack Overflow、维基百科、论文，或 Reddit 与 Hacker News。",
    decision_en:
      "stackoverflow-question-research-mcp searches questions by tag. wikipedia-source-research-mcp reads an article and its references. academic-paper-research-mcp reads paper metadata. reddit-hn-painpoint-mcp searches Reddit and Hacker News threads.",
    decision_zh:
      "stackoverflow-question-research-mcp 按标签搜索问题。wikipedia-source-research-mcp 读取文章和参考文献。academic-paper-research-mcp 读取论文元数据。reddit-hn-painpoint-mcp 搜索 Reddit 和 Hacker News 讨论。",
    ids: [
      "siopenany/stackoverflow-question-research-mcp",
      "siopenany/wikipedia-source-research-mcp",
      "siopenany/academic-paper-research-mcp",
      "siopenany/reddit-hn-painpoint-mcp",
    ],
    indexable: false,
  },
  {
    slug: "gmail",
    title_en: "Gmail and mailbox MCP servers",
    title_zh: "Gmail 与邮箱 MCP 服务器",
    lede_en: "These listings search or work in Gmail or other IMAP mailboxes. They are not the email-lookup page.",
    lede_zh: "这些条目在 Gmail 或其他 IMAP 邮箱里搜索或处理邮件。它们不是邮箱查找页。",
    card_en: "Gmail, Google Workspace mail, or IMAP mailboxes.",
    card_zh: "Gmail、Google Workspace 邮件，或 IMAP 邮箱。",
    decision_en:
      "Foreverworks Google works in Gmail with Calendar and Drive. Multi Mail reads Gmail and other IMAP mailboxes. FGAC reads multiple Gmail accounts under deny-by-default rules.",
    decision_zh:
      "Foreverworks Google 在 Gmail 以及日历和云端硬盘里工作。Multi Mail 读取 Gmail 和其他 IMAP 邮箱。FGAC 按默认拒绝的规则读取多个 Gmail 账号。",
    ids: ["foreverworks/google", "lumman-lab/mail", "fgac-ai/fgac"],
    indexable: false,
  },
];

const faqEn = [
  {
    q: "Does the first row outrank the others because of who published it?",
    a: "No. Rows are ordered by how complete the listing is, then by the date it was added. A publisher name does not move a row.",
  },
  {
    q: "Where is the price?",
    a: "Only where the listing states one. A missing price means this page does not know it.",
  },
];

const faqZh = [
  {
    q: "靠前的那一行是因为发布方吗？",
    a: "不是。行序先看条目写全了多少，再看收录日期。发布方名称不会把一行提前。",
  },
  {
    q: "价格在哪里？",
    a: "只有条目写了价格才出现。没有价格，表示本页不知道。",
  },
];

export function intentCollections(): CollectionDef[] {
  const listings = allListings();
  return TASKS.map((task) => {
    const members = task.ids.map((id) => {
      const [owner, slug] = id.split("/");
      const server = listings.find((item) => item.owner === owner && item.slug === slug);
      if (!server) throw new Error(`Missing server for /best/${task.slug}/: ${id}`);
      const limits = (server.limits_en ?? []).slice(0, 2).join(" ");
      return {
        id,
        fit_en: server.summary_en,
        fit_zh: server.summary_zh || "见英文摘要。",
        note_en: limits ? `${server.summary_en} ${limits}` : server.summary_en,
        note_zh: server.summary_zh || "这条收录没有中文摘要。说明以英文摘要和条目里的限制为准。",
      };
    });
    if (members.length < 3) throw new Error(`/best/${task.slug}/ has fewer than 3 servers`);
    return {
      slug: task.slug,
      title_en: task.title_en,
      title_zh: task.title_zh,
      lede_en: task.lede_en,
      lede_zh: task.lede_zh,
      card_en: task.card_en,
      card_zh: task.card_zh,
      updated: "2026-12-13",
      members,
      criteria_en: criteriaEn,
      criteria_zh: criteriaZh,
      faq_en: faqEn,
      faq_zh: faqZh,
      decision_en: task.decision_en,
      decision_zh: task.decision_zh,
      indexable: task.indexable,
    };
  });
}
