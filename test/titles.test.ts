import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  alternativesTitle,
  categoryPageTitle,
  clientTitle,
  collectionPageTitle,
  compareTitle,
  fetchLead,
  homeDescription,
  homeTitle,
  listingContrast,
  serverAnswer,
  serverPageDescription,
  serverPageHeading,
  serverPageLead,
  serverPageTitle,
  serverTitle,
  skillHeading,
  skillIntro,
  skillPageDescription,
  skillPageHeading,
  skillPageLead,
  skillPageTitle,
  skillTitle,
} from "../src/lib/titles.ts";
import { skillOutline } from "../src/lib/skill-md.ts";
import { organizationJsonLd, websiteJsonLd } from "../src/lib/jsonld.ts";
import { relatedMcpForSkill } from "../src/content/skill-mcp-links.ts";
import { SKILLS } from "../src/data/skills.ts";
import { displayName, allListings } from "../src/lib/load.ts";
import { worktreeAnswer, worktreeFaqs } from "../src/content/git-worktree.ts";
import { GUIDES } from "../src/content/guides.ts";

const banned = /marketplace|市场/;

test("server titles stay within 60 characters and keep MCP", () => {
  const short = serverTitle("Fetch", "en");
  assert.equal(short, "Fetch MCP Server: Install for Claude, Cursor | JustMCP");
  assert.ok(short.length <= 60);
  const long = serverTitle("A Very Long Official Documentation Lookup Server Name", "en");
  assert.ok(long.length <= 60, long);
  assert.match(long, /MCP/);
  assert.match(long, /\| JustMCP$/);
  const zh = serverTitle("Fetch", "zh");
  assert.match(zh, /MCP/);
  assert.match(zh, /安装/);
  assert.ok(zh.length <= 60, zh);
  assert.equal(banned.test(`${short} ${long} ${zh}`), false);
});

test("skill titles differ in Chinese and name the install path in English", () => {
  const en = skillTitle("React Best Practices", "en");
  const zh = skillTitle("React Best Practices", "zh");
  assert.match(en, /Agent Skill: Install & Use/);
  assert.doesNotMatch(en, /SKILL\.md/);
  assert.ok(en.length <= 60, en);
  assert.match(zh, /SKILL\.md/);
  assert.match(zh, /安装与用法|Agent Skill/);
  assert.notEqual(en, zh);
  assert.match(skillHeading("React Best Practices", "zh"), /Agent Skill（SKILL\.md）/);
  assert.equal(skillHeading("Expo Native Ui", "en"), "Expo Native UI");
  assert.match(skillTitle("Expo Native Ui", "en"), /^Expo Native UI Agent Skill/);
  assert.equal(skillHeading("shadcn/ui", "en"), "shadcn/ui");
  assert.equal(banned.test(`${en} ${zh}`), false);
});

test("compare, alternatives, and client titles match the query patterns", () => {
  const compare = compareTitle("Firecrawl", "Tavily", "en");
  assert.match(compare, /Firecrawl vs Tavily/);
  assert.match(compare, /MCP/);
  assert.ok(compare.length <= 60, compare);
  const alts = alternativesTitle("Firecrawl", "en");
  assert.match(alts, /Firecrawl MCP Alternative/);
  assert.ok(alts.length <= 60, alts);
  assert.equal(clientTitle("codex", "en", "Codex"), "OpenAI Codex MCP Server Setup: Add MCP | JustMCP");
  assert.equal(clientTitle("claude-code", "en", "Claude Code"), "Add MCP to Claude Code: claude mcp add | JustMCP");
  assert.equal(clientTitle("cursor", "en", "Cursor"), "Add MCP to Cursor: mcp.json Setup | JustMCP");
  assert.equal(clientTitle("windsurf", "en", "Windsurf"), "Windsurf MCP Server: mcp_config.json | JustMCP");
  const answer = serverAnswer({
    name: "Fetch",
    summary: "Fetch a URL and return it as markdown.",
    transport: "stdio",
    secrets: [],
    locale: "en",
  });
  assert.match(answer, /^Fetch a URL and return it as markdown\./);
  assert.match(answer, /stdio/);
  assert.match(answer, /does not name a secret/);
  assert.doesNotMatch(answer, /Skipped:/);
  assert.equal(banned.test(answer), false);
});

const doubledMcp = /(?:^|[\s-])MCP(?:\s+Server)?\s+MCP(?:\s+Server)?/i;

