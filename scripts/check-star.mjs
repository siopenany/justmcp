/**
 * Pull-request check for siopenany/justmcp.
 * A missing public star on a fork pull request fails the check.
 * Bots, maintainers, and pull requests that are not from a fork are skipped.
 * Rate limits, API errors, and incomplete star lists fail after retries.
 *
 *   PR_AUTHOR, PR_AUTHOR_TYPE, PR_IS_FORK, PR_HEAD_REPO, PR_CREATED_AT, GITHUB_TOKEN
 */
import path from "node:path";
import { pathToFileURL } from "node:url";

export const REPO = "siopenany/justmcp";
export const PAGE_CAP = 30;
export const ATTEMPTS = 3;
export const STAR_RULE_EFFECTIVE_AT = "2026-12-21T00:40:00Z";

export function openedBeforeStarRule(createdAt = "") {
  const created = Date.parse(createdAt);
  const cutoff = Date.parse(STAR_RULE_EFFECTIVE_AT);
  return Number.isFinite(created) && created < cutoff;
}

export function skipReason({ author = "", authorType = "", isFork = "", headRepo = "", createdAt = "" }) {
  const login = author.toLowerCase();
  if (authorType === "Bot" || login.endsWith("[bot]")) return "bot";
  if (login === "siopenany") return "maintainer";
  if (String(headRepo).toLowerCase() === REPO || String(isFork) === "false") return "maintainer-branch";
  if (String(isFork) !== "true") return "unknown-fork";
  if (openedBeforeStarRule(createdAt)) return "opened before the star rule took effect";
  return "";
}

export function pageHasRepo(page, repo = REPO) {
  return Array.isArray(page) && page.some((item) => String(item?.full_name || "").toLowerCase() === repo);
}

/**
 * @param {Array<{ page: unknown, next: boolean }>} pages
 * @returns {"starred" | "missing" | "incomplete"}
 */
export function decideStars(pages) {
  for (const item of pages) {
    if (pageHasRepo(item.page)) return "starred";
  }
  const last = pages[pages.length - 1];
  if (!last || last.next) return "incomplete";
  return "missing";
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function requestHeaders(token) {
  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "justmcp-star-check",
    "x-github-api-version": "2022-11-28",
  };
  if (token) headers.authorization = `Bearer ${token}`;
  return headers;
}

function retryableStatus(status) {
  return status === 403 || status === 429 || status >= 500;
}

export async function readStars(fetchImpl, token, author, sleep = defaultSleep) {
  const pages = [];
  for (let page = 1; page <= PAGE_CAP; page += 1) {
    let response;
    let lastCode = "network";
    for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
      try {
        response = await fetchImpl(
          `https://api.github.com/users/${encodeURIComponent(author)}/starred?per_page=100&page=${page}`,
          { headers: requestHeaders(token) },
        );
      } catch {
        response = undefined;
        lastCode = "network";
      }
      if (response?.ok) break;
      lastCode = response ? response.status : "network";
      const retry = !response || retryableStatus(response.status);
      if (!retry) return { status: "error", pages, code: lastCode };
      if (attempt < ATTEMPTS) await sleep(1000 * 2 ** (attempt - 1));
    }
    if (!response) return { status: "error", pages, code: lastCode };
    if (response.status === 403 || response.status === 429) return { status: "rate", pages, code: response.status };
    if (!response.ok) return { status: "error", pages, code: response.status };
    const body = await response.json();
    if (!Array.isArray(body)) return { status: "error", pages, code: response.status };
    const next = (response.headers.get("link") || "").includes('rel="next"');
    pages.push({ page: body, next });
    if (pageHasRepo(body) || !next || body.length < 100) break;
  }
  return { status: "ok", pages };
}

function note(message) {
  console.log(message);
  console.log(`::notice::${message}`);
}

function fail(english, chinese) {
  console.log(english);
  console.log(chinese);
  console.log(`::error::${english}`);
  console.log(`::error::${chinese}`);
  process.exitCode = 1;
}

function rerunHint() {
  return "Then re-run this check: push a commit, or close and reopen the pull request. The star list must be public.";
}

function rerunHintZh() {
  return "然后重新运行此检查：推送一个提交，或关闭并重新打开该 Pull Request。Star 列表必须公开。";
}

export async function main(env = process.env, fetchImpl = fetch, sleep = defaultSleep) {
  const author = env.PR_AUTHOR || "";
  const reason = skipReason({
    author,
    authorType: env.PR_AUTHOR_TYPE || "",
    isFork: env.PR_IS_FORK || "",
    headRepo: env.PR_HEAD_REPO || "",
    createdAt: env.PR_CREATED_AT || "",
  });
  if (reason) {
    note(`Star check skipped (${reason}).`);
    return;
  }
  const token = env.GITHUB_TOKEN || env.GH_TOKEN || "";
  const result = await readStars(fetchImpl, token, author, sleep);
  if (result.status === "rate" || result.status !== "ok") {
    fail(
      `Could not verify whether ${author} has starred ${REPO}. ${rerunHint()}`,
      `无法确认 ${author} 是否已 Star ${REPO}。${rerunHintZh()}`,
    );
    return;
  }
  const decision = decideStars(result.pages);
  if (decision === "starred") {
    note(`${author} has starred ${REPO}.`);
    return;
  }
  if (decision === "incomplete") {
    fail(
      `The public star list for ${author} is longer than this check reads, so the star on ${REPO} could not be verified. Re-run this check, or ask a maintainer. The star list must be public.`,
      `${author} 的公开 Star 列表超出本次检查读取的范围，无法确认是否已 Star ${REPO}。请重新运行此检查，或请维护者协助。Star 列表必须公开。`,
    );
    return;
  }
  fail(
    `${author} has not starred ${REPO} in their public stars. Star https://github.com/${REPO}. ${rerunHint()} A pull request from a fork is not merged until that public star is present.`,
    `${author} 尚未在公开 Star 列表中 Star ${REPO}。请先 Star https://github.com/${REPO}。${rerunHintZh()}来自 Fork 的 Pull Request 在完成公开 Star 之前不会合并。`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
