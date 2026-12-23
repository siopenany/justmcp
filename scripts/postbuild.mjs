import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { checkInternalLinks } from "./check-internal-links.mjs";
import { writeMcpCatalog } from "./lib/mcp-catalog.mjs";
import { ROOT, walkListings } from "./lib/rules.mjs";

const dist = path.join(ROOT, "dist");
const noindex = process.env.SITE_NOINDEX === "true";

execSync("npx pagefind --site dist", { cwd: ROOT, stdio: "inherit" });

const headers = [
  "/feeds/new.xml",
  "  Content-Type: application/atom+xml; charset=utf-8",
  "  X-Content-Type-Options: nosniff",
  "",
  "/feed.xml",
  "  Content-Type: application/atom+xml; charset=utf-8",
  "  X-Content-Type-Options: nosniff",
  "",
  "/zh/feed.xml",
  "  Content-Type: application/atom+xml; charset=utf-8",
  "  X-Content-Type-Options: nosniff",
  "",
  "/api/v1/*",
  "  Access-Control-Allow-Origin: *",
  "  Access-Control-Allow-Methods: GET, HEAD, OPTIONS",
  "  X-Content-Type-Options: nosniff",
  "",
  "/submit.md",
  "  X-Robots-Tag: noindex",
  "",
  "/search",
  "  X-Robots-Tag: noindex",
  "",
  "/search/",
  "  X-Robots-Tag: noindex",
  "",
  "/zh/search",
  "  X-Robots-Tag: noindex",
  "",
  "/zh/search/",
  "  X-Robots-Tag: noindex",
  "",
];
if (noindex) {
  headers.push("/*", "  X-Robots-Tag: noindex, nofollow", "");
}
fs.writeFileSync(path.join(dist, "_headers"), `${headers.join("\n")}\n`);

function walk(dir) {
  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) count += walk(full);
    else count += 1;
  }
  return count;
}

const files = walk(dist);
const sample = fs.readFileSync(path.join(dist, "servers/siopenany/competitor-seo-research-mcp/index.html"), "utf8");
const thirdDirs = fs
  .readdirSync(path.join(dist, "servers"))
  .filter((name) => name !== "siopenany");
if (thirdDirs.length === 0) throw new Error("Expected a registry-imported sample in dist/servers");
const thirdOwner = thirdDirs[0];
const thirdSlug = fs.readdirSync(path.join(dist, "servers", thirdOwner))[0];
const thirdHtml = fs.readFileSync(path.join(dist, "servers", thirdOwner, thirdSlug, "index.html"), "utf8");
const main = (html) => html.split("<main")[1]?.split("</main>")[0] ?? "";
const thirdMain = main(thirdHtml)
  .replaceAll("https://justmcp.openany.si/badges/", "")
  .replaceAll("https://justmcp.openany.si/badge.svg", "")
  .replaceAll("https://justmcp.openany.si/servers/", "")
  .replaceAll("https%3A%2F%2Fjustmcp.openany.si%2Fbadge.svg", "")
  .replaceAll("https%3A%2F%2Fjustmcp.openany.si%2Fservers%2F", "")
  .replaceAll("https%3A%2F%2Fjustmcp.openany.si%2Fskills%2F", "");
