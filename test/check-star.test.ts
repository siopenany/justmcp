import assert from "node:assert/strict";
import test from "node:test";
import { ATTEMPTS, PAGE_CAP, STAR_RULE_EFFECTIVE_AT, decideStars, main, openedBeforeStarRule, pageHasRepo, readStars, skipReason } from "../scripts/check-star.mjs";

const forkEnv = {
  PR_AUTHOR: "ada",
  PR_AUTHOR_TYPE: "User",
  PR_IS_FORK: "true",
  PR_HEAD_REPO: "ada/justmcp",
  GITHUB_TOKEN: "token",
};

function jsonResponse(body, { status = 200, link = "" } = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (name) => (name.toLowerCase() === "link" ? link : "") },
    json: async () => body,
  };
}

async function withCapturedMain(env, fetchImpl) {
  const logs = [];
  const originalLog = console.log;
  console.log = (...args) => logs.push(args.join(" "));
  const previous = process.exitCode;
  process.exitCode = 0;
  try {
    await main(env, fetchImpl, async () => {});
    return { logs, exitCode: process.exitCode || 0 };
  } finally {
    console.log = originalLog;
    process.exitCode = previous;
  }
}

test("fork pull requests from other people are checked, maintainers and bots are not", () => {
  assert.equal(skipReason({ author: "siopenany", authorType: "User", isFork: "true", headRepo: "siopenany/justmcp-fork" }), "maintainer");
  assert.equal(skipReason({ author: "dependabot[bot]", authorType: "Bot", isFork: "true", headRepo: "x/y" }), "bot");
  assert.equal(skipReason({ author: "ada", authorType: "User", isFork: "false", headRepo: "siopenany/justmcp" }), "maintainer-branch");
  assert.equal(skipReason({ author: "ada", authorType: "User", isFork: "true", headRepo: "ada/justmcp" }), "");
  assert.equal(
    skipReason({
      author: "ada",
      authorType: "User",
      isFork: "true",
      headRepo: "ada/justmcp",
      createdAt: "2026-12-21T00:39:59Z",
    }),
    "opened before the star rule took effect",
  );
  assert.equal(
    skipReason({
      author: "ada",
      authorType: "User",
      isFork: "true",
      headRepo: "ada/justmcp",
      createdAt: STAR_RULE_EFFECTIVE_AT,
    }),
    "",
  );
});

test("pull requests opened before the star rule took effect are grandfathered", () => {
  assert.equal(openedBeforeStarRule("2026-12-20T15:17:10Z"), true);
  assert.equal(openedBeforeStarRule("2026-12-21T00:39:59Z"), true);
  assert.equal(openedBeforeStarRule(STAR_RULE_EFFECTIVE_AT), false);
  assert.equal(openedBeforeStarRule("2026-12-21T00:40:01Z"), false);
  assert.equal(openedBeforeStarRule(""), false);
});

test("a public star is found only on a finished list", () => {
  assert.equal(pageHasRepo([{ full_name: "siopenany/justmcp" }]), true);
  assert.equal(decideStars([{ page: [{ full_name: "other/repo" }], next: false }]), "missing");
  assert.equal(decideStars([{ page: [{ full_name: "siopenany/justmcp" }], next: true }]), "starred");
  assert.equal(decideStars([{ page: [{ full_name: "other/repo" }], next: true }]), "incomplete");
});

test("a public star on a fork pull request passes", async () => {
  const { logs, exitCode } = await withCapturedMain(forkEnv, async () => jsonResponse([{ full_name: "siopenany/justmcp" }]));
  assert.equal(exitCode, 0);
  assert.ok(logs.some((line) => line.includes("has starred siopenany/justmcp")));
});

test("a missing public star fails with English and Chinese errors", async () => {
  const { logs, exitCode } = await withCapturedMain(forkEnv, async () => jsonResponse([{ full_name: "other/repo" }]));
  assert.equal(exitCode, 1);
  assert.ok(logs.some((line) => line.includes("::error::") && line.includes("has not starred") && line.includes("https://github.com/siopenany/justmcp")));
  assert.ok(logs.some((line) => line.includes("::error::") && line.includes("尚未") && line.includes("必须公开")));
  assert.ok(logs.some((line) => line.includes("re-run this check")));
  assert.equal(logs.some((line) => line.includes("optional")), false);
});

