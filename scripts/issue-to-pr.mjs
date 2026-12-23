/**
 * Turn a "Submit an MCP server" issue into a pull request.
 * The pull request is not merged.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { checkLinks, checkSummary, loadSchema, pathErrors, repoParts } from "./lib/rules.mjs";

const token = process.env.GITHUB_TOKEN;
const repository = process.env.REPO;
const number = process.env.ISSUE_NUMBER;
const body = process.env.ISSUE_BODY || "";
if (!token || !repository || !number) {
  console.log("Not running inside an issue workflow.");
  process.exit(0);
}

const fields = parseIssue(body);
const errors = [];
const tasks = String(fields.tasks || "")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean)
  .slice(0, 5);
const listing = {
  name: clip(fields["display name"] || fields.name, 60),
  repo: String(fields.repository || "").replace(/\.git$/, "").replace(/\/$/, ""),
  summary_en: clip(fields["english summary"], 160),
  categories: [fields.category].filter(Boolean),
  tasks,
  transport: fields.transport,
  install: {},
};
if (fields["chinese summary"]?.trim()) listing.summary_zh = clip(fields["chinese summary"], 160);
if (fields["npm package"]?.trim()) listing.install.npm = fields["npm package"].trim();
if (fields["pypi package"]?.trim()) listing.install.pypi = fields["pypi package"].trim();
if (fields["remote https url"]?.trim()) listing.install.url = fields["remote https url"].trim();
if (fields.command?.trim()) listing.install.command = fields.command.trim();
if (fields.arguments?.trim()) listing.install.args = fields.arguments.trim().split(/\s+/);
const envNames = String(fields["environment variable names"] || "")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => /^[A-Z][A-Z0-9_]*$/.test(line));
if (envNames.length) {
  listing.install.env = envNames.map((name) => ({
    name,
    secret: true,
    description: "Set in the client. Do not commit the value.",
  }));
}
const parts = repoParts(listing.repo);
const slug = String(fields.slug || "")
  .trim()
  .toLowerCase();
const owner = parts?.owner.toLowerCase() || "";
const item = { owner, slug, data: listing };
errors.push(...pathErrors(item));
errors.push(...checkSummary(listing.summary_en, "en"));
if (listing.summary_zh) errors.push(...checkSummary(listing.summary_zh, "zh"));
errors.push(...checkLinks(listing));
if (listing.first_party) errors.push("first_party cannot be set from an issue");

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(loadSchema());
if (!validate(listing)) {
  errors.push(...(validate.errors || []).map((error) => `${error.instancePath || "/"} ${error.message}`));
}
if (!listing.install.npm && !listing.install.pypi && !listing.install.url && !(listing.install.command && listing.install.args)) {
  errors.push("Provide an npm package, a PyPI package, a remote HTTPS URL, or a command with arguments.");
}

const contactEmail = String(fields["contact email"] || "").trim();
if (!contactEmail || !/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(contactEmail)) {
  errors.push("A contact email is required. Put it in the Contact email field. The email is used only by the JustMCP team to contact you about the listing and is not displayed on JustMCP listing pages. GitHub issues are public, so use an address you're comfortable sharing.");
}

if (errors.length || !owner || !slug) {
  await comment(
    `Could not open a pull request yet:\n\n${[...new Set(errors)].map((error) => `- ${error}`).join("\n")}\n\nFix the issue fields, or open the pull request yourself. Questions: team@openany.si`,
  );
  process.exit(0);
}

const relative = path.join("servers", owner, `${slug}.json`);
const branch = `issue-${number}-${slug}`.replace(/[^a-z0-9-]/g, "-").slice(0, 80);
execSync(`git checkout -b ${branch}`, { stdio: "inherit" });
fs.mkdirSync(path.dirname(relative), { recursive: true });
fs.writeFileSync(relative, `${JSON.stringify(listing, null, 2)}\n`);
execSync(`git add -- ${JSON.stringify(relative)}`, { stdio: "inherit" });
execSync(
  `git -c user.email=github-actions[bot]@users.noreply.github.com -c user.name='github-actions[bot]' commit -m ${JSON.stringify(`Add ${owner}/${slug} from issue #${number}`)}`,
  { stdio: "inherit" },
);
execSync(`git push -u origin ${branch}`, { stdio: "inherit" });
const xHandle = String(fields["x / twitter handle"] || "").trim();
const telegram = String(fields["telegram username"] || "").trim();
const prBody = [
  `Opened from issue #${number}. Label: from-issue.`,
  "",
  "The data file is Apache-2.0. This pull request is not merged automatically.",
  "",
  "Merges usually happen within 2 days. That is a target, not a guarantee.",
  "",
  "## Contact",
  "",
  "The email is used only by the JustMCP team to contact you about the listing and is not displayed on JustMCP listing pages. GitHub issues and pull request descriptions are public, so use an address you're comfortable sharing.",
  "",
  `- Contact email (required): ${contactEmail}`,
  `- X (optional): ${xHandle}`,
  `- Telegram (optional): ${telegram}`,
].join("\n");
execSync(
  `gh pr create --repo ${repository} --base main --head ${branch} --title ${JSON.stringify(`Add ${owner}/${slug}`)} --body ${JSON.stringify(prBody)} --label from-issue`,
  { stdio: "inherit", env: { ...process.env, GH_TOKEN: token } },
);
await comment(`Opened a pull request for \`servers/${owner}/${slug}.json\` from this issue. It still needs review and is not merged.`);

function clip(value, max) {
  return String(value || "").trim().slice(0, max);
}

function parseIssue(text) {
  const result = {};
  let key = "";
  for (const line of text.split("\n")) {
    const heading = line.match(/^###\s+(.+)$/);
    if (heading) {
      key = heading[1].trim().toLowerCase();
      result[key] = "";
      continue;
    }
    if (!key) continue;
    result[key] += `${line}\n`;
  }
  for (const name of Object.keys(result)) result[name] = result[name].trim();
  return result;
}

async function comment(text) {
  await fetch(`https://api.github.com/repos/${repository}/issues/${number}/comments`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
    },
    body: JSON.stringify({ body: text }),
  });
}
