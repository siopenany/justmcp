import fs from "node:fs";
import path from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import type { OgCard } from "./catalog.ts";
import { contentWidth, OG_FOOTER, wrapLines } from "./text.ts";

const FONT_NAME = "Noto Sans SC";
const FONT_BYTES = 8_331_336;
const FONT_URLS = [
  "https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/SubsetOTF/SC/NotoSansSC-Regular.otf",
  "https://github.com/notofonts/noto-cjk/raw/main/Sans/SubsetOTF/SC/NotoSansSC-Regular.otf",
];

type Style = Record<string, string | number>;
interface Node {
  type: string;
  props: { style?: Style; children?: Node | Node[] | string };
}

function box(style: Style, children?: Node | Node[] | string): Node {
  return { type: "div", props: { style: { display: "flex", ...style }, children } };
}

let fontData: Buffer | null = null;

async function loadFont(): Promise<Buffer> {
  if (fontData) return fontData;
  const dir = path.resolve("node_modules/.cache/justmcp-og");
  const file = path.join(dir, "NotoSansSC-Regular.otf");
  if (fs.existsSync(file) && fs.statSync(file).size === FONT_BYTES) {
    fontData = fs.readFileSync(file);
    return fontData;
  }
  fs.mkdirSync(dir, { recursive: true });
  let last = "download failed";
  for (const url of FONT_URLS) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!response.ok) {
        last = `${url} ${response.status}`;
        continue;
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length !== FONT_BYTES) {
        last = `${url} size ${bytes.length}`;
        continue;
      }
      fs.writeFileSync(file, bytes);
      fontData = bytes;
      return bytes;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(`Could not load Noto Sans SC (${last})`);
}

function lines(text: string, fontSize: number, maxWidth: number, maxLines: number, style: Style): Node[] {
  return wrapLines(text, fontSize, maxWidth, maxLines).map((line) =>
    box({ fontSize, lineHeight: 1.25, ...style }, line),
  );
}

function pills(labels: string[]): Node | null {
  if (labels.length === 0) return null;
  return box(
    { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    labels.map((label) =>
      box(
        {
          padding: "8px 16px",
          borderRadius: 999,
          background: "#EFF6FF",
          color: "#2563EB",
          fontSize: 22,
          border: "1px solid #DBEAFE",
        },
        label,
      ),
    ),
  );
}

function cardTree(card: OgCard): Node {
  const width = contentWidth();
  const titleSize = card.kind === "index" ? 68 : 48;
  const bodySize = card.kind === "index" ? 30 : 28;
  const title = lines(card.title, titleSize, width, 2, { color: "#0F172A" });
  const description = lines(card.description, bodySize, width, 2, { color: "#334155" });
  const chip = card.kind === "server" && card.chip
    ? lines(card.chip, 22, width - 36, 1, { color: "#0F172A" })
    : [];
  const badge = pills(card.pills);
  const body: Node[] = [
    box({ flexDirection: "row", alignItems: "center", gap: 10 }, [
      box({ color: "#2563EB", fontSize: 22 }, "★"),
      box({ color: "#0F172A", fontSize: 22 }, "JustMCP"),
    ]),
  ];
  if (badge) body.push(badge);
  body.push(box({ flexDirection: "column", marginTop: 8 }, title));
  if (description.length) body.push(box({ flexDirection: "column", marginTop: 4 }, description));
  if (chip.length) {
    body.push(
      box(
        {
          alignSelf: "flex-start",
          marginTop: 8,
          padding: "10px 16px",
          borderRadius: 14,
          background: "#F8FAFC",
          border: "1px solid #DBEAFE",
        },
        chip,
      ),
    );
  }
  return box(
    {
      width: 1200,
      height: 630,
      boxSizing: "border-box",
      background: "#FFFFFF",
      color: "#0F172A",
      padding: "56px 72px",
      flexDirection: "column",
      justifyContent: "space-between",
      fontFamily: FONT_NAME,
    },
    [
      box({ flexDirection: "column", gap: 18 }, body),
      box({ flexDirection: "column", gap: 16 }, [
        box({ width: 88, height: 3, background: "#2563EB", borderRadius: 999 }),
        box({ width: "100%", height: 1, background: "#DBEAFE" }),
        box({ color: "#64748B", fontSize: 22 }, OG_FOOTER),
      ]),
    ],
  );
}

export async function renderOgPng(card: OgCard): Promise<Uint8Array> {
  const font = await loadFont();
  const svg = await satori(cardTree(card), {
    width: 1200,
    height: 630,
    fonts: [{ name: FONT_NAME, data: font, weight: 400, style: "normal" }],
  });
  const png = new Resvg(svg, { background: "#FFFFFF", fitTo: { mode: "width", value: 1200 } }).render().asPng();
  return png;
}
