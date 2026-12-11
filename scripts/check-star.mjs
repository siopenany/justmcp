/**
 * Pull-request check: a fork PR must show a public star on siopenany/justmcp.
 * Maintainer and bot pull requests are skipped. Rate limits and incomplete
 * pages do not fail the check.
 *
 *   PR_AUTHOR, PR_AUTHOR_TYPE, PR_IS_FORK, PR_HEAD_REPO, GITHUB_TOKEN
 */
import path from "node:path";
import { pathToFileURL } from "node:url";

export const REPO = "siopenany/justmcp";
const PAGE_CAP = 15;

export function skipReason({ author = "", authorType = "", isFork = "", headRepo = "" }) {
  const login = author.toLowerCase();
  if (authorType === "Bot" || login.endsWith("[bot]")) return "bot";
  if (login === "siopenany") return "maintainer";
  if (String(headRepo).toLowerCase() === REPO || String(isFork) === "false") return "maintainer-branch";
  if (String(isFork) !== "true") return "unknown-fork";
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

export async function readStars(fetchImpl, token, author) {
  const pages = [];
  for (let page = 1; page <= PAGE_CAP; page += 1) {
    const response = await fetchImpl(
      `https://api.github.com/users/${encodeURIComponent(author)}/starred?per_page=100&page=${page}`,
      {
        headers: {
          accept: "application/vnd.github+json",
          authorization: `Bearer ${token}`,
          "user-agent": "justmcp-star-check",
          "x-github-api-version": "2022-11-28",
        },
      },
    );
    if (response.status === 403 || response.status === 429) return { status: "rate", pages };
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

function fail(message) {
  console.error(message);
  console.log(`::error::${message}`);
  process.exitCode = 1;
}

export async function main(env = process.env, fetchImpl = fetch) {
  const author = env.PR_AUTHOR || "";
  const reason = skipReason({
    author,
    authorType: env.PR_AUTHOR_TYPE || "",
    isFork: env.PR_IS_FORK || "",
    headRepo: env.PR_HEAD_REPO || "",
  });
  if (reason) {
    note(`Star check skipped (${reason}).`);
    return;
  }
  const token = env.GITHUB_TOKEN || env.GH_TOKEN || "";
  if (!token) {
    note("Star check skipped (no token).");
    return;
  }
  const result = await readStars(fetchImpl, token, author);
  if (result.status === "rate") {
    note("Star check skipped because GitHub rate-limited the request.");
    return;
  }
  if (result.status !== "ok") {
    note(`Star check skipped because the GitHub API returned ${result.code}.`);
    return;
  }
  const decision = decideStars(result.pages);
  if (decision === "starred") {
    note(`${author} has starred ${REPO}.`);
    return;
  }
  if (decision === "incomplete") {
    note("Star check skipped because the public star list was longer than this check reads.");
    return;
  }
  fail(
    `${author} has not starred ${REPO} in their public stars. Star https://github.com/${REPO} and run this check again. A private star list is not visible here.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
