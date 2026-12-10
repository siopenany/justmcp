/**
 * Build servers/siopenany/*.json from the just-mcps catalog and each package README.
 * Source-only packages (not published to npm) are skipped.
 *
 *   JUST_MCPS_DIR=/path/to/just-mcps node scripts/seed-first-party.mjs
 *   node scripts/seed-first-party.mjs   # clones a sparse checkout when the dir is missing
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ROOT } from "./lib/rules.mjs";

const SECTION_CATEGORY = [
  ["Content & Social", "social-content"],
  ["Commerce, Sourcing", "ecommerce-sourcing"],
  ["SEO, GEO", "seo-keywords"],
  ["Companies, Contacts", "leads-companies-jobs"],
  ["Finance, Economics", "finance-crypto"],
  ["Travel, Property", "travel-maps-property"],
  ["Developer Tools", "developer-tools"],
  ["Science, Education", "research-knowledge"],
  ["Media, Food", "media-food-hobby"],
];

const SKIP_KEYWORDS = new Set([
  "mcp",
  "mcp-server",
  "model-context-protocol",
  "modelcontextprotocol",
  "openany",
  "claude",
  "cursor",
  "ai-agents",
  "ai",
  "agents",
  "stdio",
]);

const VERB =
  /^(Research|Search|Read|Discover|Look up|Retrieve|Check|Resolve|Pull|Fetch|Compare|Inspect|Decode|Extract|Return|Run|Load|Find|Get|Query|Track|List|Browse|Review|Scan|Parse|Convert|Monitor|Collect|Summarize|Identify|Verify|Validate|Explore|Audit)\b/i;

const EXACT = {
  "competitor-seo-research-mcp": {
    summary_en:
      "Pull ranked keywords, backlink summaries and keyword metrics for any domain to run competitor keyword-gap analysis in Claude or Cursor.",
    summary_zh: "查询任意域名的排名关键词、外链概览和关键词指标，在 Claude、Cursor 中做竞品关键词差距分析。",
    tasks: ["competitor keyword gap", "keyword research", "backlink comparison"],
  },
};

function ensureSource() {
  if (process.env.JUST_MCPS_DIR && fs.existsSync(process.env.JUST_MCPS_DIR)) {
    return process.env.JUST_MCPS_DIR;
  }
  const cached = path.join(os.tmpdir(), "just-mcps");
  if (fs.existsSync(path.join(cached, "README.md"))) return cached;
  console.log("Cloning siopenany/just-mcps (sparse)…");
  execSync(
    `git clone --depth 1 --filter=blob:none --sparse https://github.com/siopenany/just-mcps.git ${cached}`,
    { stdio: "inherit" },
  );
  execSync(
    `git sparse-checkout set --no-cone '/packages/*/README.md' '/packages/*/package.json' '/packages/*/docs/README.zh-CN.md' '/README.md'`,
    { cwd: cached, stdio: "inherit" },
  );
  return cached;
}

function section(markdown, heading) {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start < 0) return "";
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i])) {
      end = i;
      break;
    }
  }
  return lines.slice(start + 1, end).join("\n");
}

