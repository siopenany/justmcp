/**
 * Download a square logo into public/logos. Skip broken, tiny, or oversized results.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "./rules.mjs";

const OUT = path.join(ROOT, "public/logos");
const SIZE = 128;
const MAX_BYTES = 100 * 1024;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchBuffer(url) {
  const response = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(12_000),
    headers: { "user-agent": "justmcp-import", accept: "image/*,*/*;q=0.8" },
  });
  if (!response.ok) return null;
  const type = response.headers.get("content-type") || "";
  if (type.includes("text/html")) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 80) return null;
  return buffer;
}

async function writeSquare(buffer, fileBase) {
  let meta;
  try {
    meta = await sharp(buffer, { failOn: "none", limitInputPixels: 16_000_000 }).metadata();
  } catch {
    return null;
  }
  if (!meta.width || !meta.height || meta.width < 32 || meta.height < 32) return null;
  const png = await sharp(buffer, { failOn: "none" })
    .resize(SIZE, SIZE, { fit: "cover" })
    .png({ compressionLevel: 9 })
    .toBuffer();
  if (png.length > MAX_BYTES) return null;
  const webp = await sharp(buffer, { failOn: "none" })
    .resize(SIZE, SIZE, { fit: "cover" })
    .webp({ quality: 80 })
    .toBuffer();
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${fileBase}.png`), png);
  const result = { logo: `/logos/${fileBase}.png` };
  if (webp.length <= MAX_BYTES) {
    fs.writeFileSync(path.join(OUT, `${fileBase}.webp`), webp);
    result.logo_webp = `/logos/${fileBase}.webp`;
  }
  return result;
}

export async function saveLogo(sourceUrl, fileBase) {
  if (!sourceUrl || !/^https:\/\//.test(sourceUrl)) return null;
  try {
    const buffer = await fetchBuffer(sourceUrl);
    if (!buffer) return null;
    const saved = await writeSquare(buffer, fileBase);
    if (!saved) return null;
    return { ...saved, logo_source: sourceUrl };
  } catch {
    return null;
  }
}

function absUrl(href, base) {
  try {
    return new URL(href, base).toString();
  } catch {
    return "";
  }
}

export function iconCandidates(icons) {
  const list = Array.isArray(icons) ? icons : [];
  const ranked = [];
  for (const icon of list) {
    const src = typeof icon === "string" ? icon : icon?.src || icon?.url || "";
    if (!src.startsWith("https://")) continue;
    const sizes = String(icon?.sizes || icon?.size || "");
    const px = Math.max(...(sizes.match(/\d+/g) || ["0"]).map(Number));
    ranked.push({ src, px });
  }
  ranked.sort((a, b) => b.px - a.px);
  return [...new Set(ranked.map((item) => item.src))];
}

export async function siteIconCandidates(homepage) {
  if (!homepage || !homepage.startsWith("https://")) return [];
  let html = "";
  try {
    const response = await fetch(homepage, {
      redirect: "follow",
      signal: AbortSignal.timeout(12_000),
      headers: { "user-agent": "justmcp-import", accept: "text/html" },
    });
    if (!response.ok) return [];
    html = (await response.text()).slice(0, 200_000);
  } catch {
    return [];
  }
  const found = [];
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const rel = (tag.match(/\brel=["']([^"']+)["']/i) || [])[1] || "";
    const href = (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1] || "";
    if (!href || !/icon/i.test(rel)) continue;
    const url = absUrl(href, homepage);
    if (!url.startsWith("https://")) continue;
    const apple = /apple-touch-icon/i.test(rel);
    const sizes = (tag.match(/\bsizes=["']([^"']+)["']/i) || [])[1] || "";
    const px = Math.max(...(sizes.match(/\d+/g) || ["0"]).map(Number));
    found.push({ url, apple, px });
  }
  found.sort((a, b) => Number(b.apple) - Number(a.apple) || b.px - a.px);
  const urls = [...new Set(found.map((item) => item.url))];
  for (const pathName of ["/apple-touch-icon.png", "/favicon.ico"]) {
    const fallback = absUrl(pathName, homepage);
    if (fallback.startsWith("https://") && !urls.includes(fallback)) urls.push(fallback);
  }
  return urls.slice(0, 6);
}

export async function firstSavedLogo(fileBase, urls) {
  const seen = new Set();
  for (const url of urls) {
    if (!url || seen.has(url)) continue;
    seen.add(url);
    await sleep(80);
    const saved = await saveLogo(url, fileBase);
    if (saved) return saved;
  }
  return null;
}
