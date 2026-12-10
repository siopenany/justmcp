/**
 * Post one validation comment on a pull request.
 * Uses this checkout's validator (the base branch when called from pull_request_target)
 * and the pull request's listing files. It does not execute code from the pull request.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ROOT } from "./lib/rules.mjs";

const token = process.env.GITHUB_TOKEN;
const repository = process.env.REPO;
const number = process.env.PR_NUMBER;
if (!token || !repository || !number) {
  console.log("Missing GITHUB_TOKEN, REPO, or PR_NUMBER; skipping comment.");
  process.exit(0);
}

const headers = {
  authorization: `Bearer ${token}`,
  accept: "application/vnd.github+json",
  "user-agent": "justmcp-validate",
};

const pull = await api(`/repos/${repository}/pulls/${number}`);
const files = await api(`/repos/${repository}/pulls/${number}/files?per_page=100`);
const search = await api(
  `/search/issues?q=${encodeURIComponent(`repo:${repository} is:pr is:open author:${pull.user.login}`)}`,
);

const serverFiles = files.filter((file) => /^servers\/[^/]+\/[^/]+\.json$/.test(file.filename));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "justmcp-"));
fs.cpSync(path.join(ROOT, "servers"), temp, { recursive: true });
for (const file of serverFiles) {
  const target = path.join(temp, file.filename.replace(/^servers\//, ""));
  if (file.status === "removed") {
    fs.rmSync(target, { force: true });
    continue;
  }
  const payload = await api(`/repos/${repository}/contents/${file.filename}?ref=${pull.head.sha}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, Buffer.from(payload.content, "base64"));
}

const labels = (pull.labels || []).map((label) => label.name).join(",");
const result = spawnSync("node", ["scripts/validate.mjs", "--online", "--pr"], {
  cwd: ROOT,
  encoding: "utf8",
  env: {
    ...process.env,
    SERVERS_DIR: temp,
    PR_FILES: serverFiles.map((file) => file.filename).join("\n"),
    PR_AUTHOR: pull.user.login,
    PR_AUTHOR_ASSOCIATION: pull.author_association || "",
    PR_LABELS: labels,
    AUTHOR_OPEN_PRS: String(search.total_count || 0),
  },
});
const output = `${result.stdout || ""}${result.stderr || ""}`.trim() || "No validator output.";
const body = `<!-- justmcp-validate -->
Validation uses the base branch's checker and does not run code from this pull request.

\`\`\`
${output.slice(0, 60000)}
\`\`\`

Merges usually happen within 2 days. That is a target, not a guarantee.
`;

const comments = await api(`/repos/${repository}/issues/${number}/comments?per_page=100`);
const existing = comments.find((comment) => String(comment.body || "").includes("<!-- justmcp-validate -->"));
if (existing) {
  await api(`/repos/${repository}/issues/comments/${existing.id}`, { method: "PATCH", body: JSON.stringify({ body }) });
} else {
  await api(`/repos/${repository}/issues/${number}/comments`, { method: "POST", body: JSON.stringify({ body }) });
}
process.exit(result.status ?? 1);

async function api(pathname, options = {}) {
  const response = await fetch(`https://api.github.com${pathname}`, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status} ${pathname}: ${text.slice(0, 300)}`);
  }
  return response.json();
}