test("server titles do not repeat MCP when the name already ends with it", () => {
  const listing = "Search Stack Overflow questions by tag for sourced technical problem research.";
  const titled = serverTitle("Stackoverflow Question Research MCP", "en", listing);
  assert.match(titled, /Stack Overflow Question Research MCP/);
  assert.match(titled, /MCP/);
  assert.equal(doubledMcp.test(titled), false);
  assert.ok(titled.length <= 60, titled);
  const untouched = serverTitle("Stackoverflow Question Research MCP", "en");
  assert.match(untouched, /Stackoverflow/);
  assert.equal(doubledMcp.test(untouched), false);
  const serverNamed = serverTitle("Example MCP Server", "en");
  assert.equal(doubledMcp.test(serverNamed), false);
  assert.match(serverNamed, /Example MCP Server/);
  for (const server of allListings()) {
    const text = [server.summary_en, server.description_en, server.summary_zh, server.description_zh].filter(Boolean).join(" ");
    for (const locale of ["en", "zh"] as const) {
      const title = serverTitle(displayName(server, locale), locale, text);
      assert.equal(doubledMcp.test(title), false, `${server.owner}/${server.slug} ${locale}: ${title}`);
      assert.ok(title.length <= 60, title);
    }
  }
});

test("react Chinese copy stays Chinese while the English title answers the query", () => {
  const skills = JSON.parse(readFileSync(new URL("../src/data/skills.json", import.meta.url), "utf8")) as {
    slug: string;
    summary_zh: string;
  }[];
  const reactSummary = skills.find((skill) => skill.slug === "react-best-practices")?.summary_zh || "";
  const worktreeSummary = skills.find((skill) => skill.slug === "using-git-worktrees")?.summary_zh || "";
  assert.match(reactSummary, /React 与 Next\.js 性能约定/);
  assert.match(worktreeSummary, /单独的 git worktree/);
  const react = skillPageTitle("react-best-practices", "React best practices", "zh");
  assert.equal(react, "React 与 Next.js 性能约定（Vercel） | JustMCP");
  assert.equal(react.startsWith("React Best Practices"), false);
  assert.ok(react.length <= 60, react);
  const worktree = skillPageTitle("using-git-worktrees", "Using Git Worktrees", "zh");
  assert.equal(worktree, "Git list worktrees：列出并使用工作树 | JustMCP");
  assert.equal(worktree.startsWith("Using Git Worktrees"), false);
  assert.ok(worktree.length <= 60, worktree);
  const reactDesc = skillPageDescription("react-best-practices", reactSummary, "zh");
  const worktreeDesc = skillPageDescription("using-git-worktrees", worktreeSummary, "zh");
  assert.match(reactDesc, /React best practices/);
  assert.match(reactDesc, /Vercel 的 React 与 Next\.js 性能约定/);
  assert.equal(/^React Best Practices/.test(reactDesc), false);
  assert.equal(/^Using Git Worktrees/.test(worktreeDesc), false);
  assert.match(worktreeDesc, /git worktree add/);
  assert.ok(reactDesc.length <= 155, reactDesc);
  assert.ok(worktreeDesc.length <= 155, worktreeDesc);
  assert.equal(skillPageTitle("react-best-practices", "React best practices", "en"), "React Best Practices for React and Next.js | JustMCP");
  assert.equal(skillPageTitle("react-native", "React Native", "zh"), skillTitle("React Native", "zh"));
  assert.equal(banned.test(`${react} ${worktree} ${reactDesc} ${worktreeDesc}`), false);
});

test("Fetch lead uses the listing command and stays specific", () => {
  const lead = fetchLead({
    summary: "Fetch one URL and return its contents as markdown for an agent to read.",
    command: "uvx mcp-server-fetch",
    pypi: "mcp-server-fetch",
  });
  assert.match(lead, /^Fetch MCP Server\./);
  assert.match(lead, /uvx mcp-server-fetch/);
  assert.match(lead, /mcp-server-fetch/);
  assert.ok(lead.length <= 155, lead);
  assert.equal(serverTitle("Fetch", "en").includes("Fetch MCP Server"), true);
  assert.equal(banned.test(lead), false);
});

