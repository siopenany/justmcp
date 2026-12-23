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

const REPOS = [
  "obra/superpowers",
  "addyosmani/agent-skills",
  "mattpocock/skills",
  "DietrichGebert/ponytail",
  "getsentry/skills",
  "huggingface/skills",
  "cloudflare/skills",
  "expo/skills",
  "prisma/skills",
  "supabase/agent-skills",
  "grafana/skills",
  "anthropics/claude-plugins-official",
  "google/skills",
  "google-gemini/gemini-skills",
  "stripe/ai",
  "mongodb/agent-skills",
  "neondatabase/agent-skills",
  "ClickHouse/agent-skills",
  "redis/agent-skills",
  "microsoft/playwright",
];
const SKIP_FOLDERS = new Set([
  "setup-matt-pocock-skills",
  "migrate-to-shoehorn",
  "scaffold-exercises",
  "ponytail-help",
  "ponytail-gain",
]);
const PERMISSIVE = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
  "Unlicense",
  "MPL-2.0",
  "CC-BY-4.0",
  "CC-BY-3.0",
]);
/** Skill paths to import from the larger repos. Other SKILL.md files in those repos are left out. */
const INCLUDE = {
  "getsentry/skills": new Set([
    "skills/agents-md/SKILL.md",
    "skills/code-review/SKILL.md",
    "skills/code-simplifier/SKILL.md",
    "skills/commit/SKILL.md",
    "skills/create-branch/SKILL.md",
    "skills/doc-coauthoring/SKILL.md",
    "skills/find-bugs/SKILL.md",
    "skills/gha-security-review/SKILL.md",
    "skills/iterate-pr/SKILL.md",
    "skills/prompt-optimizer/SKILL.md",
    "skills/security-review/SKILL.md",
    "skills/security-model/SKILL.md",
    "skills/skill-writer/SKILL.md",
    "skills/skill-scanner/SKILL.md",
    "skills/secret-serialization/SKILL.md",
    "skills/django-access-review/SKILL.md",
    "skills/django-perf-review/SKILL.md",
    "skills/claude-settings-audit/SKILL.md",
    "skills/pr-writer/SKILL.md",
    "skills/gh-review-requests/SKILL.md",
  ]),
  "huggingface/skills": new Set([
    "skills/hf-cli/SKILL.md",
    "skills/huggingface-datasets/SKILL.md",
    "skills/huggingface-gradio/SKILL.md",
    "skills/huggingface-papers/SKILL.md",
    "skills/huggingface-spaces/SKILL.md",
    "skills/huggingface-trackio/SKILL.md",
    "skills/huggingface-vision-trainer/SKILL.md",
    "skills/train-sentence-transformers/SKILL.md",
    "skills/transformers-js/SKILL.md",
    "skills/trl-training/SKILL.md",
    "skills/hf-mem/SKILL.md",
  ]),
  "cloudflare/skills": new Set([
    "skills/agents-sdk/SKILL.md",
    "skills/durable-objects/SKILL.md",
    "skills/nextjs-on-cloudflare/SKILL.md",
    "skills/web-perf/SKILL.md",
    "skills/workers-best-practices/SKILL.md",
    "skills/workers-development/SKILL.md",
    "skills/workers-profiling/SKILL.md",
    "skills/wrangler/SKILL.md",
    "skills/sandbox-stable/SKILL.md",
    "skills/frameworks-on-cloudflare/SKILL.md",
    "skills/turnstile-spin/SKILL.md",
    "skills/cloudflare-app-bootstrap/SKILL.md",
  ]),
  "expo/skills": new Set([
    "plugins/expo/skills/expo-router/SKILL.md",
    "plugins/expo/skills/expo-upgrade/SKILL.md",
    "plugins/expo/skills/expo-animation/SKILL.md",
    "plugins/expo/skills/expo-data-fetching/SKILL.md",
    "plugins/expo/skills/expo-design-system/SKILL.md",
    "plugins/expo/skills/expo-module/SKILL.md",
    "plugins/expo/skills/expo-native-ui/SKILL.md",
    "plugins/expo/skills/expo-web-to-native/SKILL.md",
    "plugins/expo/skills/expo-project-structure/SKILL.md",
    "plugins/expo/skills/expo-dev-client/SKILL.md",
    "plugins/expo/skills/expo-ui/SKILL.md",
    "plugins/expo/skills/eas-update/SKILL.md",
    "plugins/expo/skills/expo-dom/SKILL.md",
    "plugins/expo/skills/expo-brownfield/SKILL.md",
    "plugins/expo/skills/expo-app-clip/SKILL.md",
  ]),
  "prisma/skills": new Set([
    "prisma-cli/SKILL.md",
    "prisma-client-api/SKILL.md",
    "prisma-orm-setup/SKILL.md",
    "prisma-upgrade-v7/SKILL.md",
    "prisma-driver-adapter-implementation/SKILL.md",
  ]),
  "supabase/agent-skills": new Set([
    "skills/supabase-postgres-best-practices/SKILL.md",
    "skills/supabase/SKILL.md",
  ]),
  "grafana/skills": new Set([
    "skills/grafana-core/promql/SKILL.md",
    "skills/grafana-core/opentelemetry/SKILL.md",
    "skills/grafana-core/dashboarding/SKILL.md",
    "skills/grafana-core/alerting-irm/SKILL.md",
    "skills/grafana-k6/k6/SKILL.md",
    "skills/grafana-k6/k6-browser-test/SKILL.md",
    "skills/grafana-k6/k6-perf-test-website/SKILL.md",
    "skills/grafana-lgtm/prometheus/SKILL.md",
    "skills/grafana-lgtm/loki/SKILL.md",
    "skills/grafana-lgtm/tempo/SKILL.md",
  ]),
  "anthropics/claude-plugins-official": new Set([
    "plugins/claude-security/skills/attack-surface-analysis/SKILL.md",
    "plugins/claude-security/skills/ci-review/SKILL.md",
    "plugins/claude-md-management/skills/claude-md-improver/SKILL.md",
    "plugins/session-report/skills/session-report/SKILL.md",
    "plugins/plugin-dev/skills/skill-development/SKILL.md",
    "plugins/plugin-dev/skills/agent-development/SKILL.md",
    "plugins/plugin-dev/skills/hook-development/SKILL.md",
  ]),
  "google/skills": new Set([
    "skills/developers/gerrit-code-review/SKILL.md",
    "skills/developers/migrate-to-rust/SKILL.md",
  ]),
  "google-gemini/gemini-skills": new Set([
    "skills/gemini-api-dev/SKILL.md",
    "skills/gemini-live-api-dev/SKILL.md",
  ]),
  "stripe/ai": new Set(["skills/stripe-best-practices/SKILL.md"]),
  "mongodb/agent-skills": new Set([
    "skills/mongodb-connection/SKILL.md",
    "skills/mongodb-mcp-setup/SKILL.md",
    "skills/mongodb-natural-language-querying/SKILL.md",
    "skills/mongodb-query-optimizer/SKILL.md",
    "skills/mongodb-schema-design/SKILL.md",
    "skills/mongodb-search-and-ai/SKILL.md",
  ]),
  "neondatabase/agent-skills": new Set([
    "skills/neon-ai-gateway/SKILL.md",
    "skills/neon-auth/SKILL.md",
    "skills/neon-functions/SKILL.md",
    "skills/neon-object-storage/SKILL.md",
    "skills/neon-postgres/SKILL.md",
    "skills/neon-realtime/SKILL.md",
  ]),
  "ClickHouse/agent-skills": new Set([
    "skills/chdb-sql/SKILL.md",
    "skills/clickhouse-js-node-coding/SKILL.md",
    "skills/clickhouse-js-node-troubleshooting/SKILL.md",
    "skills/clickstack-otel-collector/SKILL.md",
  ]),
  "redis/agent-skills": new Set([
    "skills/redis-connections/SKILL.md",
    "skills/redis-core/SKILL.md",
    "skills/redis-observability/SKILL.md",
    "skills/redis-search/SKILL.md",
    "skills/redis-security/SKILL.md",
  ]),
  "microsoft/playwright": new Set([
    "packages/playwright-core/src/tools/skills/playwright-cli/SKILL.md",
    "packages/playwright-core/src/tools/skills/playwright-component-testing/SKILL.md",
    "packages/playwright-core/src/tools/skills/playwright-trace/SKILL.md",
  ]),
};
const GROUPS = {
  "getsentry/doc-coauthoring": "documents",
  "huggingface/huggingface-papers": "documents",
  "expo/expo-animation": "design",
  "expo/expo-design-system": "design",
  "expo/expo-native-ui": "design",
  "expo/expo-ui": "design",
  "huggingface/huggingface-datasets": "data",
  "huggingface/huggingface-trackio": "data",
  "huggingface/huggingface-vision-trainer": "data",
  "huggingface/train-sentence-transformers": "data",
  "huggingface/trl-training": "data",
  "huggingface/hf-mem": "data",
  "expo/expo-data-fetching": "data",
  "mongodb/mongodb-natural-language-querying": "data",
  "mongodb/mongodb-search-and-ai": "data",
  "neondatabase/neon-postgres": "data",
  "neondatabase/neon-object-storage": "data",
  "neondatabase/neon-realtime": "data",
  "ClickHouse/chdb-sql": "data",
  "ClickHouse/clickstack-otel-collector": "data",
  "redis/redis-core": "data",
  "redis/redis-search": "data",
  "redis/redis-observability": "data",
  "supabase/supabase-postgres-best-practices": "data",
  "grafana/promql": "data",
  "grafana/opentelemetry": "data",
  "grafana/dashboarding": "data",
  "grafana/alerting-irm": "data",
  "grafana/prometheus": "data",
  "grafana/loki": "data",
  "grafana/tempo": "data",
  "getsentry/agents-md": "practice",
  "getsentry/prompt-optimizer": "practice",
  "getsentry/skill-writer": "practice",
  "getsentry/skill-scanner": "practice",
  "getsentry/claude-settings-audit": "practice",
  "getsentry/gh-review-requests": "practice",
  "anthropics/claude-md-improver": "practice",
  "anthropics/session-report": "practice",
  "anthropics/skill-development": "practice",
  "anthropics/agent-development": "practice",
};
const NAMES = {
  "huggingface/hf-cli": "HF CLI",
  "huggingface/hf-mem": "GPU memory",
  "huggingface/huggingface-datasets": "Hugging Face datasets",
  "huggingface/huggingface-gradio": "Gradio",
  "huggingface/huggingface-papers": "Hugging Face papers",
  "huggingface/huggingface-spaces": "Hugging Face Spaces",
  "huggingface/huggingface-trackio": "Trackio",
  "huggingface/huggingface-vision-trainer": "Vision trainer",
  "huggingface/trl-training": "TRL training",
  "cloudflare/workers-best-practices": "Workers practices",
  "expo/eas-update": "EAS Update",
  "prisma/prisma-cli": "Prisma CLI",
  "prisma/prisma-client-api": "Prisma Client",
  "prisma/prisma-orm-setup": "Prisma ORM setup",
  "prisma/prisma-upgrade-v7": "Prisma v7 upgrade",
  "prisma/prisma-driver-adapter-implementation": "Prisma driver adapters",
  "supabase/supabase-postgres-best-practices": "Postgres practices",
  "grafana/promql": "PromQL",
  "grafana/alerting-irm": "Alerting",
  "grafana/opentelemetry": "OpenTelemetry",
  "grafana/dashboarding": "Dashboards",
  "grafana/k6": "k6",
  "grafana/k6-browser-test": "k6 browser test",
  "grafana/k6-perf-test-website": "k6 website test",
  "getsentry/gha-security-review": "Actions security review",
  "google-gemini/gemini-api-dev": "Gemini API",
  "google-gemini/gemini-live-api-dev": "Gemini Live API",
  "stripe/stripe-best-practices": "Stripe integration",
  "mongodb/mongodb-connection": "MongoDB connections",
  "mongodb/mongodb-mcp-setup": "MongoDB MCP setup",
  "mongodb/mongodb-query-optimizer": "MongoDB query optimizer",
  "mongodb/mongodb-schema-design": "MongoDB schema design",
  "mongodb/mongodb-search-and-ai": "MongoDB search",
  "ClickHouse/clickhouse-js-node-coding": "ClickHouse Node.js client",
  "ClickHouse/clickhouse-js-node-troubleshooting": "ClickHouse Node.js troubleshooting",
  "ClickHouse/clickstack-otel-collector": "ClickStack collector",
  "microsoft/playwright-cli": "Playwright CLI",
  "microsoft/playwright-component-testing": "Playwright component tests",
  "microsoft/playwright-trace": "Playwright traces",
};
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
  "getsentry/agents-md": ["Write a short AGENTS.md or CLAUDE.md for this repository.", "为这个仓库写一份简短的 AGENTS.md 或 CLAUDE.md。"],
  "getsentry/code-review": ["Review a change for security, performance, tests, and design.", "从安全、性能、测试和设计审查一次改动。"],
  "getsentry/code-simplifier": ["Simplify code without changing what it does.", "在不改变行为的前提下简化代码。"],
  "getsentry/commit": ["Write a conventional commit message that names the issue.", "写一条带 issue 编号的约定式提交说明。"],
  "getsentry/create-branch": ["Create a consistently named git branch before the work starts.", "在开始工作前，建一个命名一致的 git 分支。"],
  "getsentry/doc-coauthoring": ["Draft a spec or decision note with the person, in stages.", "分阶段和人一起起草规格或决策说明。"],
  "getsentry/find-bugs": ["Look through the current branch for bugs and security issues.", "在当前分支里查找故障和安全问题。"],
  "getsentry/gha-security-review": ["Review GitHub Actions workflows for ways they can be abused.", "检查 GitHub Actions 工作流有没有可被滥用的地方。"],
  "getsentry/iterate-pr": ["Keep fixing a pull request until CI and review comments are addressed.", "持续修改 Pull Request，直到 CI 和审查意见都处理完。"],
  "getsentry/prompt-optimizer": ["Rewrite an agent prompt until the instructions are clear.", "改写 Agent 提示词，直到说明清楚。"],
  "getsentry/security-review": ["Review code for injection, auth, and other vulnerabilities.", "检查代码里的注入、鉴权和其它漏洞。"],
  "getsentry/security-model": ["Write the threat model and trust boundaries for a repository.", "写下仓库的威胁模型和信任边界。"],
  "getsentry/skill-writer": ["Write or revise a SKILL.md another agent can reuse.", "撰写或修改一份其他 Agent 能复用的 SKILL.md。"],
  "getsentry/skill-scanner": ["Check a skill folder for unsafe instructions before installing it.", "安装前检查技能文件夹里有没有不安全的说明。"],
  "getsentry/secret-serialization": ["Find secrets that leak through logs, repr, or JSON output.", "找出会从日志、repr 或 JSON 输出里漏出的密钥。"],
  "getsentry/django-access-review": ["Review Django views and queries for broken access checks.", "检查 Django 视图和查询里失效的访问控制。"],
  "getsentry/django-perf-review": ["Find repeated queries and other Django ORM slowdowns.", "找出重复查询和其它 Django ORM 变慢的地方。"],
  "getsentry/claude-settings-audit": ["Recommend Claude Code permissions that match this repository.", "按这个仓库给出合适的 Claude Code 权限建议。"],
  "getsentry/pr-writer": ["Write the pull request title and description for the current branch.", "为当前分支写 Pull Request 标题和说明。"],
  "getsentry/gh-review-requests": ["List open pull requests that are waiting on your review.", "列出还在等你审查的 Pull Request。"],
  "huggingface/hf-cli": ["Download, upload, and manage models and datasets on the Hugging Face Hub.", "在 Hugging Face Hub 上下载、上传和管理模型与数据集。"],
  "huggingface/huggingface-datasets": ["Read dataset rows, splits, and filters from the dataset viewer.", "从数据集查看器读取数据行、划分和筛选结果。"],
  "huggingface/huggingface-gradio": ["Build or debug a Gradio demo in Python.", "用 Python 搭建或调试一个 Gradio 演示。"],
  "huggingface/huggingface-papers": ["Read a paper page and its linked models and datasets.", "阅读论文页面，以及它关联的模型和数据集。"],
  "huggingface/huggingface-spaces": ["Build and deploy an app on Hugging Face Spaces.", "在 Hugging Face Spaces 上构建并部署应用。"],
  "huggingface/huggingface-trackio": ["Log training metrics and look them up later.", "记录训练指标，并在之后查回来。"],
  "huggingface/huggingface-vision-trainer": ["Train or fine-tune a vision model for detection or classification.", "训练或微调用于检测或分类的视觉模型。"],
  "huggingface/train-sentence-transformers": ["Train or fine-tune a sentence embedding model.", "训练或微调句子向量模型。"],
  "huggingface/transformers-js": ["Run a model in JavaScript with Transformers.js.", "用 Transformers.js 在 JavaScript 里运行模型。"],
  "huggingface/trl-training": ["Fine-tune a language model with supervised or preference training.", "用监督训练或偏好训练微调语言模型。"],
  "huggingface/hf-mem": ["Estimate whether a model fits in the GPU memory you have.", "估算一个模型能不能放进现有的 GPU 内存。"],
  "cloudflare/agents-sdk": ["Build or debug an app on the Cloudflare Agents SDK.", "在 Cloudflare Agents SDK 上构建或调试应用。"],
  "cloudflare/durable-objects": ["Build Durable Objects for state that has to stay coordinated.", "用 Durable Objects 做需要保持协调的状态。"],
  "cloudflare/nextjs-on-cloudflare": ["Run a Next.js app on Cloudflare Workers.", "把 Next.js 应用跑在 Cloudflare Workers 上。"],
  "cloudflare/web-perf": ["Find what makes a page slow to load or respond, and fix it.", "找出页面加载或响应变慢的原因并修好。"],
  "cloudflare/workers-best-practices": ["Review a Worker against production practices.", "按生产环境的做法审查一个 Worker。"],
  "cloudflare/workers-development": ["Run and debug a Worker locally, including its bindings and logs.", "在本地运行并调试 Worker，包括绑定和日志。"],
  "cloudflare/workers-profiling": ["Profile CPU and memory for a deployed Worker.", "分析已部署 Worker 的 CPU 和内存。"],
  "cloudflare/wrangler": ["Run Wrangler for local dev, preview, and deploy.", "用 Wrangler 做本地开发、预览和部署。"],
  "cloudflare/sandbox-stable": ["Build an app on the stable Cloudflare Sandbox SDK.", "在稳定版 Cloudflare Sandbox SDK 上构建应用。"],
  "cloudflare/frameworks-on-cloudflare": ["Deploy a web framework onto Cloudflare Workers.", "把一个 Web 框架部署到 Cloudflare Workers。"],
  "cloudflare/turnstile-spin": ["Add Turnstile verification to a frontend and its server check.", "在前端和对应的服务端校验里加上 Turnstile。"],
  "cloudflare/cloudflare-app-bootstrap": ["Connect a Worker's bindings, secrets, and seed data, then check a real request.", "接上 Worker 的绑定、密钥和初始数据，再核对一次真实请求。"],
  "expo/expo-router": ["Set up file-based navigation in an Expo app.", "在 Expo 应用里配置基于文件的导航。"],
  "expo/expo-upgrade": ["Upgrade an Expo SDK and fix the dependency fallout.", "升级 Expo SDK，并处理随之而来的依赖问题。"],
  "expo/expo-animation": ["Choose how a React Native animation should run so it feels right.", "选定 React Native 动画的做法，让它看起来自然。"],
  "expo/expo-data-fetching": ["Fetch, cache, and retry data in an Expo app.", "在 Expo 应用里请求、缓存并重试数据。"],
  "expo/expo-design-system": ["Define theme tokens and reusable components for an Expo app.", "为 Expo 应用定下主题变量和可复用组件。"],
  "expo/expo-module": ["Write a native Expo module in Swift, Kotlin, and TypeScript.", "用 Swift、Kotlin 和 TypeScript 写一个 Expo 原生模块。"],
  "expo/expo-native-ui": ["Build Expo screens that follow native iOS and Android patterns.", "按 iOS 和 Android 的原生习惯做 Expo 界面。"],
  "expo/expo-web-to-native": ["Move a React web app to an iOS and Android app with Expo.", "用 Expo 把 React 网页应用迁到 iOS 和 Android。"],
  "expo/expo-project-structure": ["Lay out folders for a new Expo Router project.", "为新的 Expo Router 项目安排目录。"],
  "expo/expo-dev-client": ["Build a development client for testing on a device.", "构建用于真机测试的开发客户端。"],
  "expo/expo-ui": ["Use native SwiftUI and Compose controls from an Expo app.", "在 Expo 应用里使用 SwiftUI 和 Compose 的原生控件。"],
  "expo/eas-update": ["Publish an over-the-air JavaScript update with EAS Update.", "用 EAS Update 发布一次空中 JavaScript 更新。"],
  "expo/expo-dom": ["Run existing web UI inside an Expo app while you migrate it.", "迁移期间，把现有 Web 界面放进 Expo 应用里运行。"],
  "expo/expo-brownfield": ["Embed Expo in an existing native iOS or Android app.", "把 Expo 嵌进已有的 iOS 或 Android 原生应用。"],
  "expo/expo-app-clip": ["Add an iOS App Clip target to an Expo app.", "给 Expo 应用加上 iOS App Clip 目标。"],
  "prisma/prisma-cli": ["Run Prisma commands to generate the client and apply migrations.", "运行 Prisma 命令来生成客户端并应用迁移。"],
  "prisma/prisma-client-api": ["Write Prisma Client queries, filters, and writes.", "编写 Prisma Client 的查询、筛选和写入。"],
  "prisma/prisma-orm-setup": ["Connect Prisma ORM to a database and fix a broken connection.", "把 Prisma ORM 接到数据库，并修好断掉的连接。"],
  "prisma/prisma-upgrade-v7": ["Upgrade a Prisma project from v6 to v7.", "把 Prisma 项目从 v6 升到 v7。"],
  "prisma/prisma-driver-adapter-implementation": ["Implement or change a Prisma SQL driver adapter.", "实现或修改 Prisma 的 SQL 驱动适配器。"],
  "supabase/supabase-postgres-best-practices": ["Apply Postgres practices when changing tables, indexes, or queries.", "改表、索引或查询时，按 Postgres 的做法来做。"],
  "supabase/supabase": ["Change a Supabase project: schema, auth, policies, and logs.", "改动 Supabase 项目的结构、登录、策略和日志。"],
  "grafana/promql": ["Write and check a PromQL query.", "编写并核对一条 PromQL 查询。"],
  "grafana/opentelemetry": ["Instrument an app with OpenTelemetry and send the signals to Grafana.", "用 OpenTelemetry 给应用加观测，并把信号送到 Grafana。"],
  "grafana/dashboarding": ["Build a Grafana dashboard as JSON and publish it.", "用 JSON 做一块 Grafana 仪表板并发布。"],
  "grafana/alerting-irm": ["Set up Grafana alert rules, contacts, and incident response.", "配置 Grafana 告警规则、通知和事故响应。"],
  "grafana/k6": ["Write a k6 load or stress test and its pass conditions.", "编写 k6 负载或压力测试，以及通过条件。"],
  "grafana/k6-browser-test": ["Turn a user journey into a k6 browser test.", "把一条用户路径写成 k6 浏览器测试。"],
  "grafana/k6-perf-test-website": ["Load-test a public site with k6 protocol and browser checks.", "用 k6 的协议和浏览器检查对公开网站做负载测试。"],
  "grafana/prometheus": ["Work with Prometheus metrics, queries, and recording rules.", "处理 Prometheus 指标、查询和记录规则。"],
  "grafana/loki": ["Query logs with LogQL in Grafana Loki.", "在 Grafana Loki 里用 LogQL 查日志。"],
  "grafana/tempo": ["Store traces in Grafana Tempo and query them with TraceQL.", "把链路存在 Grafana Tempo 里，并用 TraceQL 查询。"],
  "anthropics/attack-surface-analysis": ["Audit an attack surface and write the findings down.", "审计攻击面，并把发现写下来。"],
  "anthropics/ci-review": ["Review CI workflows for ways a job can be turned against the repo.", "检查 CI 工作流有没有会被用来对付仓库的地方。"],
  "anthropics/claude-md-improver": ["Review CLAUDE.md files and tighten the ones that drifted.", "检查 CLAUDE.md，收紧已经走样的文件。"],
  "anthropics/session-report": ["Summarize a Claude Code session from its local transcripts.", "根据本地记录汇总一次 Claude Code 会话。"],
  "anthropics/skill-development": ["Add or revise a skill inside a Claude Code plugin.", "在 Claude Code 插件里新增或修改一项技能。"],
  "anthropics/agent-development": ["Write a subagent definition another session can call.", "写一个其它会话可以调用的子 Agent 定义。"],
  "anthropics/hook-development": ["Add a hook that checks tool use before or after it runs.", "加上钩子，在工具运行前后做检查。"],
  "google/gerrit-code-review": ["Read and update a Gerrit change, including comments and votes.", "阅读并更新 Gerrit 变更，包括评论和投票。"],
  "google/migrate-to-rust": ["Plan a migration of an existing codebase to Rust.", "规划把现有代码库迁到 Rust。"],
  "google-gemini/gemini-api-dev": ["Call the Gemini API for text, images, audio, or video.", "调用 Gemini API 处理文本、图像、音频或视频。"],
  "google-gemini/gemini-live-api-dev": ["Build a live, two-way audio session with the Gemini Live API.", "用 Gemini Live API 做双向实时音频会话。"],
  "stripe/stripe-best-practices": ["Plan a Stripe integration for payments, tax, subscriptions, and API keys.", "规划 Stripe 集成，覆盖收款、税费、订阅和 API 密钥。"],
  "mongodb/mongodb-connection": ["Tune how an application opens and reuses MongoDB connections.", "调整应用如何建立和复用 MongoDB 连接。"],
  "mongodb/mongodb-mcp-setup": ["Install the MongoDB MCP server and point an agent at a database.", "安装 MongoDB MCP 服务器，并把 Agent 接到一个数据库。"],
  "mongodb/mongodb-natural-language-querying": ["Turn a question into a read-only MongoDB find or aggregation.", "把一个问题写成只读的 MongoDB 查询或聚合。"],
  "mongodb/mongodb-query-optimizer": ["Review a MongoDB query and the index it should use.", "检查一条 MongoDB 查询，以及它该用的索引。"],
  "mongodb/mongodb-schema-design": ["Choose a MongoDB document shape before the collection fills up.", "在集合堆满数据之前，先定下文档结构。"],
  "mongodb/mongodb-search-and-ai": ["Use MongoDB text search, vector search, or both together.", "使用 MongoDB 的文本搜索、向量搜索，或两者一起用。"],
  "neondatabase/neon-ai-gateway": ["Call a model through Neon's AI gateway from an app.", "在应用里通过 Neon 的 AI 网关调用模型。"],
  "neondatabase/neon-auth": ["Add Neon Auth to an application.", "给应用加上 Neon Auth。"],
  "neondatabase/neon-functions": ["Write and deploy a Neon function.", "编写并部署一个 Neon 函数。"],
  "neondatabase/neon-object-storage": ["Store and read objects with Neon object storage.", "用 Neon 对象存储存放和读取对象。"],
  "neondatabase/neon-postgres": ["Work with a Neon Postgres database.", "使用 Neon Postgres 数据库。"],
  "neondatabase/neon-realtime": ["Subscribe to Neon realtime updates.", "订阅 Neon 的实时更新。"],
  "ClickHouse/chdb-sql": ["Run SQL against ClickHouse through chDB.", "通过 chDB 对 ClickHouse 运行 SQL。"],
  "ClickHouse/clickhouse-js-node-coding": ["Write application code with the ClickHouse Node.js client.", "用 ClickHouse 的 Node.js 客户端写应用代码。"],
  "ClickHouse/clickhouse-js-node-troubleshooting": ["Diagnose a failure in the ClickHouse Node.js client.", "排查 ClickHouse Node.js 客户端里的失败。"],
  "ClickHouse/clickstack-otel-collector": ["Send OpenTelemetry data into Managed ClickStack.", "把 OpenTelemetry 数据送进 Managed ClickStack。"],
  "redis/redis-connections": ["Pool, pipeline, and cache Redis connections from a client.", "在客户端里做 Redis 连接池、流水线和缓存。"],
  "redis/redis-core": ["Pick a Redis data structure and a consistent key name.", "选定 Redis 数据结构，并使用一致的键名。"],
  "redis/redis-observability": ["Watch Redis memory, connections, and hit rate.", "观察 Redis 的内存、连接和命中率。"],
  "redis/redis-search": ["Define a Redis Search index and query it.", "定义 Redis Search 索引并查询它。"],
  "redis/redis-security": ["Lock down Redis authentication, TLS, and network exposure.", "收紧 Redis 的认证、TLS 和网络暴露面。"],
  "microsoft/playwright-cli": ["Drive a browser and run Playwright tests from the CLI.", "用命令行驱动浏览器并运行 Playwright 测试。"],
  "microsoft/playwright-component-testing": ["Set up Playwright component tests with a story gallery.", "用故事画廊搭建 Playwright 组件测试。"],
  "microsoft/playwright-trace": ["Inspect a Playwright trace from the command line.", "在命令行里查看 Playwright 追踪。"],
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
const skipped = { template: 0, not_selected: 0, no_skill: 0, no_license: 0, vendor: 0, duplicate: 0, no_summary: 0 };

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
    if (INCLUDE[full] && !INCLUDE[full].has(skillPath)) {
      skipped.not_selected += 1;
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
      name: NAMES[`${owner}/${folder}`] || folder.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
      group: GROUPS[`${owner}/${folder}`] || skillGroup(skillPath, folder),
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
      updated: repo.body.pushed_at,
      added: new Date().toISOString().slice(0, 10),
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
