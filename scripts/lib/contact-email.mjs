/**
 * Require a contact email on outside pull requests that add a new listing.
 * The pull request body is read from PR_BODY or from the GitHub Actions event
 * file (GITHUB_EVENT_PATH). Workflows do not need a new env var.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";

export const REPO = "siopenany/justmcp";
export const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
export const EMAIL_RULE_EFFECTIVE_AT = "2026-12-23T08:30:00Z";
export const CONTACT_PRIVACY =
  "The email is used only by the JustMCP team to contact you about the listing and is not displayed on JustMCP listing pages. GitHub issues and pull request descriptions are public, so use an address you're comfortable sharing.";

export function openedBeforeEmailRule(createdAt = "") {
  const created = Date.parse(createdAt);
  const cutoff = Date.parse(EMAIL_RULE_EFFECTIVE_AT);
  return Number.isFinite(created) && created < cutoff;
}

export function bodyHasEmail(body = "") {
  return EMAIL_RE.test(String(body || ""));
}

export function isNewListingPath(file = "") {
  const path = String(file).trim();
  return /^servers\/[^/]+\/[^/]+\.json$/.test(path) || /^src\/data\/skill-docs\/[^/]+\.md$/.test(path);
}

export function skipContactEmailReason({
  author = "",
  authorType = "",
  association = "",
  headRef = "",
  isFork = "",
  headRepo = "",
  createdAt = "",
} = {}) {
  const login = String(author).toLowerCase();
  if (!login) return "no-author";
  if (authorType === "Bot" || login.endsWith("[bot]")) return "bot";
  if (login === "siopenany") return "maintainer";
  if (["OWNER", "MEMBER"].includes(String(association))) return "maintainer";
  if (String(headRef).toLowerCase().startsWith("cursor/")) return "cursor-branch";
  if (String(headRepo).toLowerCase() === REPO || String(isFork) === "false") return "maintainer-branch";
  if (openedBeforeEmailRule(createdAt)) return "opened before the contact email rule took effect";
  return "";
}

export function readPullRequestContext(env = process.env, readFile = (file) => fs.readFileSync(file, "utf8")) {
  const context = {
    author: env.PR_AUTHOR || "",
    authorType: env.PR_AUTHOR_TYPE || "",
    association: env.PR_AUTHOR_ASSOCIATION || "",
    headRef: env.PR_HEAD_REF || env.GITHUB_HEAD_REF || "",
    isFork: env.PR_IS_FORK || "",
    headRepo: env.PR_HEAD_REPO || "",
    body: Object.prototype.hasOwnProperty.call(env, "PR_BODY") ? env.PR_BODY : undefined,
    createdAt: env.PR_CREATED_AT || "",
    inActions: env.GITHUB_ACTIONS === "true",
  };
  const eventPath = env.GITHUB_EVENT_PATH || "";
  if (!eventPath) return context;
  try {
    const event = JSON.parse(readFile(eventPath));
    const pull = event?.pull_request || {};
    if (!context.author) context.author = pull.user?.login || "";
    if (!context.authorType) context.authorType = pull.user?.type || "";
    if (!context.association) context.association = pull.author_association || "";
    if (!context.headRef) context.headRef = pull.head?.ref || "";
    if (!context.isFork && pull.head?.repo && typeof pull.head.repo.fork === "boolean") {
      context.isFork = String(pull.head.repo.fork);
    }
    if (!context.headRepo) context.headRepo = pull.head?.repo?.full_name || "";
    if (!context.createdAt) context.createdAt = pull.created_at || "";
    if (context.body === undefined) context.body = pull.body || "";
  } catch {
    // Leave the env-derived context in place when the event file cannot be read.
  }
  return context;
}

export function addedListingFiles({ env = process.env, root, base = env.PR_BASE || "main" } = {}) {
  if (env.PR_ADDED_FILES) {
    return env.PR_ADDED_FILES.split("\n").map((line) => line.trim()).filter(isNewListingPath);
  }
  try {
    const out = execSync(`git diff --name-only --diff-filter=A origin/${base}...HEAD`, {
      cwd: root,
      encoding: "utf8",
    });
    return out.split("\n").map((line) => line.trim()).filter(isNewListingPath);
  } catch {
    return [];
  }
}

export function contactEmailFailure(context, addedFiles) {
  if (!addedFiles.length) return "";
  const skip = skipContactEmailReason(context);
  if (skip) return "";
  if (context.body === undefined) {
    if (context.inActions) {
      return `Could not read the pull request description to check for a contact email. Add a contact email to the pull request description (required). X and Telegram are optional. ${CONTACT_PRIVACY}`;
    }
    return "";
  }
  if (bodyHasEmail(context.body)) return "";
  return `This pull request adds a new listing and the description has no contact email. Add a contact email to the pull request description (required). X and Telegram are optional. ${CONTACT_PRIVACY}`;
}
