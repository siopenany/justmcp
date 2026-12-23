import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
  EMAIL_RULE_EFFECTIVE_AT,
  addedListingFiles,
  bodyHasEmail,
  contactEmailFailure,
  isNewListingPath,
  openedBeforeEmailRule,
  readPullRequestContext,
  skipContactEmailReason,
} from "../scripts/lib/contact-email.mjs";

const outsideFork = {
  author: "ada",
  authorType: "User",
  association: "NONE",
  headRef: "add-ada-tool",
  isFork: "true",
  headRepo: "ada/justmcp",
  body: "",
  createdAt: "2026-12-23T09:00:00Z",
  inActions: true,
};

test("an email address is detected in a pull request description", () => {
  assert.equal(bodyHasEmail("Contact email (required): ada@example.com"), true);
  assert.equal(bodyHasEmail("no address here"), false);
  assert.equal(bodyHasEmail(""), false);
});

test("new listing paths are server JSON files and skill docs", () => {
  assert.equal(isNewListingPath("servers/ada/tool.json"), true);
  assert.equal(isNewListingPath("src/data/skill-docs/pdf.md"), true);
  assert.equal(isNewListingPath("servers/ada/tool.md"), false);
  assert.equal(isNewListingPath("README.md"), false);
});

test("maintainers, bots, and cursor branches skip the contact email check", () => {
  assert.equal(skipContactEmailReason({ ...outsideFork, author: "siopenany" }), "maintainer");
  assert.equal(skipContactEmailReason({ ...outsideFork, author: "github-actions[bot]", authorType: "Bot" }), "bot");
  assert.equal(skipContactEmailReason({ ...outsideFork, association: "OWNER" }), "maintainer");
  assert.equal(skipContactEmailReason({ ...outsideFork, headRef: "cursor/daily-intake-2026-12-22-b197" }), "cursor-branch");
  assert.equal(skipContactEmailReason({ ...outsideFork, isFork: "false", headRepo: "siopenany/justmcp" }), "maintainer-branch");
  assert.equal(
    skipContactEmailReason({ ...outsideFork, createdAt: "2026-12-23T08:29:59Z" }),
    "opened before the contact email rule took effect",
  );
  assert.equal(skipContactEmailReason(outsideFork), "");
});

test("outside pull requests opened before the contact email rule are grandfathered", () => {
  assert.equal(openedBeforeEmailRule("2026-12-23T08:29:59Z"), true);
  assert.equal(openedBeforeEmailRule(EMAIL_RULE_EFFECTIVE_AT), false);
  assert.equal(openedBeforeEmailRule("2026-12-23T08:30:01Z"), false);
  assert.equal(openedBeforeEmailRule(""), false);
  assert.equal(
    contactEmailFailure({ ...outsideFork, createdAt: "2026-12-22T12:00:00Z" }, ["servers/ada/tool.json"]),
    "",
  );
  assert.match(
    contactEmailFailure({ ...outsideFork, createdAt: EMAIL_RULE_EFFECTIVE_AT }, ["servers/ada/tool.json"]),
    /no contact email/,
  );
});

test("an outside pull request that adds a listing fails without a contact email", () => {
  const message = contactEmailFailure(outsideFork, ["servers/ada/tool.json"]);
  assert.match(message, /no contact email/);
  assert.match(message, /required/);
  assert.match(message, /not displayed on JustMCP listing pages/);
  assert.match(message, /GitHub issues and pull request descriptions are public/);
});

test("an outside pull request that adds a listing passes when the description has an email", () => {
  assert.equal(
    contactEmailFailure({ ...outsideFork, body: "Contact email (required): ada@example.com" }, ["servers/ada/tool.json"]),
    "",
  );
});

test("updates, maintainer imports, and pull requests with no new listing skip the email check", () => {
  assert.equal(contactEmailFailure(outsideFork, []), "");
  assert.equal(contactEmailFailure({ ...outsideFork, author: "siopenany" }, ["servers/ada/tool.json"]), "");
  assert.equal(
    contactEmailFailure({ ...outsideFork, headRef: "cursor/onboard-quality-listings-1575" }, ["servers/ada/tool.json"]),
    "",
  );
});