if (thirdMain.includes("openany.si")) {
  throw new Error("Third-party page main content links to openany.si");
}
if (!sample.includes('id="about-openany"')) throw new Error("First-party page is missing the OpenAny note");
if (noindex && !sample.includes("noindex")) {
  throw new Error("Expected noindex while the launch flag is on");
}
if (!noindex && sample.includes("noindex, nofollow")) {
  throw new Error("Site-wide noindex is still on a real listing page");
}
if (!fs.existsSync(path.join(dist, "zh/servers/siopenany/competitor-seo-research-mcp/index.html"))) {
  throw new Error("Missing Chinese page for a first-party server");
}
if (fs.existsSync(path.join(dist, "zh/servers", thirdOwner, thirdSlug, "index.html"))) {
  throw new Error("Community listing without Chinese copy should not have a Chinese page");
}
const thinFile = path.join(ROOT, "servers/buildonce-ai/ai-pages.json");
const thinData = JSON.parse(fs.readFileSync(thinFile, "utf8"));
if (thinData.thin !== true) throw new Error("Expected buildonce-ai/ai-pages to stay a thin fixture");
const thinHtml = fs.readFileSync(path.join(dist, "servers/buildonce-ai/ai-pages/index.html"), "utf8");
if (!thinHtml.includes("noindex")) throw new Error("Thin listing should stay noindex");
if (fs.existsSync(path.join(dist, "zh/servers/buildonce-ai/ai-pages/index.html"))) {
  throw new Error("Thin listing should not have a Chinese page");
}
const robots = fs.readFileSync(path.join(dist, "robots.txt"), "utf8");
if (robots.includes("Disallow:")) throw new Error("robots.txt must allow crawlers");
if (!robots.includes("Allow: /")) throw new Error("robots.txt is missing Allow");
if (!robots.includes("Sitemap: https://justmcp.openany.si/sitemap.xml")) {
  throw new Error("robots.txt is missing sitemap.xml");
}
for (const file of [
  "llms.txt",
  "llms-full.txt",
  "listings.json",
  "sitemap.xml",
  "collections/index.html",
  "api/index.html",
  "zh/api/index.html",
]) {
  if (!fs.existsSync(path.join(dist, file))) throw new Error(`Missing ${file}`);
}
const llms = fs.readFileSync(path.join(dist, "llms.txt"), "utf8");
if (!llms.startsWith("# JustMCP")) throw new Error("llms.txt missing title");
if (/marketplace/i.test(llms)) throw new Error("llms.txt must not say marketplace");
if (!llms.includes("https://justmcp.openany.si/mcp")) throw new Error("llms.txt must point agents at /mcp");
if (!llms.includes("https://justmcp.openany.si/api/v1/servers.json")) throw new Error("llms.txt must link the JSON API");
const apiPage = fs.readFileSync(path.join(dist, "api/index.html"), "utf8");
if (!apiPage.includes("search_mcp_servers")) throw new Error("/api/ is missing the search tool name");
if (!apiPage.includes("Connect your agent")) throw new Error("/api/ is missing the Connect your agent section");
const zhApi = fs.readFileSync(path.join(dist, "zh/api/index.html"), "utf8");
if (!zhApi.includes('content="noindex, follow"') && !zhApi.includes("noindex")) {
  throw new Error("Chinese /api/ page should be noindex");
}
for (const file of ["sitemap.xml", "sitemap-core.xml", "sitemap-servers.xml", "sitemap-skills.xml", "sitemap-guides.xml"]) {
  const sitemap = fs.readFileSync(path.join(dist, file), "utf8");
  if (!sitemap.includes("<lastmod>")) throw new Error(`${file} is missing lastmod`);
  if (sitemap.includes("/feed.xml") || sitemap.includes("/feeds/new.xml")) throw new Error(`${file} includes the Atom feed`);
  if (
    sitemap.includes("https://justmcp.openany.si/weekly/") ||
    sitemap.includes("https://justmcp.openany.si/zh/weekly/")
  ) {
    throw new Error(`${file} includes a weekly digest URL while DIGEST_FORCE_NOINDEX is on`);
  }
  const later = JSON.parse(fs.readFileSync(path.join(ROOT, "data/index-later.json"), "utf8"));
  for (const row of later.pages || []) {
    if (row?.hold === false || !row?.path) continue;
    if (sitemap.includes(`https://justmcp.openany.si${row.path}`) || sitemap.includes(`https://justmcp.openany.si/zh${row.path}`)) {
      throw new Error(`${file} includes held archive ${row.path}`);
    }
  }
}
for (const feedFile of ["feed.xml", "zh/feed.xml", "feeds/new.xml"]) {
  const feedPath = path.join(dist, feedFile);
  if (!fs.existsSync(feedPath)) throw new Error(`Missing ${feedFile}`);
  const feed = fs.readFileSync(feedPath, "utf8");
  if (!feed.includes("<feed xmlns=\"http://www.w3.org/2005/Atom\">")) throw new Error(`${feedFile} is not an Atom feed`);
  if (feed.includes("<html")) throw new Error(`${feedFile} must not be an HTML page`);
  if (/marketplace/i.test(feed)) throw new Error(`${feedFile} must not say marketplace`);
}
const builtHeaders = fs.readFileSync(path.join(dist, "_headers"), "utf8");
if (!builtHeaders.includes("/feed.xml") || !builtHeaders.includes("/zh/feed.xml") || !builtHeaders.includes("application/atom+xml")) {
  throw new Error("_headers is missing the Atom content type");
}
const newPage = fs.readFileSync(path.join(dist, "new/index.html"), "utf8");
if (!newPage.includes('rel="alternate" type="application/atom+xml"')) throw new Error("/new/ is missing the Atom link");
if (!newPage.includes('href="/feed.xml"')) throw new Error("/new/ is missing the feed link");
if (newPage.includes('content="noindex, follow"')) throw new Error("/new/ should be indexable");
const zhNewPage = fs.readFileSync(path.join(dist, "zh/new/index.html"), "utf8");
if (!zhNewPage.includes('href="/zh/feed.xml"')) throw new Error("/zh/new/ is missing the Chinese feed link");
const archiveDirs = fs.existsSync(path.join(dist, "new"))
  ? fs.readdirSync(path.join(dist, "new")).filter((name) => /^\d{4}-w\d{2}$/.test(name))
  : [];
