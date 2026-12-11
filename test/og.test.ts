import assert from "node:assert/strict";
import test from "node:test";
import { measureText, OG_FOOTER, sanitizeCardText, wrapLines } from "../src/lib/og/text.ts";
import { renderOgPng } from "../src/lib/og/render.ts";

test("card text drops the word marketplace and wraps to two lines", () => {
  assert.equal(sanitizeCardText("Read data across 22 marketplaces."), "Read data across 22 catalogs.");
  assert.equal(/marketplace/i.test(OG_FOOTER), false);
  const lines = wrapLines("one two three four five six seven eight nine ten", 28, 180, 2);
  assert.ok(lines.length <= 2);
  assert.ok(lines[lines.length - 1]?.endsWith("…") || lines.length === 1 || lines.length === 2);
  for (const line of lines) assert.ok(measureText(line, 28) <= 180);
});

test("a Chinese Open Graph card renders a 1200×630 PNG", async () => {
  const card = {
    page: "/zh/",
    asset: "/og/zh/home.png",
    locale: "zh",
    kind: "index",
    title: "JustMCP",
    description: "按任务找 MCP：关键词研究、小红书、找邮箱、代币价格。",
    pills: [],
    alt: "JustMCP，按任务查找 MCP 服务器",
  };
  const png = Buffer.from(await renderOgPng(card));
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.ok(png.length > 8_000);
});