function stripMarkdown(text) {
  return text
    .replace(/!\[[^\]]*]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[`*_>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function clamp(text, max) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const word = cut.replace(/\s+\S*$/, "").replace(/[，,;:\s]+$/, "");
  return word.length >= Math.min(20, max) ? word : cut.slice(0, max);
}

function summaryEn(scope, tasks) {
  let sentence = scope.replace(/\s+/g, " ").replace(/\.$/, "").trim();
  if (!VERB.test(sentence)) sentence = `Read ${sentence}`;
  else sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  sentence = clamp(sentence, 159);
  if (!/[.!?]$/.test(sentence) && sentence.length < 160) sentence += ".";
  return sentence;
}

function summaryZh(h1) {
  const subtitle = h1
    .replace(/^#\s+/, "")
    .split("：")
    .slice(1)
    .join("：")
    .replace(/\s*MCP\s*$/u, "")
    .trim();
  let sentence = subtitle || "该领域的公开资料";
  if (!/^(查询|搜索|读取|研究|检索|核对|比较|获取|查看|解析|追踪|整理|校验|发现|审计)/.test(sentence)) {
    sentence = /^[A-Za-z0-9]/.test(sentence) ? `查询 ${sentence}` : `查询${sentence}`;
  }
  sentence = clamp(sentence, 159);
  if (!/[。！？]$/.test(sentence)) sentence += "。";
  return sentence;
}

function tasksFrom(pkg, scope) {
  const keywords = Array.isArray(pkg.keywords) ? pkg.keywords : [];
  const tasks = [];
  for (const keyword of keywords) {
    if (typeof keyword !== "string") continue;
    if (/[^\u0000-\u007f]/.test(keyword)) continue;
    const phrase = keyword.trim().toLowerCase().replace(/-/g, " ");
    if (phrase.length < 3 || phrase.length > 40) continue;
    if (/\bmcp\b/.test(phrase)) continue;
    if (SKIP_KEYWORDS.has(phrase.replace(/\s+/g, "-")) || SKIP_KEYWORDS.has(phrase)) continue;
    if (tasks.includes(phrase)) continue;
    tasks.push(phrase);
    if (tasks.length === 5) break;
  }
  if (tasks.length === 0) {
    const fallback = scope.split(/[,.]/)[0].trim().toLowerCase().slice(0, 40);
    tasks.push(fallback || "research");
  }
  return tasks;
}

function parseCatalog(readme) {
  const catalog = readme.split("## Source-Only Packages")[0];
  const lines = catalog.split("\n");
  let category = null;
  const rows = [];
  for (const line of lines) {
    if (line.startsWith("### ")) {
      const title = line.slice(4);
      category = SECTION_CATEGORY.find(([needle]) => title.includes(needle))?.[1] ?? category;
      continue;
    }
    const match = line.match(/^\|\s*\[`@openanysi\/([^`]+)`\][^|]*\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|/);
    if (!match || !category) continue;
    rows.push({
      slug: match[1],
      toolsExpected: Number(match[2]),
      scope: match[3].trim(),
      category,
    });
  }
  return rows;
}

function toolRows(markdown) {
  const body = section(markdown, "## Tools Reference") || section(markdown, "## 工具参考");
  const found = new Map();
  for (const line of body.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 2) continue;
    const nameMatch = cells[0].match(/^`([A-Za-z][\w-]*|search_openany_capabilities)`$/);
    if (!nameMatch) continue;
    const name = nameMatch[1];
    if (name === "Tool" || name === "工具") continue;
    const candidates = cells
      .slice(1)
      .map((cell) => stripMarkdown(cell))
      .filter((plain) => plain && !/^[-: ]+$/.test(plain));
    const isParams = (plain) => {
      if (/optional|required|provider-dependent/i.test(plain)) return true;
      if (plain.length < 28 && !/\s/.test(plain)) return true;
      const parts = plain.split(/[,;]/).map((part) => part.trim()).filter(Boolean);
      return parts.length >= 3 && parts.every((part) => part.split(/\s+/).length <= 4);
    };
    const behavior = [...candidates].reverse().find((plain) => plain.length <= 180 && !isParams(plain));
    const fallback = {
      get_tool_info: "Returns the current input schema, pricing, and limits for a data tool.",
      get_workflow: "Loads a built-in bilingual task guide.",
      search_openany_capabilities: "Finds related OpenAny APIs without running them.",
    };
    const description = clamp(behavior || fallback[name] || `${name} tool`, 200);
    if (!found.has(name)) found.set(name, { name, description });
  }
  return [...found.values()];
}

function bulletLines(body) {
  return body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- ") || line.startsWith("* "))
    .map((line) => stripMarkdown(line.replace(/^[-*]\s+/, "").replace(/^["“]|["”]$/g, "")))
    .filter(Boolean);
}