if (archiveDirs.length === 0) throw new Error("Missing /new/YYYY-wNN/ archive pages");
const laterPages = JSON.parse(fs.readFileSync(path.join(ROOT, "data/index-later.json"), "utf8")).pages || [];
const held = new Set(laterPages.filter((row) => row?.hold !== false && row?.path).map((row) => row.path));
for (const slug of archiveDirs) {
  const pathName = `/new/${slug}/`;
  for (const page of [`new/${slug}/index.html`, `zh/new/${slug}/index.html`]) {
    const html = fs.readFileSync(path.join(dist, page), "utf8");
    if (held.has(pathName) && !html.includes('content="noindex, follow"')) {
      throw new Error(`${page} should stay noindex until the daily index budget releases it`);
    }
  }
}
for (const page of ["weekly/index.html", "weekly/2026-W50/index.html", "weekly/2026-W51/index.html", "zh/weekly/index.html", "zh/weekly/2026-W50/index.html", "zh/weekly/2026-W51/index.html"]) {
  const html = fs.readFileSync(path.join(dist, page), "utf8");
  if (!html.includes('content="noindex, follow"')) throw new Error(`${page} should be noindex while DIGEST_FORCE_NOINDEX is on`);
}
const home = fs.readFileSync(path.join(dist, "index.html"), "utf8");
if (!home.includes('rel="alternate" type="application/atom+xml"')) throw new Error("Home is missing the Atom link");
if (!home.includes("https://justmcp.openany.si/feed.xml")) throw new Error("Home is missing /feed.xml");
const robotsSitemap = fs.readFileSync(path.join(dist, "robots.txt"), "utf8");
if (robotsSitemap.includes("sitemap-index.xml")) throw new Error("robots.txt should list sitemap.xml only");
const stripeHub = fs.readFileSync(path.join(dist, "mcp/stripe/index.html"), "utf8");
if (stripeHub.includes('content="noindex, follow"')) throw new Error("Stripe hub should be indexable");
if (!stripeHub.includes("https://mcp.stripe.com")) throw new Error("Stripe hub is missing the hosted URL");
const zhStripeHub = fs.readFileSync(path.join(dist, "zh/mcp/stripe/index.html"), "utf8");
if (zhStripeHub.includes('content="noindex, follow"')) throw new Error("Chinese Stripe hub should be indexable");
const stackHub = fs.readFileSync(path.join(dist, "mcp/stackoverflow/index.html"), "utf8");
if (!stackHub.includes('content="noindex, follow"')) throw new Error("Thin Stack Overflow hub should stay noindex");
if (!stackHub.includes("not published by Stack Overflow")) throw new Error("Stack Overflow hub should say the listing is unofficial");
const labsHub = fs.readFileSync(path.join(dist, "authors/vercel-labs/index.html"), "utf8");
if (labsHub.includes('content="noindex, follow"')) throw new Error("vercel-labs hub should be indexable");
if (!labsHub.includes("/skills/react-best-practices/")) throw new Error("vercel-labs hub is missing react-best-practices");
const guidesSitemap = fs.readFileSync(path.join(dist, "sitemap-guides.xml"), "utf8");
if (!guidesSitemap.includes("https://justmcp.openany.si/mcp/stripe/")) throw new Error("sitemap-guides.xml is missing the Stripe hub");
if (guidesSitemap.includes("https://justmcp.openany.si/mcp/stackoverflow/")) throw new Error("sitemap-guides.xml includes the thin Stack Overflow hub");
if (!guidesSitemap.includes("https://justmcp.openany.si/authors/vercel-labs/")) throw new Error("sitemap-guides.xml is missing the vercel-labs hub");
const catalogInfo = writeMcpCatalog();
if (catalogInfo.servers < 1) throw new Error("MCP catalog is empty");
execSync("node --experimental-strip-types scripts/write-registry-catalog.ts", { cwd: ROOT, stdio: "inherit" });
execSync("node --experimental-strip-types scripts/write-public-api.ts", { cwd: ROOT, stdio: "inherit" });
for (const file of [
  "api/v1/servers.json",
  "api/v1/skills.json",
  "api/v1/categories.json",
  "api/v1/servers/siopenany/competitor-seo-research-mcp.json",
]) {
  if (!fs.existsSync(path.join(dist, file))) throw new Error(`Missing ${file}`);
}
const serversIndex = JSON.parse(fs.readFileSync(path.join(dist, "api/v1/servers.json"), "utf8"));
if (!Array.isArray(serversIndex.servers) || serversIndex.servers.length < 1) {
  throw new Error("api/v1/servers.json is empty");
}
const sampleServer = serversIndex.servers[0];
for (const key of ["id", "name", "summary", "category", "tags", "transport", "install", "repo", "url"]) {
  if (!(key in sampleServer)) throw new Error(`api/v1/servers.json is missing ${key}`);
}
if (!fs.existsSync(path.join(dist, "submit.md"))) throw new Error("submit.md missing from the build");
if (!fs.existsSync(path.join(dist, "schema/server.v1.json"))) throw new Error("schema missing from the build");

