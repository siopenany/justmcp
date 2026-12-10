/**
 * Keyword classifier for imported MCP servers.
 * Signals: registry text, GitHub description and topics, README headings,
 * package names, and tool names. A registry-name override wins.
 */
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./rules.mjs";

export const CATEGORIES = [
  "search-scraping",
  "seo-keywords",
  "social-content",
  "ecommerce-sourcing",
  "leads-companies-jobs",
  "finance-crypto",
  "developer-tools",
  "databases-analytics",
  "browser-automation",
  "productivity",
  "research-knowledge",
  "travel-maps-property",
  "media-food-hobby",
  "other",
];

const RULES = [
  ["browser-automation", /\b(playwright|puppeteer|selenium|browser automation|headless chrome|chrome devtools|devtools protocol)\b/i, 4],
  ["databases-analytics", /\b(postgres|postgresql|mysql|mariadb|sqlite|mongodb|mongo|redis|snowflake|bigquery|clickhouse|duckdb|elasticsearch|database|data warehouse|\bsql\b|odoo|\berp\b|spreadsheet|airtable)\b/i, 3],
  ["seo-keywords", /\b(seo|keyword research|backlink|lighthouse|search console|ai[- ]search|ai visibility|brand mention|mention tracker|site audit|core web vitals|rank tracking)\b/i, 4],
  ["search-scraping", /\b(scrape|scraper|scraping|crawler|crawl|firecrawl|web search|tavily|brave search|\bserp\b|page extract|extract the page|webpage|web page)\b/i, 3],
  ["social-content", /\b(xiaohongshu|rednote|小红书|douyin|tiktok|bilibili|reddit|youtube|instagram|weibo|twitter|social post|ad campaign|ads manager|facebook ads|content calendar)\b/i, 3],
  ["ecommerce-sourcing", /\b(amazon|shopify|ebay|etsy|taobao|1688|supplier|inventory|\bsku\b|storefront|product listing|shopping|affiliate network|merchant)\b/i, 3],
  ["leads-companies-jobs", /\b(b2b lead|\bleads?\b|cold email|crm|salesforce|hubspot|recruit|hiring|job board|work email|\bsdr\b|outreach|company data|linkedin)\b/i, 3],
  ["finance-crypto", /\b(bitcoin|ethereum|solana|crypto|defi|token price|\bwallet\b|trading|stock|equity|invoice|stripe|usdc|lightning|portfolio|ticker|forex|accounting|paper[- ]trading)\b/i, 3],
  ["travel-maps-property", /\b(flight|hotel|airbnb|zillow|weather forecast|mapbox|geocod|real estate|property listing|transit|google maps)\b/i, 3],
  ["research-knowledge", /\b(arxiv|pubmed|wikipedia|scholarly|encyclopedia|\bcourse\b|\blesson\b|\bacademy\b|knowledge base|textbook|news archive)\b/i, 3],
  ["media-food-hobby", /\b(spotify|recipe|movie|music|podcast|image generat|video edit|voice clon|game review|sports|photo edit)\b/i, 3],
  ["productivity", /\b(calendars?|notion|slack|jira|linear|todoist|obsidian|docx|pdf|bookmarks?|meeting notes|presentations?|inbox|emails?|mailboxes|tasks|sms|phone calls?)\b/i, 3],
  ["developer-tools", /\b(github|gitlab|docker|kubernetes|npm|pypi|sentry|dns|domain registr|secret scan|next\.?js|supabase|debugger|ci\/cd|coding|codebase|observability|firmware|embedded|computer use|finops|cloud cost|virtual machines?|\bvms?\b)\b/i, 4],
  ["social-content", /\b(ad campaigns?|advertis|audiences?|newsletters?|social posts?)\b/i, 3],
  ["ecommerce-sourcing", /\b(product catalogs?|vendors?|checkout|marketplace|listings?|ecommerce|e-commerce)\b/i, 2],
  ["leads-companies-jobs", /\b(jobs?|resumes?|résumés?|hiring|applicants?|\bsales\b)\b/i, 2],
  ["research-knowledge", /\b(legislations?|statutes?|case law|treaties|treaty|regulatory|datasheets?|manuals?|citations?|case law)\b/i, 3],
  ["research-knowledge", /\b(docs|documentation|product docs)\b/i, 2],
  ["media-food-hobby", /\b(videos?|images?|sprites?|animations?|artwork|photos?|audio|music|logos?)\b/i, 2],
  ["developer-tools", /\b(memories|memory|security|production logs|source code|static analysis|components?|ui atoms|interfaces)\b/i, 2],
  ["social-content", /\bads\b/i, 3],
  ["databases-analytics", /\b(datasets?|schema drift|lineage|data quality)\b/i, 2],
  ["finance-crypto", /\b(escrow|payments?|invoices?|payroll)\b/i, 2],
  ["search-scraping", /\b(web search|search the web)\b/i, 2],
  ["finance-crypto", /\b(financial|equities|filings|portfolios?|banking|net worth|holdings)\b/i, 3],
  ["research-knowledge", /\b(pharmacogenom|drug.gene|\bdna\b|scientific|compounds?|supplements?|nlp|grammar|lawyer|attorney|legislature|statute|leis|papers?)\b/i, 3],
  ["social-content", /\b(publish posts|memes?|adops|prebid)\b/i, 2],
  ["leads-companies-jobs", /\b(gtm|pitches|co-founder|positioning)\b/i, 2],
  ["media-food-hobby", /\b(diagrams?|mermaid|games?|text to speech|\btts\b|3d motion|voice production)\b/i, 2],
  ["developer-tools", /\b(domain names?|publish(?:ing)? (?:a |the )?website|telegram bots?|file transfer|call graphs?|code intelligence|llm benchmark|skills registry)\b/i, 2],
  ["productivity", /\b(forms?|workflows?|whatsapp|group chat|messaging)\b/i, 2],
  ["ecommerce-sourcing", /\b(commerce|gtins?|trade estimating)\b/i, 2],
  ["seo-keywords", /\bbrand mentions?\b/i, 2],
  ["travel-maps-property", /\b(motorsports?|venue|circuit)\b/i, 2],
];