test("a fork pull request opened before the star rule is skipped and does not fail", async () => {
  let called = 0;
  const { logs, exitCode } = await withCapturedMain(
    { ...forkEnv, PR_CREATED_AT: "2026-12-20T12:00:00Z" },
    async () => {
      called += 1;
      return jsonResponse([{ full_name: "other/repo" }]);
    },
  );
  assert.equal(called, 0);
  assert.equal(exitCode, 0);
  assert.ok(logs.some((line) => line.includes("Star check skipped (opened before the star rule took effect).")));
});

test("a fork pull request opened when the star rule took effect is still checked", async () => {
  const { exitCode } = await withCapturedMain(
    { ...forkEnv, PR_CREATED_AT: STAR_RULE_EFFECTIVE_AT },
    async () => jsonResponse([{ full_name: "other/repo" }]),
  );
  assert.equal(exitCode, 1);
});

test("bots, the maintainer, and same-repo branches skip the star check", async () => {
  let called = 0;
  const fetchImpl = async () => {
    called += 1;
    return jsonResponse([]);
  };
  for (const env of [
    { ...forkEnv, PR_AUTHOR: "siopenany" },
    { ...forkEnv, PR_AUTHOR: "dependabot[bot]", PR_AUTHOR_TYPE: "Bot" },
    { ...forkEnv, PR_IS_FORK: "false", PR_HEAD_REPO: "siopenany/justmcp" },
  ]) {
    const { exitCode, logs } = await withCapturedMain(env, fetchImpl);
    assert.equal(exitCode, 0);
    assert.ok(logs.some((line) => line.includes("skipped")));
  }
  assert.equal(called, 0);
});

test("rate limits retry and then fail instead of passing", async () => {
  let calls = 0;
  const { logs, exitCode } = await withCapturedMain(forkEnv, async () => {
    calls += 1;
    return jsonResponse({ message: "rate limit" }, { status: 403 });
  });
  assert.equal(calls, ATTEMPTS);
  assert.equal(exitCode, 1);
  assert.ok(logs.some((line) => line.includes("::error::") && line.includes("Could not verify")));
  assert.ok(logs.some((line) => line.includes("::error::") && line.includes("无法确认")));
});

test("a later retry can still find the star", async () => {
  let calls = 0;
  const result = await readStars(
    async () => {
      calls += 1;
      if (calls < 3) return jsonResponse({ message: "slow down" }, { status: 429 });
      return jsonResponse([{ full_name: "siopenany/justmcp" }]);
    },
    "token",
    "ada",
    async () => {},
  );
  assert.equal(result.status, "ok");
  assert.equal(decideStars(result.pages), "starred");
  assert.equal(calls, 3);
});

test("an incomplete public star list fails after the page cap", async () => {
  let pages = 0;
  const fullPage = Array.from({ length: 100 }, (_, index) => ({ full_name: `other/repo-${index}` }));
  const { logs, exitCode } = await withCapturedMain(forkEnv, async () => {
    pages += 1;
    return jsonResponse(fullPage, { link: '<https://api.github.com/users/ada/starred?page=2>; rel="next"' });
  });
  assert.equal(pages, PAGE_CAP);
  assert.equal(PAGE_CAP, 30);
  assert.equal(exitCode, 1);
  assert.ok(logs.some((line) => line.includes("::error::") && line.includes("longer than this check reads")));
  assert.ok(logs.some((line) => line.includes("::error::") && line.includes("维护者")));
});

test("the star list can be read without a token", async () => {
  const { exitCode } = await withCapturedMain({ ...forkEnv, GITHUB_TOKEN: "" }, async (_url, init) => {
    assert.equal(init.headers.authorization, undefined);
    return jsonResponse([{ full_name: "siopenany/justmcp" }]);
  });
  assert.equal(exitCode, 0);
});
