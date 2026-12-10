import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ROOT, walkListings } from "./lib/rules.mjs";

const dist = path.join(ROOT, "dist");
const noindex = process.env.SITE_NOINDEX === "true";

execSync("npx pagefind --site dist", { cwd: ROOT, stdio: "inherit" });

const headers = [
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
if (main(thirdHtml).includes("openany.si")) {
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
for (const file of ["llms.txt", "llms-full.txt", "listings.json", "sitemap.xml", "collections/index.html"]) {
  if (!fs.existsSync(path.join(dist, file))) throw new Error(`Missing ${file}`);
}
const llms = fs.readFileSync(path.join(dist, "llms.txt"), "utf8");
if (!llms.startsWith("# JustMCP")) throw new Error("llms.txt missing title");
if (/marketplace/i.test(llms)) throw new Error("llms.txt must not say marketplace");
if (!fs.existsSync(path.join(dist, "submit.md"))) throw new Error("submit.md missing from the build");
if (!fs.existsSync(path.join(dist, "schema/server.v1.json"))) throw new Error("schema missing from the build");

const listingIds = walkListings()
  .filter((item) => item.data)
  .map((item) => `${item.owner}/${item.slug}`)
  .sort();
fs.writeFileSync(path.join(ROOT, "worker/listing-ids.json"), `${JSON.stringify(listingIds)}\n`);

const stats = {
  staticFiles: files,
  siteNoindex: noindex,
  thirdPartySample: `${thirdOwner}/${thirdSlug}`,
};
fs.writeFileSync(path.join(dist, "build-stats.json"), `${JSON.stringify(stats, null, 2)}\n`);
console.log(JSON.stringify(stats));