const listingIds = walkListings()
  .filter((item) => item.data)
  .map((item) => `${item.owner}/${item.slug}`)
  .sort();
fs.writeFileSync(path.join(ROOT, "worker/listing-ids.json"), `${JSON.stringify(listingIds)}\n`);

function builtServerIds(root) {
  const ids = [];
  if (!fs.existsSync(root)) return ids;
  for (const owner of fs.readdirSync(root)) {
    const ownerDir = path.join(root, owner);
    if (!fs.statSync(ownerDir).isDirectory()) continue;
    for (const slug of fs.readdirSync(ownerDir)) {
      if (fs.existsSync(path.join(ownerDir, slug, "index.html"))) ids.push(`${owner}/${slug}`);
    }
  }
  return ids;
}

const englishIds = new Set(builtServerIds(path.join(dist, "servers")));
const chineseIds = new Set(builtServerIds(path.join(dist, "zh", "servers")));
const noZhIds = [...englishIds].filter((id) => !chineseIds.has(id)).sort();
fs.writeFileSync(path.join(ROOT, "worker/no-zh-servers.json"), `${JSON.stringify(noZhIds)}\n`);

for (const file of ["favicon.ico", "favicon.svg", "apple-touch-icon.png", "badge.svg"]) {
  if (!fs.existsSync(path.join(dist, file))) throw new Error(`Missing static icon ${file}`);
}

const links = checkInternalLinks(dist);
if (links.broken > 0) {
  const sample = links.paths.slice(0, 8).join(", ");
  throw new Error(
    `Broken internal links: ${links.broken} (${links.unique} paths, ${links.zhServers} on /zh/servers/). ${sample}`,
  );
}

const stats = {
  staticFiles: files,
  siteNoindex: noindex,
  thirdPartySample: `${thirdOwner}/${thirdSlug}`,
};
fs.writeFileSync(path.join(dist, "build-stats.json"), `${JSON.stringify(stats, null, 2)}\n`);
console.log(JSON.stringify(stats));