function promptsFrom(markdown, heading) {
  return bulletLines(section(markdown, heading))
    .map((line) => line.replace(/^["“]|["”]$/g, ""))
    .filter((line) => line.length >= 8)
    .slice(0, 5)
    .map((line) => clamp(line, 400));
}

function firstSection(markdown, headings) {
  for (const heading of headings) {
    const body = section(markdown, heading);
    if (body.trim()) return body;
  }
  return "";
}

function labeledBullets(markdown, headings, label) {
  const body = firstSection(markdown, headings);
  return body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- ") && line.includes(label))
    .map((line) =>
      clamp(
        stripMarkdown(line.replace(/^[-*]\s+/, "").replace(label, "")).replace(/^[:：\s]+/, ""),
        240,
      ),
    )
    .filter((line) => line.length >= 4)
    .slice(0, 6);
}

function limitsFrom(markdown, headings, label) {
  return labeledBullets(markdown, headings, label);
}

function describeFrom(scope, uses, lang = "en") {
  const lead = scope.replace(/\s+/g, " ").replace(/[。．.]$/, "").trim();
  const rest = uses
    .map((line) => line.replace(/^(Best For|适合)\s*[:：]\s*/i, "").replace(/[。．.]+$/g, "").trim())
    .filter(Boolean)
    .slice(0, 3);
  const stop = lang === "zh" ? "。" : ".";
  let text = `${lead}${stop}`;
  if (rest.length) {
    text += lang === "zh" ? `适合：${rest.join("；")}。` : ` Use it for ${rest.join("; ")}.`;
  }
  return clamp(text, 1200);
}

