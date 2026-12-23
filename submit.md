# Submit an MCP server to JustMCP (instructions for AI agents)

A merged listing gets a task-focused page, inclusion on the matching category and task pages, a row in `/mcp` and `/v0.1/servers`, and a README badge on that page that links back to the listing. Claim or update an existing listing from the issue form linked on the listing page.

Act for the person in front of you, with their own GitHub account. Draft one JSON file from the repository they name, show them the file, and open a pull request only after they say yes.

Data files are licensed Apache-2.0. Tell the user that before you submit.

The one-line prompt a user may give you is:

```
把我这个仓库的 MCP 提交到 JustMCP，按 https://justmcp.openany.si/submit.md 的说明做。
```

`npx @openany/justmcp submit` is not available yet. Do not wait for it. Follow the steps below.

## Rules

- Run `gh auth status`. The account it prints is the one that must open the pull request. Do not use another account.
- Use only facts you find in that repository. If an optional field is not in the README, `package.json`, or `server.json`, leave it out.
- Never invent stars, user counts, download counts, ratings, or results.
- Never set `first_party`. Never set `thin`. Those are maintainer fields.
- One pull request, one new file: `servers/<owner>/<slug>.json`. Do not edit other listings in the same pull request.
- Do not open a pull request when the same `repo` plus `subfolder`, the same npm or PyPI package, or the same `registry_name` is already under `servers/`.
- Show the file and wait for an explicit yes before `git push` or `gh pr create`.
- Environment variables are names and descriptions only. Never paste a real key.
- `summary_en` is 20 to 160 characters. The first words name what the server returns or does. Include a task phrase such as "web search" or "fetch a url". No URL. Do not use "best", "#1", "number one", or "guaranteed".
- `summary_zh` only if the repository already has Chinese text you can use. Do not machine-translate a short English blurb and present it as the project's Chinese description.
- `example_prompts`: copy at most five lines that the README already gives as prompts. If the README has none, omit the field.
- Categories: one or two of `search-scraping`, `seo-keywords`, `social-content`, `ecommerce-sourcing`, `leads-companies-jobs`, `finance-crypto`, `developer-tools`, `databases-analytics`, `browser-automation`, `productivity`, `research-knowledge`, `travel-maps-property`, `media-food-hobby`.
- Tasks: 1 to 5 short phrases, each at most 40 characters.
- `transport` is `stdio`, `streamable-http`, or `sse`.
- A star on https://github.com/siopenany/justmcp is required before merge. Ask the human to star it. Do not star it on their behalf. If `gh api user/starred/siopenany/justmcp` returns HTTP 404, they have not starred it and the pull request will not be merged until they star. HTTP 204 means they already starred it. The star list must be public.
- A contact email is required. Ask the human for that email. Do not invent one. Put it in the pull request description, in the Contact email field. X / Twitter and Telegram are optional; include them only if the human gives them. The email is used only by the JustMCP team to contact you about the listing and is not displayed on JustMCP listing pages. GitHub issues and pull request descriptions are public, so use an address you're comfortable sharing. Do not put the email, X handle, or Telegram username in the JSON file.
- The pull request must come from that person's fork of `siopenany/justmcp` (`https://github.com/siopenany/justmcp/fork`), not from a branch on `siopenany/justmcp`.
- The pull request author must be the GitHub owner of the source repository. If you are submitting for someone else, say so in the pull request body. A JustMCP maintainer has to add the `on-behalf` label or CI rejects the pull request.
- A skill uses the same fork and star rule. A public star is required before merge for a skill too. The file is still one JSON listing when the submission is an MCP server.
- Prose must not contain short links, affiliate links, or `utm_` parameters. A documentation link has to be the source repository or its docs site. The install URL for a remote server belongs in `install.url`, not in the summary.

## 1. Read the repo

Confirm the repository is public, not archived, and has a README. If `https://github.com/<owner>/<name>` returns 404, stop. A private repository cannot be listed.

Read:

- `package.json`: `name`, `description`, `mcpName`, `repository.directory`, `license`
- `server.json` if present: `name`, `description`, `packages`, `remotes`, `environmentVariables`
- README: what it returns, the tool names, example prompts, the install command, and environment variable names

