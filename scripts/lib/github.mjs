/**
 * Tell a missing GitHub repository apart from a rate limit or a network failure.
 * GitHub answers 404 both for a public repo that does not exist and for a private
 * repo the token cannot see. Either way the listing cannot be verified.
 */

const RATE_MESSAGE = /rate limit|secondary rate|abuse detection/i;
const GITHUB_TIMEOUT_MS = 20_000;

async function githubFetch(url, headers) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GITHUB_TIMEOUT_MS);
  try {
    return { response: await fetch(url, { headers, signal: controller.signal }) };
  } catch (error) {
    const aborted = error?.name === "AbortError" || error?.name === "TimeoutError";
    return {
      failure: {
        kind: aborted ? "timeout" : "network",
        detail: error instanceof Error ? error.message : String(error),
      },
    };
  } finally {
    clearTimeout(timer);
  }
}

export function classifyGithubResponse({ status, remaining, message }) {
  const text = String(message || "");
  const limited =
    status === 403 ||
    status === 429 ||
    remaining === "0" ||
    RATE_MESSAGE.test(text);
  if (limited && status !== 200) return "rate_limit";
  if (status === 404) return "not_found";
  if (status >= 200 && status < 300) return "ok";
  return "transient";
}

export async function fetchGithubRepo(owner, name, headers) {
  const result = await githubFetch(`https://api.github.com/repos/${owner}/${name}`, headers);
  if (result.failure) return result.failure;
  return classifyResponse(result.response);
}

export async function fetchGithubReadme(owner, name, headers) {
  const result = await githubFetch(`https://api.github.com/repos/${owner}/${name}/readme`, headers);
  if (result.failure) return result.failure;
  return classifyResponse(result.response);
}

async function classifyResponse(response) {
  const remaining = response.headers.get("x-ratelimit-remaining");
  const text = await response.text();
  let message = "";
  let body = null;
  try {
    body = JSON.parse(text);
    message = body?.message || "";
  } catch {
    message = text.slice(0, 180);
  }
  const kind = classifyGithubResponse({ status: response.status, remaining, message });
  return { kind, status: response.status, message, body };
}