function faqsFrom(en, zh) {
  const enParts = section(en, "## FAQ").split(/^###\s+/m).slice(1);
  const zhParts = section(zh, "## 常见问题").split(/^###\s+/m).slice(1);
  const faqs = [];
  for (let i = 0; i < Math.min(enParts.length, 5); i++) {
    const [qRaw, ...rest] = enParts[i].split("\n");
    const q = clamp(stripMarkdown(qRaw), 160);
    const a = clamp(stripMarkdown(rest.join(" ")), 500);
    if (q.length < 4 || a.length < 4) continue;
    const item = { q, a };
    if (zhParts[i]) {
      const [zq, ...zrest] = zhParts[i].split("\n");
      const qZh = clamp(stripMarkdown(zq), 160);
      const aZh = clamp(stripMarkdown(zrest.join(" ")), 500);
      if (qZh && aZh) {
        item.q_zh = qZh;
        item.a_zh = aZh;
      }
    }
    faqs.push(item);
  }
  return faqs;
}

function displayName(markdown, slug) {
  const h1 = markdown.split("\n")[0] || "";
  const title = h1.replace(/^#\s+/, "").split(/:\s+/).slice(1).join(": ").trim();
  const name = title || slug;
  return clamp(name, 60);
}

function displayNameZh(markdown, slug) {
  const h1 = markdown.split("\n")[0] || "";
  const title = h1.replace(/^#\s+/, "").split("：").slice(1).join("：").trim();
  return clamp(title || slug, 60);
}

function ordered(entry) {
  const keys = [
    "name",
    "name_zh",
    "repo",
    "subfolder",
    "summary_en",
    "summary_zh",
    "description_en",
    "description_zh",
    "categories",
    "tasks",
    "transport",
    "install",
    "tools",
    "example_prompts",
    "example_prompts_zh",
    "limits_en",
    "limits_zh",
    "faq",
    "license",
    "registry_name",
    "docs_url",
    "first_party",
    "status",
    "added",
  ];
  const out = {};
  for (const key of keys) {
    const value = entry[key];
    if (value === undefined || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out;
}

const source = ensureSource();
const catalog = parseCatalog(fs.readFileSync(path.join(source, "README.md"), "utf8"));
if (catalog.length !== 88) {
  console.error(`Expected 88 catalog rows, parsed ${catalog.length}`);
  process.exit(1);
}

const dest = path.join(ROOT, "servers", "siopenany");
fs.mkdirSync(dest, { recursive: true });

const problems = [];
for (const row of catalog) {
  const dir = path.join(source, "packages", row.slug);
  const pkgPath = path.join(dir, "package.json");
  const readmePath = path.join(dir, "README.md");
  const zhPath = path.join(dir, "docs", "README.zh-CN.md");
  if (!fs.existsSync(pkgPath) || !fs.existsSync(readmePath)) {
    problems.push(`${row.slug}: missing package files`);
    continue;
  }
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const readme = fs.readFileSync(readmePath, "utf8");
  const zh = fs.existsSync(zhPath) ? fs.readFileSync(zhPath, "utf8") : "";
  const exact = EXACT[row.slug];
  const tasks = exact?.tasks || tasksFrom(pkg, row.scope);
  const tools = toolRows(readme);
  const examplePrompts = promptsFrom(readme, "## Example Prompts").slice(0, 5);
  const exampleZh = zh ? promptsFrom(zh, "## 示例提示词").slice(0, 5) : [];
  const entry = ordered({
    name: displayName(readme, row.slug),
    name_zh: zh ? displayNameZh(zh, row.slug) : undefined,
    repo: "https://github.com/siopenany/just-mcps",
    subfolder: pkg.repository?.directory || `packages/${row.slug}`,
    summary_en: exact?.summary_en || summaryEn(row.scope, tasks),
    summary_zh: exact?.summary_zh || (zh ? summaryZh(zh.split("\n")[0]) : undefined),
    description_en: describeFrom(row.scope, labeledBullets(readme, ["## Overview"], "**Best For:**")),
    description_zh: zh
      ? describeFrom(
          summaryZh(zh.split("\n")[0]).replace(/。$/, ""),
          labeledBullets(zh, ["## 概述", "## 概览"], "**适合：**"),
          "zh",
        )
      : undefined,
    categories: [row.category],
    tasks,
    transport: "stdio",
    install: {
      npm: pkg.name,
      command: "npx",
      args: ["-y", pkg.name],
      env: [
        {
          name: "OPENANY_API_KEY",
          secret: true,
          required_for: "data tools",
          description: "Needed for the data tools. Utility tools run without it.",
          description_zh: "数据工具需要此密钥。工具信息、任务指南和能力搜索不需要密钥。",
        },
      ],
    },
    tools,
    example_prompts: examplePrompts,
    example_prompts_zh: exampleZh.length ? exampleZh : undefined,
    limits_en: limitsFrom(readme, ["## Overview"], "**Not For:**"),
    limits_zh: zh ? limitsFrom(zh, ["## 概述", "## 概览"], "**不适合：**") : undefined,
    faq: faqsFrom(readme, zh),
    license: pkg.license || "Apache-2.0",
    registry_name: pkg.mcpName,
    docs_url: `https://github.com/siopenany/just-mcps/tree/main/${pkg.repository?.directory || `packages/${row.slug}`}`,
    first_party: true,
    status: "active",
    added: "2026-12-10",
  });
  if (!entry.tools?.length) problems.push(`${row.slug}: no tools parsed (expected ${row.toolsExpected})`);
  else if (entry.tools.length < row.toolsExpected) {
    problems.push(`${row.slug}: parsed ${entry.tools.length} tools, catalog says ${row.toolsExpected}`);
  }
  if (!entry.example_prompts?.length) problems.push(`${row.slug}: no example prompts`);
  if (!entry.summary_zh) problems.push(`${row.slug}: missing Chinese summary`);
  if (entry.summary_en.length > 160) problems.push(`${row.slug}: summary_en too long`);
  if ((entry.summary_zh || "").length > 160) problems.push(`${row.slug}: summary_zh too long`);
  fs.writeFileSync(path.join(dest, `${row.slug}.json`), `${JSON.stringify(entry, null, 2)}\n`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Wrote ${catalog.length} listings to servers/siopenany/`);