test("git worktree copy stays inside the official manual", () => {
  const blob = ["en", "zh"]
    .flatMap((locale) => {
      const copy = worktreeAnswer(locale as "en" | "zh");
      const faqs = worktreeFaqs(locale as "en" | "zh");
      return [copy.intro, copy.error, ...copy.commands.flatMap((item) => [item.text, item.example]), ...faqs.flatMap((item) => [item.q, item.a])];
    })
    .join("\n");
  for (const command of ["git worktree add", "git worktree list", "git worktree remove", "git worktree prune"]) {
    assert.match(blob, new RegExp(command));
  }
  assert.match(blob, /already used by worktree at/);
  assert.match(blob, /--force/);
  assert.match(blob, /git worktree add -b/);
  const flags = blob.match(/--[a-z0-9-]+/gi) || [];
  assert.deepEqual([...new Set(flags)], ["--force"]);
  assert.equal(/--ignore-other-worktrees|marketplace|市场|sourcetree/i.test(blob), false);
  assert.deepEqual(
    worktreeAnswer("en").commands.map((item) => item.example),
    ["git worktree add ../hotfix -b hotfix", "git worktree list", "git worktree remove ../hotfix", "git worktree prune"],
  );
  assert.equal(worktreeFaqs("en").length, 4);
  assert.equal(worktreeFaqs("zh").length, 4);
  assert.match(worktreeFaqs("en").map((item) => item.q).join("\n"), /different from git checkout/);
});

test("query titles stay within 60 characters without totals or banned words", () => {
  const titles = [
    skillPageTitle("react-best-practices", "React best practices", "en"),
    skillPageTitle("using-git-worktrees", "Using Git Worktrees", "en"),
    skillPageTitle("frameworks-on-cloudflare", "Frameworks On Cloudflare", "en"),
    serverPageTitle("stripe", "agent-toolkit", "Stripe MCP", "en"),
    serverPageTitle("siopenany", "stackoverflow-question-research-mcp", "Stackoverflow Question Research MCP", "en", "Search Stack Overflow questions by tag."),
    serverPageTitle("tavily-ai", "tavily-mcp", "Tavily MCP Server", "en"),
    serverPageTitle("modelcontextprotocol", "fetch", "Fetch", "en"),
    serverPageTitle("graphify-labs", "graphify", "graphify", "en"),
    serverPageTitle("automindz-solutions", "hyreflow", "Hyreflow", "en"),
    serverPageTitle("mergetai", "merget", "Merget", "en"),
    skillPageTitle("supabase-postgres-best-practices", "Postgres practices", "en"),
    skillPageTitle("spanner-basics", "Cloud Spanner", "en"),
    categoryPageTitle("leads-companies-jobs", "Companies, leads, and jobs", "en"),
    homeTitle("en"),
  ];
  for (const title of titles) {
    assert.ok(title.length <= 60, title);
    assert.match(title, /MCP/);
    assert.equal(banned.test(title), false, title);
    assert.equal(/\d/.test(title), false, title);
  }
  assert.equal(titles[0], "React Best Practices for React and Next.js | JustMCP");
  assert.equal(titles[1], "Git List Worktrees: Using Git Worktrees Skill | JustMCP");
  assert.equal(titles[3], "Stripe MCP Server (mcp.stripe.com): Setup & OAuth | JustMCP");
  assert.equal(titles[4], "Stack Overflow MCP: Search Research Questions | JustMCP");
  assert.match(titles[4], /Stack Overflow MCP/);
  assert.match(titles[4], /Search/);
  assert.equal(homeTitle("en"), "JustMCP (Just MCP): Find an MCP Server by Task");
  assert.match(homeDescription("en"), /JustMCP \(Just MCP\)/);
  assert.ok(homeDescription("en").length <= 155, homeDescription("en"));
  assert.equal(serverPageTitle("automindz-solutions", "hyreflow", "Hyreflow", "en"), "Hyreflow MCP: Source & Sequence Candidates | JustMCP");
  assert.equal(serverPageTitle("mergetai", "merget", "Merget", "en"), "Merget MCP: GitHub Semantic Merge Queue | JustMCP");
  const descriptions = [
    skillPageDescription("react-best-practices", "Apply Vercel's React and Next.js performance guidelines while writing or reviewing UI code.", "en"),
    skillPageDescription("using-git-worktrees", "Do the work in a separate git worktree so the main checkout stays as it is.", "en"),
    serverPageDescription("stripe", "agent-toolkit", "en") || "",
    serverPageDescription("siopenany", "stackoverflow-question-research-mcp", "en") || "",
    serverPageDescription("tavily-ai", "tavily-mcp", "en") || "",
    serverPageDescription("graphify-labs", "graphify", "en") || "",
    serverPageDescription("automindz-solutions", "hyreflow", "en") || "",
    serverPageDescription("mergetai", "merget", "en") || "",
    skillPageDescription("supabase-postgres-best-practices", "Apply Postgres practices when changing tables, indexes, or queries.", "en"),
    skillPageDescription("spanner-basics", "Provision a Cloud Spanner database and query it.", "en"),
  ];
  for (const description of descriptions) {
    assert.ok(description.length > 0 && description.length <= 155, description);
    assert.equal(banned.test(description), false, description);
    assert.equal(/\b70\b/.test(description), false, description);
  }
});

