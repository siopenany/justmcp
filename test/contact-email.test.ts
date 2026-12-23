import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
  addedListingFiles,
  bodyHasEmail,
  contactEmailFailure,
  isNewListingPath,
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
  assert.equal(skipContactEmailReason(outsideFork), "");
});

test("an outside pull request that adds a listing fails without a contact email", () => {
  const message = contactEmailFailure(outsideFork, ["servers/ada/tool.json"]);
  assert.match(message, /no contact email/);
  assert.match(message, /required/);
  assert.match(message, /not shown on the public listing page/);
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
        head: { ref: "add-tool", repo: { fork: true, full_name: "ada/justmcp" } },
      },
    }),
  );
  const context = readPullRequestContext({ GITHUB_EVENT_PATH: eventPath, GITHUB_ACTIONS: "true" });
  assert.equal(context.author, "ada");
  assert.equal(context.isFork, "true");
  assert.equal(context.headRef, "add-tool");
  assert.equal(bodyHasEmail(context.body), true);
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
    assert.match(form, /not shown on the public listing page/);
  }
  assert.match(prTemplate, /Contact email \(required\)/);
  assert.match(prTemplate, /X \(optional\)/);
  assert.match(prTemplate, /Telegram \(optional\)/);
  assert.match(submitPage, /A contact email is required/);
  assert.match(submitPage, /联系邮箱是必需的/);
  assert.match(submitMd, /A contact email is required/);
  assert.match(readme, /A contact email is required/);
  assert.doesNotMatch(schema, /contact_email|"email"|telegram|twitter/i);
});
