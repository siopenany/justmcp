/**
 * Add standalone skills from public repos that state a permissive license.
 *
 *   node scripts/import-skills.mjs
 *
 * A repo-level LICENSE counts for every SKILL.md in that repo when the
 * license file is a known permissive SPDX id. Skill-folder LICENSE.txt wins
 * when it is present. Templates and vendor-only connectors are skipped.
 */
import fs from "node:fs";
import path from "node:path";
import { fetchGithubRepo } from "./lib/github.mjs";
import { ROOT } from "./lib/rules.mjs";

const REPOS = ["obra/superpowers"];
const PERMISSIVE = new Set(["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "0BSD", "Unlicense"]);
const SKILLS_JSON = path.join(ROOT, "src/data/skills.json");
const DOCS = path.join(ROOT, "src/data/skill-docs");

const SUMMARIES = {
  brainstorming: ["Turn a rough idea into a design before any code is written.", "先把粗略想法写成设计，再开始写代码。"],
  "systematic-debugging": ["Find the cause of a bug before changing the code.", "先找到故障原因，再改代码。"],
  "test-driven-development": ["Write a failing test before the implementation.", "先写一个失败的测试，再写实现。"],
  "writing-plans": ["Write an implementation plan another agent can follow.", "写出另一位 Agent 可以照着做的实现计划。"],
  "executing-plans": ["Carry out a written plan in small reviewed steps.", "按书面计划分成小步执行，并在步与步之间检查。"],
  "requesting-code-review": ["Ask for a review that checks the diff against the plan.", "请对方按计划检查这次代码差异。"],
  "receiving-code-review": ["Respond to review comments without dropping the original task.", "回应审查意见，同时不丢掉原来的任务。"],
  "using-git-worktrees": ["Do the work in a separate git worktree so the main checkout stays as it is.", "在单独的 git worktree 里工作，主目录保持原样。"],
  "verification-before-completion": ["Check the result before saying the task is finished.", "在宣布完成之前先核对结果。"],
  "subagent-driven-development": ["Split a plan across subagents and review between them.", "把计划分给子 Agent，并在交接时检查。"],
  "dispatching-parallel-agents": ["Run independent tasks at the same time.", "把互不依赖的任务同时交给不同 Agent。"],
  "finishing-a-development-branch": ["Close a branch only after tests and a review decision.", "测试和审查结论出来之后再结束这个分支。"],
  "writing-skills": ["Write a SKILL.md so another agent can reuse the task.", "写一份 SKILL.md，让其他 Agent 能复用这项任务。"],
  "using-superpowers": ["Decide which skill in this set applies before starting a task.", "开始任务前，先判断这一组里该用哪一项技能。"],
  "diagnosing-superpowers": ["Find why a skill in this set did not run.", "查出这一组里的某项技能为什么没有运行。"],
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function headers() {
  const value = {
    accept: "application/vnd.github+json",
    "user-agent": "justmcp-import",
  };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  if (token) value.authorization = `Bearer ${token}`;
  return value;
}

async function gh(urlPath) {
  const response = await fetch(`https://api.github.com${urlPath}`, {
    headers: headers(),
    signal: AbortSignal.timeout(20_000),
  });
  if (response.status === 403 || response.status === 429) {
    console.error("GitHub rate limit");
    process.exit(1);
  }
  if (!response.ok) return null;
  return response.json();
}

function frontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const out = {};
  for (const line of match[1].split("\n")) {
    const cut = line.indexOf(":");
    if (cut < 0) continue;
    out[line.slice(0, cut).trim()] = line.slice(cut + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

function vendorOnly(description, folder) {
  const text = `${folder} ${description}`.toLowerCase();
  return /\b(figma|notion|linear|sentry|slack|salesforce)\b/.test(text) && /connector|integration only|official api/.test(text);
}

const existing = JSON.parse(fs.readFileSync(SKILLS_JSON, "utf8"));
const known = new Set(existing.map((item) => item.source_url));
const slugs = new Set(existing.map((item) => item.slug));
const added = [];
const skipped = { template: 0, no_skill: 0, no_license: 0, vendor: 0, duplicate: 0, no_summary: 0 };

for (const full of REPOS) {
  const [owner, name] = full.split("/");
  await sleep(150);
  const repo = await fetchGithubRepo(owner, name, headers());
  if (repo.kind !== "ok") {
    console.error(`Skip repo ${full}: ${repo.kind}`);
    continue;
  }
  const repoSpdx = repo.body?.license?.spdx_id || "";
  const tree = await gh(`/repos/${full}/git/trees/${repo.body.default_branch}?recursive=1`);
  const skillPaths = (tree?.tree || []).map((item) => item.path).filter((item) => item.endsWith("/SKILL.md") || item === "SKILL.md");
  for (const skillPath of skillPaths.sort()) {
    const folder = skillPath.split("/").slice(0, -1).pop() || name;
    if (/template|example-skill|skeleton/i.test(skillPath)) {
      skipped.template += 1;
      continue;
    }
    const sourceUrl = `https://github.com/${full}/blob/${repo.body.default_branch}/${skillPath}`;
    if (known.has(sourceUrl)) {
      skipped.duplicate += 1;
      continue;
    }
    await sleep(120);
    const file = await gh(`/repos/${full}/contents/${skillPath}`);
    if (!file?.content) {
      skipped.no_skill += 1;
      continue;
    }
    const markdown = Buffer.from(file.content, "base64").toString("utf8");
    const meta = frontmatter(markdown);
    if (!meta.name && !meta.description) {
      skipped.no_skill += 1;
      continue;
    }
    const folderPath = skillPath.split("/").slice(0, -1).join("/");
    await sleep(120);
    const listing = await gh(`/repos/${full}/contents/${folderPath}`);
    const licenseFile = Array.isArray(listing)
      ? listing.find((item) => /^license(\.|$)/i.test(item.name))
      : null;
    let license = repoSpdx;
    let licenseUrl = `https://github.com/${full}/blob/${repo.body.default_branch}/LICENSE`;
    if (licenseFile) {
      await sleep(120);
      const licenseBody = await gh(`/repos/${full}/contents/${licenseFile.path}`);
      const licenseText = licenseBody?.content ? Buffer.from(licenseBody.content, "base64").toString("utf8") : "";
      if (/Apache License/i.test(licenseText)) license = "Apache-2.0";
      else if (/MIT License/i.test(licenseText)) license = "MIT";
      licenseUrl = licenseFile.html_url || licenseUrl;
    }
    if (!license || license === "NOASSERTION" || !PERMISSIVE.has(license)) {
      skipped.no_license += 1;
      continue;
    }
    const description = meta.description || "";
    if (vendorOnly(description, folder)) {
      skipped.vendor += 1;
      continue;
    }
    const pair = SUMMARIES[folder];
    if (!pair) {
      skipped.no_summary += 1;
      continue;
    }
    let slug = folder.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (slugs.has(slug)) slug = `${owner}-${slug}`.slice(0, 80);
    const files = Array.isArray(listing)
      ? listing.map((item) => (item.type === "dir" ? `${item.name}/` : item.name)).sort()
      : ["SKILL.md"];
    const entry = {
      slug,
      name: folder.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
      group: "development",
      summary_en: pair[0],
      summary_zh: pair[1],
      author: owner,
      repo: `https://github.com/${full}`,
      path: skillPath,
      source_url: sourceUrl,
      license,
      license_url: licenseUrl,
      install: `mkdir -p ~/.claude/skills/${folder}\ngit clone --depth 1 https://github.com/${full}.git /tmp/${name}\ncp -R /tmp/${name}/${folderPath} ~/.claude/skills/${folder}\nRestart the client so it reads the new skill folder.`,
      files,
      install_command: `npx skills add https://github.com/${full}/tree/${repo.body.default_branch}/${folderPath}`,
    };
    fs.mkdirSync(DOCS, { recursive: true });
    fs.writeFileSync(path.join(DOCS, `${slug}.md`), markdown);
    added.push(entry);
    slugs.add(slug);
    known.add(sourceUrl);
  }
}

added.sort((a, b) => a.slug.localeCompare(b.slug));
const next = [...existing, ...added];
fs.writeFileSync(SKILLS_JSON, `${JSON.stringify(next, null, 2)}\n`);
console.log(JSON.stringify({ repos: REPOS, added: added.map((item) => item.slug), skipped }, null, 2));