test("server H1 contains MCP", () => {
  assert.equal(serverPageHeading("modelcontextprotocol", "fetch", "Fetch", ""), "Fetch MCP Server (mcp-server-fetch)");
  assert.equal(
    serverPageHeading("siopenany", "stackoverflow-question-research-mcp", "Stackoverflow Question Research MCP", "Search Stack Overflow questions by tag."),
    "Stack Overflow MCP Server: search and research questions",
  );
  assert.equal(
    serverPageHeading("siopenany", "stackoverflow-question-research-mcp", "按标签搜索", "", "zh"),
    "Stack Overflow MCP：搜索并研究问题",
  );
  assert.match(serverPageTitle("siopenany", "stackoverflow-question-research-mcp", "按标签搜索", "zh"), /Stack Overflow MCP/);
  assert.equal(serverPageHeading("stripe", "agent-toolkit", "Stripe MCP", ""), "Stripe MCP Server");
  assert.equal(serverPageHeading("j-acks0n", "mcp", "Clip Studio MCP", ""), "Clip Studio MCP: generate video and images");
  assert.equal(serverPageHeading("automindz-solutions", "hyreflow", "Hyreflow", ""), "Hyreflow MCP: source and sequence candidates");
  assert.equal(serverPageHeading("mergetai", "merget", "Merget", ""), "Merget MCP: GitHub semantic merge queue");
  assert.equal(serverPageHeading("just-done", "just", "Just.", ""), "Just. MCP Server");
  for (const server of allListings()) {
    const text = [server.summary_en, server.description_en].filter(Boolean).join(" ");
    const heading = serverPageHeading(server.owner, server.slug, displayName(server, "en"), text);
    assert.match(heading, /mcp/i, `${server.owner}/${server.slug}: ${heading}`);
  }
});

test("skill outline drops numbering and document counts", () => {
  const markdown = readFileSync(new URL("../src/data/skill-docs/react-best-practices.md", import.meta.url), "utf8");
  const outline = skillOutline(markdown);
  assert.deepEqual(outline, [
    "Eliminating Waterfalls",
    "Bundle Size Optimization",
    "Server-Side Performance",
    "Client-Side Data Fetching",
    "Re-render Optimization",
    "Rendering Performance",
    "JavaScript Performance",
    "Advanced Patterns",
  ]);
  assert.equal(/\d/.test(outline.join(" ")), false);
  assert.equal(outline.join(" ").includes("70"), false);
  assert.equal(/full compiled document/i.test(outline.join(" ")), false);
  const intro = skillIntro({
    name: "React best practices",
    author: "Vercel",
    license: "MIT",
    summary: "Apply Vercel's React and Next.js performance guidelines while writing or reviewing UI code.",
    locale: "en",
  });
  assert.match(intro, /not an MCP server/);
  assert.equal(/\d/.test(intro), false);
  assert.equal(skillPageHeading("react-best-practices", "React best practices", "en"), "React best practices for React and Next.js");
  assert.equal(skillPageHeading("react-best-practices", "React best practices", "zh"), "React best practices：React 与 Next.js");
  assert.equal(skillPageHeading("using-git-worktrees", "Using Git Worktrees", "en"), "List and use git worktrees");
  assert.equal(skillPageHeading("using-git-worktrees", "Using Git Worktrees", "zh"), "Git list worktrees：列出并使用工作树");
});

