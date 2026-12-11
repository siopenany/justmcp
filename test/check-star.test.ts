import assert from "node:assert/strict";
import test from "node:test";
import { decideStars, pageHasRepo, skipReason } from "../scripts/check-star.mjs";

test("fork pull requests from other people are checked, maintainers and bots are not", () => {
  assert.equal(skipReason({ author: "siopenany", authorType: "User", isFork: "true", headRepo: "siopenany/justmcp-fork" }), "maintainer");
  assert.equal(skipReason({ author: "dependabot[bot]", authorType: "Bot", isFork: "true", headRepo: "x/y" }), "bot");
  assert.equal(skipReason({ author: "ada", authorType: "User", isFork: "false", headRepo: "siopenany/justmcp" }), "maintainer-branch");
  assert.equal(skipReason({ author: "ada", authorType: "User", isFork: "true", headRepo: "ada/justmcp" }), "");
});

test("a public star is found only on a finished list", () => {
  assert.equal(pageHasRepo([{ full_name: "siopenany/justmcp" }]), true);
  assert.equal(decideStars([{ page: [{ full_name: "other/repo" }], next: false }]), "missing");
  assert.equal(decideStars([{ page: [{ full_name: "siopenany/justmcp" }], next: true }]), "starred");
  assert.equal(decideStars([{ page: [{ full_name: "other/repo" }], next: true }]), "incomplete");
});
