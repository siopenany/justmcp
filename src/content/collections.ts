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
];

export function collectionBySlug(slug: string): CollectionDef | undefined {
  return COLLECTIONS.find((item) => item.slug === slug);
}