test("skill to MCP links stay indexable and capped", () => {
  const listings = allListings();
  const skill = (slug: string) => SKILLS.find((item) => item.slug === slug);
  const stripe = relatedMcpForSkill(skill("stripe-docs")!, listings);
  assert.ok(stripe.some((item) => item.owner === "stripe" && item.slug === "agent-toolkit"));
  const cloudflareOne = relatedMcpForSkill(skill("cloudflare-one")!, listings);
  assert.ok(cloudflareOne.some((item) => item.owner === "cloudflare" && item.slug === "mcp"));
  assert.ok(cloudflareOne.length <= 4);
  const supabaseSkill = relatedMcpForSkill(skill("supabase-postgres-best-practices")!, listings);
  assert.ok(supabaseSkill.some((item) => item.owner === "supabase" && item.slug === "mcp"));
  assert.ok(supabaseSkill.length <= 4);
  assert.ok(stripe.length <= 4);
  const pdf = relatedMcpForSkill(skill("pdf")!, listings);
  assert.ok(pdf.length > 0 && pdf.length <= 4);
  for (const item of pdf) {
    assert.equal(item.indexable, true);
    assert.match(`${item.name} ${item.summary_en}`, /pdf/i);
  }
  const docx = relatedMcpForSkill(skill("docx")!, listings);
  assert.ok(docx.length <= 4);
  for (const item of docx) {
    assert.equal(item.indexable, true);
    assert.match(`${item.name} ${item.summary_en}`, /docx|\bword\b|\boffice\b/i);
  }
  assert.deepEqual(relatedMcpForSkill({ slug: "not-a-real-skill", repo: "https://github.com/no-such-owner-xyz/none" }, listings), []);
  const view = readFileSync(new URL("../src/views/SkillDetail.astro", import.meta.url), "utf8");
  assert.match(view, /relatedMcp\.length > 0/);
  assert.doesNotMatch(view, /no related|没有相关/i);
});

