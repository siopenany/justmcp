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

const REPOS = ["obra/superpowers", "addyosmani/agent-skills", "mattpocock/skills", "DietrichGebert/ponytail"];
const SKIP_FOLDERS = new Set([
  "setup-matt-pocock-skills",
  "migrate-to-shoehorn",
  "scaffold-exercises",
  "ponytail-help",
  "ponytail-gain",
]);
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
  "addyosmani/accessibility-engineering": ["Check an interface against WCAG 2.2 AA and fix the failures.", "按 WCAG 2.2 AA 检查界面，并修掉失败项。"],
  "addyosmani/api-and-interface-design": ["Design a stable API or module boundary before other code depends on it.", "在其他代码依赖它之前，先定下稳定的 API 或模块边界。"],
  "addyosmani/browser-testing-with-devtools": ["Inspect a running page when a UI bug is hard to see from the code.", "界面问题从代码里看不清时，到正在运行的页面里检查。"],
  "addyosmani/ci-cd-and-automation": ["Set up the checks that should run before a change is merged.", "配好合并前必须跑过的检查。"],
  "addyosmani/code-review-and-quality": ["Review a change for correctness, risk, and fit with the project.", "从正确性、风险和是否符合项目约定来审查一次改动。"],
  "addyosmani/code-simplification": ["Make working code easier to read without changing what it does.", "在不改变行为的前提下，把能跑的代码改得更好读。"],
  "addyosmani/constraint-driven-development": ["Write down the quality bar so later work does not quietly lower it.", "把质量标准写下来，避免后面的工作悄悄降低它。"],
  "addyosmani/context-engineering": ["Set up the notes an agent needs at the start of a session.", "在一次会话开始时，准备好 Agent 需要的说明。"],
  "addyosmani/debugging-and-error-recovery": ["Find the cause of a failure before changing code to hide it.", "先找到失败原因，再改代码，而不是先把现象盖住。"],
  "addyosmani/deprecation-and-migration": ["Replace an old API without stranding the callers.", "替换旧接口时，不把调用方丢在半路。"],
  "addyosmani/documentation-and-adrs": ["Write a decision down and notice when the docs no longer match the code.", "把决定写下来，并发现文档已经和代码不一致的时候。"],
  "addyosmani/doubt-driven-development": ["Question a non-trivial decision before treating it as settled.", "在把一个不简单的决定当成定论之前，先质疑它。"],
  "addyosmani/frontend-ui-engineering": ["Build an interface that is usable, responsive, and accessible.", "做出能用、能适应屏幕、并且可访问的界面。"],
  "addyosmani/git-workflow-and-versioning": ["Commit and branch the work so the history stays readable.", "把提交和分支整理成读得懂的历史。"],
  "addyosmani/idea-refine": ["Turn a vague idea into a concept you can act on.", "把模糊的想法收成可以动手的概念。"],
  "addyosmani/incremental-implementation": ["Ship a change in small slices you can check.", "把改动拆成可以逐段核对的小步。"],
  "addyosmani/interview-me": ["Ask one question at a time until the real request is clear.", "一次只问一个问题，直到真正的需求清楚。"],
  "addyosmani/observability-and-instrumentation": ["Add logs, metrics, or traces so production behavior can be seen.", "加上日志、指标或链路，让线上行为看得见。"],
  "addyosmani/performance-optimization": ["Find a real performance cost and reduce it.", "找出真实的性能开销并把它降下来。"],
  "addyosmani/planning-and-task-breakdown": ["Break a spec into tasks that can be done in order.", "把规格拆成可以按顺序做的任务。"],
  "addyosmani/security-and-hardening": ["Check input, auth, and storage paths for vulnerabilities.", "检查输入、登录和存储路径上的漏洞。"],
  "addyosmani/shipping-and-launch": ["Walk through what has to be true before a production deploy.", "在上线前逐项确认必须成立的条件。"],
  "addyosmani/source-driven-development": ["Check an approach against the official docs before writing the code.", "写代码前，先对照官方文档核对做法。"],
  "addyosmani/spec-driven-development": ["Write the spec before the implementation starts.", "先写规格，再开始实现。"],
  "addyosmani/test-driven-development": ["Write a failing test, then the code that makes it pass.", "先写会失败的测试，再写让它通过的代码。"],
  "addyosmani/using-agent-skills": ["Pick which skill in this set applies before starting the work.", "开始工作前，先判断这一组里该用哪一项技能。"],
  "mattpocock/ask-matt": ["Pick which skill in this set fits the situation.", "判断这一组里哪一项适合当前情况。"],
  "mattpocock/code-review": ["Review the changes since a known point against the project standards.", "对照项目标准，审查从某个已知点以来的改动。"],
  "mattpocock/codebase-design": ["Name the module boundary before adding more code behind it.", "在往模块后面加代码之前，先说清它的边界。"],
  "mattpocock/diagnosing-bugs": ["Trace a hard bug or a slowdown to a cause.", "把难查的故障或变慢追到原因。"],
  "mattpocock/domain-modeling": ["Agree the words the project uses, and record them.", "统一这个项目用的词，并记下来。"],
  "mattpocock/grill-with-docs": ["Pressure-test a plan and write the decisions down as you go.", "追问一个计划，并把决定随手写成文档。"],
  "mattpocock/implement-spec": ["Implement the spec and tickets that were already written.", "按已经写好的规格和任务单来实现。"],
  "mattpocock/implement": ["Implement a piece of work from a spec or a ticket.", "按规格或任务单实现一块工作。"],
  "mattpocock/improve-codebase-architecture": ["Find modules with a shallow boundary and pick one to change.", "找出边界太浅的模块，并选定一个来改。"],
  "mattpocock/pr": ["Write the pull request description for the current change.", "为当前改动写 Pull Request 说明。"],
  "mattpocock/prototype": ["Build a throwaway prototype to answer one design question.", "做一个用完即弃的原型，只回答一个设计问题。"],
  "mattpocock/research": ["Look up a question in primary sources and save the notes in the repo.", "用第一手来源查一个问题，并把笔记留在仓库里。"],
  "mattpocock/retro": ["Review what happened in a coding session.", "回顾一次编码过程里发生了什么。"],
  "mattpocock/tdd": ["Write the test first, then the code.", "先写测试，再写代码。"],
  "mattpocock/to-spec": ["Turn the current conversation into a spec.", "把当前对话收成一份规格。"],
  "mattpocock/to-tickets": ["Split a plan into small tickets with their dependencies.", "把计划拆成带依赖关系的小任务。"],
  "mattpocock/triage": ["Sort an issue and write a brief an agent can follow.", "给 issue 归类，并写成 Agent 能照做的简报。"],
  "mattpocock/wayfinder": ["Map a large piece of work as decisions and resolve them one by one.", "把一大块工作画成一串决定，再逐个解决。"],
  "mattpocock/wizard": ["Write a short wizard for steps only a person can do.", "为只有人能做的步骤写一个简短向导。"],
  "mattpocock/git-guardrails-claude-code": ["Block destructive git commands in Claude Code before they run.", "在 Claude Code 里，破坏性 git 命令执行前先拦住。"],
  "mattpocock/setup-pre-commit": ["Add a pre-commit hook that runs format, types, and tests.", "加上提交前钩子，跑格式、类型和测试。"],
  "mattpocock/grill-me": ["Pressure-test a plan until the weak points show.", "追问一个计划，直到薄弱处露出来。"],
  "mattpocock/grilling": ["Keep asking about a decision until the reasoning holds.", "对一个决定连续追问，直到理由站得住。"],
  "mattpocock/handoff": ["Write a handoff another agent can resume from.", "写一份交接说明，让另一个 Agent 能接着做。"],
  "mattpocock/teach": ["Explain a concept using the code in this workspace.", "用当前工作区里的代码讲清一个概念。"],
  "mattpocock/to-questionnaire": ["Turn an open decision into questions for someone else to answer.", "把一个还定不下来的问题写成给别人答的问卷。"],
  "mattpocock/wait-what": ["Restate the last message so the point is clear.", "把上一句话重新说清。"],
  "mattpocock/writing-for-agents": ["Write notes that another agent can follow.", "写出另一个 Agent 能照着做的说明。"],
  "DietrichGebert/ponytail": ["Make the smallest change that fully solves the task.", "用能完整解决问题的最小改动来做。"],
  "DietrichGebert/ponytail-audit": ["Review the repo for bugs, missing tests, and code to delete.", "检查仓库里的故障、缺的测试，以及该删的代码。"],
  "DietrichGebert/ponytail-debt": ["Collect deferred shortcuts into one list so they are not forgotten.", "把暂时搁下的捷径收成一份清单，避免忘掉。"],
  "DietrichGebert/ponytail-review": ["Review a diff for bugs, missing tests, and code to delete.", "审查一次差异里的故障、缺的测试和该删的代码。"],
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

function skillGroup(skillPath, folder) {
  const text = `${skillPath} ${folder}`.toLowerCase();
  if (/accessibility|frontend-ui|design/.test(text)) return "design";
  if (/documentation|writing-for-agents|adr/.test(text)) return "documents";
  if (/productivity|grill|handoff|teach|interview|idea-refine|doubt-driven|wait-what|questionnaire/.test(text)) return "practice";
  return "development";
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
    if (/template|example-skill|skeleton|in-progress|\.openclaw\/|benchmarks\//i.test(skillPath) || SKIP_FOLDERS.has(folder)) {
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
    const pair = SUMMARIES[`${owner}/${folder}`] || SUMMARIES[folder];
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
      group: skillGroup(skillPath, folder),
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