`<owner>` is the GitHub user or organization in the source URL, written in lowercase. It is not the npm scope. `<slug>` is lowercase words separated by hyphens. For a monorepo, set `subfolder` from `repository.directory` or the registry `subfolder`, and make `<slug>` that package's name, not the monorepo name.

`repo` is `https://github.com/<owner>/<name>` with no `.git` suffix and no extra path.

## 2. Write the file

Schema, in this order if the live site is still a placeholder:

1. `schema/server.v1.json` in the `siopenany/justmcp` repository
2. https://github.com/siopenany/justmcp/blob/main/schema/server.v1.json
3. https://justmcp.openany.si/schema/server.v1.json

`install` needs at least one of `npm`, `pypi`, `docker`, `url` (https only), or both `command` and `args`. Copy the command from the README. For `npx`, `args` usually starts with `-y` and the package name.

`registry_name` only if you found that exact id in the official MCP Registry (`registry.modelcontextprotocol.io`). Omit it when you are not sure. A wrong id fails CI.

`added` is optional. If you set it, use `YYYY-MM-DD` for the day you submit, not a guessed publish date.

Do not put the npm package's star count, version, or download count in the file. CI and the site read those separately when they can, and omit them when they cannot.

## 3. Check for duplicates

The public site can lag the repository, so do not rely on the website search alone.

In a clone of `siopenany/justmcp`, search `servers/` for:

- the same `repo` and `subfolder`
- the same `install.npm` or `install.pypi`
- the same `registry_name`

If one matches, stop and give the user the existing path.

## 4. Validate locally

From the clone, after the file is saved:

```sh
node scripts/validate.mjs
```

Fix every reported error before opening the pull request. `node scripts/validate.mjs --online` also checks that the GitHub repository is public and has a README, that the npm or PyPI package exists, and that a remote `install.url` answers over HTTPS. A GitHub 404 fails the check. A rate limit or network error does not; it is reported as skipped. Do not treat a skipped check as success. Re-run when the API answers.

CI does not execute code from the pull request. It only reads the JSON.

## 5. Open the pull request

A star on https://github.com/siopenany/justmcp is required before merge. Ask the human to star it, and do not star it for them. If they have not starred it, the pull request will not be merged.

If `./justmcp` already exists, `cd justmcp` and `git fetch origin`. Otherwise:

```sh
gh repo fork siopenany/justmcp --clone
cd justmcp
```

Then:

```sh
git checkout -b add-<owner>-<slug>
git add servers/<owner>/<slug>.json
git commit -m "Add <owner>/<slug>"
git push -u origin add-<owner>-<slug>
gh pr create --repo siopenany/justmcp --title "Add <owner>/<slug>" --body "$(cat <<'EOF'
## 提交的 MCP / MCP being submitted
- 仓库 Repo: <url>
- 数据文件 File: servers/<owner>/<slug>.json
- 提交方式 Submitted via: Agent

## 联系方式 / Contact
A contact email is required. X and Telegram are optional. The email is used only by the JustMCP team to contact you about the listing and is not displayed on JustMCP listing pages. GitHub issues and pull request descriptions are public, so use an address you're comfortable sharing.
- Contact email (required): <email from the human>
- X (optional):
- Telegram (optional):

## 自查 Checklist
- [ ] 我已 Fork siopenany/justmcp，这个 Pull Request 来自该 Fork
- [ ] 我已 Star siopenany/justmcp（必需，未 Star 不予合并）
- [ ] 我是该仓库的所有者或维护者（否则请在此说明）
- [ ] summary 第一句说明交付物，没有营销词
- [ ] 我用 install 里的配置在本机实际启动过一次
- [ ] 没有在任何字段里写星数、用户数或效果承诺
- [ ] 本 PR 只包含一个 MCP
- [ ] 我同意本数据文件按 Apache-2.0 授权
- [ ] PR 说明里有联系邮箱（必需）；X 和 Telegram 可选

Submitted via agent.
EOF
)"
```

`git push` sends the branch to the fork named by `gh auth status`, not to `siopenany/justmcp`. `gh pr create --repo siopenany/justmcp` opens the pull request against this repository.

## 6. Report back

- Give the user the pull request URL.
- CI posts a comment from the base branch's checker. It does not run the pull request's code.
- Merges usually happen within 2 days. That is a target, not a guarantee.
- After merge, the listing page has a README badge snippet and a claim / update link.
- Questions: team@openany.si or https://github.com/siopenany/justmcp/issues