test("query skill and server leads answer from listing text", () => {
  const stripe = skillPageTitle("stripe-docs", "Stripe docs", "en");
  const expo = skillPageTitle("expo-native-ui", "Expo Native Ui", "en");
  const spec = skillPageTitle("spec-driven-development", "Spec Driven Development", "en");
  const docx = skillPageTitle("docx", "Word documents", "en");
  const cloudflare = skillPageTitle("frameworks-on-cloudflare", "Frameworks On Cloudflare", "en");
  for (const title of [stripe, expo, spec, docx, cloudflare]) {
    assert.ok(title.length <= 60, title);
    assert.match(title, /MCP/);
    assert.equal(banned.test(title), false, title);
  }
  assert.match(stripe, /Stripe MCP Docs Skill/);
  assert.match(expo, /Expo Native UI/);
  assert.match(spec, /Spec Driven Development/);
  assert.match(docx, /DOCX Skill/);
  assert.match(cloudflare, /Cloudflare Workers/);
  assert.equal(skillPageHeading("expo-native-ui", "Expo Native Ui", "en"), "Expo Native UI for iOS and Android");
  assert.equal(skillPageHeading("docx", "Word documents", "en"), "DOCX skill for Word documents");
  assert.equal(skillPageHeading("frameworks-on-cloudflare", "Frameworks On Cloudflare", "en"), "Frameworks on Cloudflare Workers");
  assert.match(skillPageHeading("spec-driven-development", "Spec Driven Development", "en"), /spec driven development/i);
  assert.match(skillPageHeading("expo-native-ui", "Expo Native Ui", "zh"), /Expo Native UI/);
  assert.equal(skillPageTitle("expo-native-ui", "Expo Native Ui", "zh").startsWith("Expo Native UI"), true);
  assert.equal(skillPageTitle("spec-driven-development", "Spec Driven Development", "zh").startsWith("Spec-Driven Development"), false);
  assert.match(skillPageTitle("expo-native-ui", "Expo Native Ui", "zh"), /Expo/);
  assert.match(skillPageTitle("spec-driven-development", "Spec Driven Development", "zh"), /规格/);
  const stripeLead = skillPageLead("stripe-docs", "en") || "";
  assert.match(stripeLead, /stripe docs CLI/);
  assert.match(stripeLead, /Stripe MCP server/);
  const expoLead = skillPageLead("expo-native-ui", "en") || "";
  assert.match(expoLead, /Apple HIG on iOS/);
  assert.match(expoLead, /Material Design 3 on Android/);
  assert.match(expoLead, /@expo\/ui/);
  assert.match(expoLead, /SDK 56\+/);
  assert.match(expoLead, /not an MCP server/);
  assert.ok(expoLead.length <= 155, expoLead);
  const cloudflareOne = skillPageTitle("cloudflare-one", "Cloudflare One", "en");
  assert.ok(cloudflareOne.length <= 60, cloudflareOne);
  assert.match(cloudflareOne, /Cloudflare One/);
  assert.match(cloudflareOne, /Zero Trust/);
  const cloudflareLead = skillPageLead("cloudflare-one", "en") || "";
  assert.match(cloudflareLead, /Zero Trust and SASE/);
  assert.match(cloudflareLead, /remotely managed tunnels/);
  assert.match(cloudflareLead, /not an MCP server/);
  assert.doesNotMatch(cloudflareLead, /managed service/i);
  assert.ok(cloudflareLead.length <= 155, cloudflareLead);
  assert.match(skillPageLead("spec-driven-development", "en") || "", /before code/);
  assert.match(skillPageLead("docx", "en") || "", /\.docx/);
  assert.match(skillPageLead("frameworks-on-cloudflare", "en") || "", /Cloudflare Workers/);
  assert.match(skillPageLead("frameworks-on-cloudflare", "en") || "", /not an MCP server/);
  const so = serverPageLead({
    owner: "siopenany",
    slug: "stackoverflow-question-research-mcp",
    locale: "en",
    command: "npx -y @openanysi/stackoverflow-question-research-mcp",
  }) || "";
  assert.match(so, /Stack Overflow MCP/);
  assert.match(so, /npx -y @openanysi\/stackoverflow-question-research-mcp/);
  assert.match(so, /OPENANY_API_KEY/);
  assert.match(so, /Claude or Cursor/);
  assert.ok(so.length <= 155, so);
  const graphify = serverPageLead({
    owner: "graphify-labs",
    slug: "graphify",
    locale: "en",
    command: "https://api.graphify.com/mcp",
  }) || "";
  assert.equal(serverPageDescription("graphify-labs", "graphify", "en"), graphify);
  assert.match(graphify, /https:\/\/api\.graphify\.com\/mcp/);
  assert.match(graphify, /Streamable HTTP/);
  assert.match(graphify, /graphifyy mcp extra/);
  assert.match(graphify, /graphify-mcp/);
  assert.ok(graphify.length <= 155, graphify);
  assert.match(skillPageLead("supabase-postgres-best-practices", "en") || "", /not a Supabase MCP server/);
  assert.match(skillPageLead("spanner-basics", "en") || "", /Cloud Spanner/);
  assert.match(skillPageLead("spanner-basics", "en") || "", /not an MCP server/);
  const gate = serverPageLead({ owner: "fortisil", slug: "gateco", locale: "en", command: "uvx gateco" }) || "";
  assert.match(gate, /permission-aware retrieval/);
  assert.match(gate, /uvx gateco/);
  assert.match(gate, /GATECO_API_KEY/);
  assert.doesNotMatch(gate, /gatekeeper|finviz/i);
  assert.ok(gate.length <= 155, gate);
  const fin = serverPageLead({ owner: "midasai", slug: "finvector", locale: "en", command: "https://api.finvector.ai/v1/mcp" }) || "";
  assert.match(fin, /SEC filings/);
  assert.match(fin, /does not mention Finviz/);
  assert.doesNotMatch(fin, /Finviz integration|integrates with Finviz/i);
  assert.ok(fin.length <= 155, fin);
  const contrast = listingContrast({
    leftSummary: "scrape and search",
    rightSummary: "web search and extract",
    leftTransport: "stdio",
    rightTransport: "stdio",
    leftAuth: "FIRECRAWL_API_KEY",
    rightAuth: "TAVILY_API_KEY",
    locale: "en",
  });
  assert.match(contrast, /stdio/);
  assert.match(contrast, /FIRECRAWL_API_KEY versus TAVILY_API_KEY/);
  assert.match(contrast, /summaries are not the same/);
  const stripeServerLead = serverPageLead({
    owner: "stripe",
    slug: "agent-toolkit",
    locale: "en",
    command: "https://mcp.stripe.com",
  }) || "";
  assert.equal(serverPageDescription("stripe", "agent-toolkit", "en"), stripeServerLead);
  assert.match(stripeServerLead, /https:\/\/mcp\.stripe\.com/);
  assert.match(stripeServerLead, /Streamable HTTP, OAuth/);
  assert.match(stripeServerLead, /deprecated|deprecates/);
  assert.ok(stripeServerLead.length <= 155, stripeServerLead);
  const hyreLead = serverPageLead({
    owner: "automindz-solutions",
    slug: "hyreflow",
    locale: "en",
    command: "https://recruit.hyreflow.ai/api/v2/mcp",
  }) || "";
  assert.equal(serverPageDescription("automindz-solutions", "hyreflow", "en"), hyreLead);
  assert.match(hyreLead, /Hyreflow MCP/);
  assert.match(hyreLead, /https:\/\/recruit\.hyreflow\.ai\/api\/v2\/mcp/);
  assert.match(hyreLead, /ATS/);
  assert.match(hyreLead, /sources, enriches, and sequences/);
  assert.match(hyreLead, /OAuth/);
  assert.ok(hyreLead.length <= 155, hyreLead);
  const mergetLead = serverPageLead({
    owner: "mergetai",
    slug: "merget",
    locale: "en",
    command: "https://sema.merget.ai/mcp",
  }) || "";
  assert.equal(serverPageDescription("mergetai", "merget", "en"), mergetLead);
  assert.match(mergetLead, /Merget MCP/);
  assert.match(mergetLead, /https:\/\/sema\.merget\.ai\/mcp/);
  assert.match(mergetLead, /merge queue/);
  assert.ok(mergetLead.length <= 155, mergetLead);
  const clipTitle = serverPageTitle("j-acks0n", "mcp", "Clip Studio MCP", "en");
  assert.ok(clipTitle.length <= 60, clipTitle);
  assert.match(clipTitle, /Clip Studio MCP/);
  assert.match(clipTitle, /MCP/);
  assert.match(clipTitle, /Video/);
  const clip = serverPageLead({ owner: "j-acks0n", slug: "mcp", locale: "en", command: "https://clipstudio.ai/api/mcp" }) || "";
  assert.equal(serverPageDescription("j-acks0n", "mcp", "en"), clip);
  assert.match(clip, /https:\/\/clipstudio\.ai\/api\/mcp/);
  assert.match(clip, /OAuth/);
  assert.match(clip, /clipstudio\.ai/);
  assert.match(clip, /not Clip Studio Paint/);
  assert.ok(clip.length <= 155, clip);
  const affTitle = serverPageTitle("bobberrisford", "affiliate-networks-mcp", "Affiliate Networks MCP", "en");
  assert.ok(affTitle.length <= 60, affTitle);
  assert.match(affTitle, /Affiliate Networks MCP/);
  const aff =
    serverPageLead({
      owner: "bobberrisford",
      slug: "affiliate-networks-mcp",
      locale: "en",
      command: "npx -y affiliate-networks-mcp",
    }) || "";
  assert.equal(serverPageDescription("bobberrisford", "affiliate-networks-mcp", "en"), aff);
  assert.match(aff, /npx -y affiliate-networks-mcp/);
  assert.match(aff, /stdio/);
  assert.match(aff, /Bring your own keys/);
  assert.match(aff, /experimental/);
  assert.ok(aff.length <= 155, aff);
  const zhExpo = skillPageDescription("expo-native-ui", "按 iOS 和 Android 的原生习惯做 Expo 界面。", "zh");
  const zhCloudflare = skillPageDescription("cloudflare-one", "配置或检查一套 Cloudflare One 零信任部署。", "zh");
  assert.match(zhExpo, /Apple HIG/);
  assert.match(zhExpo, /不是 MCP 服务器/);
  assert.ok(zhExpo.length <= 155, zhExpo);
  assert.match(zhCloudflare, /零信任/);
  assert.match(zhCloudflare, /远程托管的 Tunnel/);
  assert.doesNotMatch(zhCloudflare, /托管服务/);
  assert.ok(zhCloudflare.length <= 155, zhCloudflare);
  assert.equal(banned.test(`${stripeLead} ${so} ${gate} ${fin} ${contrast} ${clip} ${aff} ${expoLead} ${cloudflareLead} ${zhExpo} ${zhCloudflare}`), false);
});