test("the pull request body can be read from the GitHub event file", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "justmcp-pr-"));
  const eventPath = path.join(dir, "event.json");
  writeFileSync(
    eventPath,
    JSON.stringify({
      pull_request: {
        body: "Contact email (required): ada@example.com",
        user: { login: "ada", type: "User" },
        author_association: "NONE",
        created_at: "2026-12-23T09:00:00Z",
        head: { ref: "add-tool", repo: { fork: true, full_name: "ada/justmcp" } },
      },
    }),
  );
  const context = readPullRequestContext({ GITHUB_EVENT_PATH: eventPath, GITHUB_ACTIONS: "true" });
  assert.equal(context.author, "ada");
  assert.equal(context.isFork, "true");
  assert.equal(context.headRef, "add-tool");
  assert.equal(context.createdAt, "2026-12-23T09:00:00Z");
  assert.equal(bodyHasEmail(context.body), true);
  assert.equal(contactEmailFailure(context, ["servers/ada/tool.json"]), "");
});

test("created_at from the GitHub event file grandfathers an older outside pull request", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "justmcp-pr-old-"));
  const eventPath = path.join(dir, "event.json");
  writeFileSync(
    eventPath,
    JSON.stringify({
      pull_request: {
        body: "Add a listing with no email yet.",
        created_at: "2026-12-23T08:29:59Z",
        user: { login: "ada", type: "User" },
        author_association: "NONE",
        head: { ref: "add-tool", repo: { fork: true, full_name: "ada/justmcp" } },
      },
    }),
  );
  const context = readPullRequestContext({ GITHUB_EVENT_PATH: eventPath, GITHUB_ACTIONS: "true" });
  assert.equal(context.createdAt, "2026-12-23T08:29:59Z");
  assert.equal(contactEmailFailure(context, ["servers/ada/tool.json"]), "");
});

test("added listing files can be supplied without git", () => {
  assert.deepEqual(
    addedListingFiles({
      env: { PR_ADDED_FILES: "servers/ada/tool.json\nREADME.md\nsrc/data/skill-docs/pdf.md\n" },
    }),
    ["servers/ada/tool.json", "src/data/skill-docs/pdf.md"],
  );
});

test("submission forms and docs require a contact email and keep it off the listing schema", () => {
  const submitForm = readFileSync(".github/ISSUE_TEMPLATE/submit-mcp.yml", "utf8");
  const claimForm = readFileSync(".github/ISSUE_TEMPLATE/claim-listing.yml", "utf8");
  const prTemplate = readFileSync(".github/PULL_REQUEST_TEMPLATE.md", "utf8");
  const submitPage = readFileSync("src/views/Submit.astro", "utf8");
  const submitMd = readFileSync("submit.md", "utf8");
  const readme = readFileSync("README.md", "utf8");
  const schema = readFileSync("schema/server.v1.json", "utf8");
  for (const form of [submitForm, claimForm]) {
    assert.match(form, /id: contact_email/);
    assert.match(form, /label: Contact email/);
    assert.match(form, /required: true/);
    assert.match(form, /label: X \/ Twitter handle/);
    assert.match(form, /label: Telegram username/);
    assert.match(form, /not displayed on JustMCP listing pages/);
    assert.match(form, /GitHub issues/);
    assert.match(form, /comfortable sharing/);
  }
  assert.match(prTemplate, /Contact email \(required\)/);
  assert.match(prTemplate, /X \(optional\)/);
  assert.match(prTemplate, /Telegram \(optional\)/);
  assert.match(submitPage, /A contact email is required/);
  assert.match(submitPage, /联系邮箱是必需的/);
  assert.match(submitPage, /not displayed on JustMCP listing pages/);
  assert.match(submitPage, /不会显示在 JustMCP 收录页上/);
  assert.match(submitPage, /GitHub issues and pull request descriptions are public/);
  assert.match(submitPage, /GitHub Issue 和 Pull Request 说明是公开的/);
  assert.match(submitMd, /A contact email is required/);
  assert.match(readme, /A contact email is required/);
  assert.match(prTemplate, /not displayed on JustMCP listing pages/);
  assert.match(prTemplate, /不会显示在 JustMCP 收录页上/);
  assert.doesNotMatch(schema, /contact_email|"email"|telegram|twitter/i);
});