const TASKS = {
  "databases-analytics": ["database query", "sql"],
  "browser-automation": ["browser automation"],
  "search-scraping": ["web search", "page extraction"],
  "seo-keywords": ["keyword research"],
  "productivity": ["documents and calendar"],
  "social-content": ["social content research"],
  "ecommerce-sourcing": ["product research"],
  "leads-companies-jobs": ["company research"],
  "finance-crypto": ["market data"],
  "travel-maps-property": ["travel search"],
  "research-knowledge": ["reference lookup"],
  "media-food-hobby": ["media lookup"],
  "developer-tools": ["developer tools"],
  other: ["developer tools"],
};

const SPECIFICITY = [
  "browser-automation",
  "databases-analytics",
  "seo-keywords",
  "ecommerce-sourcing",
  "leads-companies-jobs",
  "finance-crypto",
  "travel-maps-property",
  "social-content",
  "search-scraping",
  "research-knowledge",
  "media-food-hobby",
  "productivity",
  "developer-tools",
  "other",
];

export function loadOverrides() {
  const file = path.join(ROOT, "src/data/category-overrides.json");
  if (!fs.existsSync(file)) return {};
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  return data.registry && typeof data.registry === "object" ? data.registry : {};
}

function pickCategory(text) {
  const scores = new Map();
  for (const [category, pattern, weight] of RULES) {
    if (pattern.test(text)) scores.set(category, (scores.get(category) || 0) + weight);
  }
  let category = "other";
  let best = 1;
  for (const [name, score] of scores) {
    if (score > best || (score === best && SPECIFICITY.indexOf(name) < SPECIFICITY.indexOf(category))) {
      best = score;
      category = name;
    }
  }
  if (best < 2) category = "other";
  return category;
}

export function classifySignals({ registryName = "", text = "", primary = "", overrides = {} } = {}) {
  const forced = overrides[registryName];
  const basis = primary || text;
  if (forced && CATEGORIES.includes(forced)) {
    return { category: forced, tasks: TASKS[forced], collection: collectionFor(forced, basis) };
  }
  let category = primary ? pickCategory(primary) : "other";
  let used = primary;
  if (category === "other") {
    used = text || primary;
    category = pickCategory(used);
  }
  return { category, tasks: TASKS[category], collection: collectionFor(category, used) };
}

export function collectionFor(category, text) {
  const hay = String(text || "");
  if (category === "seo-keywords") return "seo";
  if (category === "finance-crypto" && /crypto|bitcoin|ethereum|solana|defi|token|wallet|blockchain/i.test(hay)) return "crypto";
  if (category === "databases-analytics" && /sql|postgres|mysql|sqlite|mongo|database|redis/i.test(hay)) return "databases";
  if (category === "browser-automation") return "browser";
  if (category === "ecommerce-sourcing") return "sourcing";
  if (category === "search-scraping") return /scrap|crawl|extract|firecrawl/i.test(hay) ? "scraping" : "web-search";
  if (category === "social-content" && /xiaohongshu|rednote|小红书/i.test(hay)) return "xiaohongshu";
  if (category === "social-content" && /douyin|tiktok/i.test(hay)) return "douyin-tiktok";
  if (category === "leads-companies-jobs" && /email/i.test(hay)) return "email";
  return "";
}

const GENERIC_HEADING = /^(documentation|docs|installation|install|usage|license|licen[cs]e|contributing|overview|features|getting started|table of contents|readme|introduction|about|support|faq|changelog|credits)$/i;

export function readmeHeadings(markdown) {
  return String(markdown || "")
    .split("\n")
    .filter((line) => /^#{1,3}\s+\S/.test(line))
    .map((line) => line.replace(/^#+\s+/, "").trim())
    .filter((line) => line && !GENERIC_HEADING.test(line))
    .slice(0, 40)
    .join(" ");
}