test("site schema names Just MCP", () => {
  assert.deepEqual(websiteJsonLd("Find an MCP by the task.").alternateName, ["Just MCP", "JustMCP directory"]);
  assert.deepEqual(organizationJsonLd().alternateName, ["Just MCP", "JustMCP directory"]);
});

test("Codex page lede answers how to add an MCP server", () => {
  const codex = GUIDES.find((guide) => guide.slug === "codex");
  assert.ok(codex);
  assert.equal(codex.title_en, "OpenAI Codex MCP Server Setup");
  assert.match(codex.lede_en, /OpenAI Codex MCP Server Setup/);
  assert.match(codex.lede_en, /Add MCP to Codex/);
  assert.match(codex.lede_en, /codex mcp add/);
  assert.match(codex.lede_en, /--url/);
  assert.match(codex.lede_en, /codex mcp add <name> -- <command>/);
  assert.ok(codex.lede_en.length <= 155, codex.lede_en);
  assert.match(codex.lede_zh, /codex mcp add/);
  assert.ok(codex.lede_zh.length <= 155, codex.lede_zh);
  assert.equal(banned.test(`${codex.lede_en} ${codex.lede_zh}`), false);
});

test("query titles and descriptions cover the current Search Console pages", () => {
  const chrome = serverPageTitle("ethandong16", "chrome-cdp", "chrome-cdp", "en");
  const windows = serverPageTitle("cursortouch", "windows-mcp", "Windows-MCP", "en");
  const walmart = serverPageTitle("siopenany", "walmart-product-research-mcp", "Walmart Product Research MCP", "en");
  const zillow = serverPageTitle("siopenany", "zillow-property-research-mcp", "Zillow Property Research MCP", "en");
  const flight = serverPageTitle("siopenany", "flight-fare-research-mcp", "Flight Fare Research MCP", "en");
  const calling = serverPageTitle("callmcp", "server", "CallMCP", "en");
  const jobs = serverPageTitle("siopenany", "remote-job-research-mcp", "Remote Job Research MCP", "en");
  const supabase = serverPageTitle("supabase", "mcp", "Supabase MCP", "en");
  for (const title of [chrome, windows, walmart, zillow, flight, calling, jobs, supabase]) {
    assert.ok(title.length <= 60, title);
    assert.match(title, /MCP/);
    assert.equal(banned.test(title), false, title);
  }
  assert.match(chrome, /Chrome CDP MCP/);
  assert.match(windows, /Windows MCP Server/);
  assert.match(walmart, /Walmart MCP Server/);
  assert.match(zillow, /Zillow MCP/);
  assert.match(flight, /Flight Search MCP/);
  assert.match(calling, /MCP Server for Calling/);
  assert.match(jobs, /Job Search MCP/);
  assert.match(supabase, /Supabase MCP Server/);
  assert.equal(serverPageHeading("ethandong16", "chrome-cdp", "chrome-cdp", ""), "Chrome CDP MCP Server");
  assert.equal(serverPageHeading("cursortouch", "windows-mcp", "Windows-MCP", ""), "Windows MCP Server");
  assert.match(serverPageDescription("ethandong16", "chrome-cdp", "en") || "", /DevTools protocol/);
  assert.match(skillPageTitle("pdf", "PDF", "en"), /PDF Skill/);
  assert.match(skillPageTitle("pdf", "PDF", "en"), /PDF MCP/);
  assert.match(skillPageDescription("pdf", "Read PDF files.", "en"), /not a PDF MCP server/);
  assert.match(skillPageTitle("agents-md", "Agents Md", "en"), /AGENTS.md/);
  assert.equal(collectionPageTitle("keyword-research", "Keyword research MCP servers", "en"), "Keyword Research MCP Servers | JustMCP");
  assert.equal(collectionPageTitle("web-search", "Web search MCP servers", "en"), "Web Search MCP Servers | JustMCP");
  assert.equal(collectionPageTitle("job-search", "Job search MCP servers", "en"), "Job Search MCP Servers | JustMCP");
  const home = readFileSync(new URL("../src/views/Home.astro", import.meta.url), "utf8");
  const collection = readFileSync(new URL("../src/views/Collection.astro", import.meta.url), "utf8");
  const category = readFileSync(new URL("../src/views/Category.astro", import.meta.url), "utf8");
  assert.match(home, /ExploreMore/);
  assert.match(collection, /ExploreMore/);
  assert.match(category, /ExploreMore/);
  const explore = readFileSync(new URL("../src/components/ExploreMore.astro", import.meta.url), "utf8");
  assert.match(explore, /QueryLinks/);
  assert.match(collection, /members.length >= 3/);
});
