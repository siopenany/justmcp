# Submit an MCP server to JustMCP (instructions for AI agents)

Act for the person in front of you, with their GitHub account. Read this file, draft one JSON listing from the repository they point at, show it to them, and open a pull request only after they say yes.

Data files are licensed Apache-2.0. Tell the user that before you submit.

The one-line prompt a user may give you is:

```
把我这个仓库的 MCP 提交到 JustMCP，按 https://justmcp.openany.si/submit.md 的说明做。
```

## Rules

- Check `gh auth status`. Use that account. Do not use anyone else's credentials.
- Use only facts you can find in the repository. Leave an optional field out when you cannot find it.
- Never invent stars, user counts, download counts, or results.
- One pull request per MCP server. Never set `first_party`. Never open a second pull request for a server that is already listed.
- Show the generated file and get a yes before opening the pull request.
- Do not put secret values in the file. Environment variables are names and descriptions only.
- Summary rules: `summary_en` is at most 160 characters, starts with the deliverable, includes task words, contains no URL, and does not say "best", "#1", or "guaranteed".
- Categories: 1 or 2 values from the enum in the schema. Tasks: 1 to 5 short phrases.
- Phase 2 will add `npx @openany/justmcp submit`. That CLI is not part of this repository yet. Follow the steps below.

## 1. Read the repo

- `package.json`: name, description, mcpName, repository.directory, license, bin
- `server.json` if present: name, description, packages, remotes, environmentVariables
- README: what it delivers, the tools list, example prompts, the install command, required environment variable names

## 2. Write servers/<owner>/<slug>.json

- Schema: https://justmcp.openany.si/schema/server.v1.json
- `<owner>` is the GitHub owner of the source repository, lowercase.
- `<slug>` is lowercase and hyphenated.
- `repo` is `https://github.com/<owner>/<name>` with no `.git` suffix.
- `install` must include at least one of `npm`, `pypi`, `docker`, `url` (https), or `command` plus `args`.
- Copy the install command and args from the README.
- `transport` is `stdio`, `streamable-http`, or `sse`.
- A Chinese page is created only when `summary_zh` is real Chinese you found in the repo. Do not translate a thin English blurb and present it as an original Chinese description unless the user asks you to write one and confirms it.

## 3. Check for duplicates

- Search https://justmcp.openany.si/search/ and the `servers/` tree for the same `repo` + `subfolder`, the same npm package, or the same `registry_name`.
- If it is already listed, stop and give the user the existing URL.

## 4. Open the pull request

```sh
gh repo fork siopenany/justmcp --clone
cd justmcp
git checkout -b add-<owner>-<slug>
# add servers/<owner>/<slug>.json
git add servers/<owner>/<slug>.json
git commit -m "Add <owner>/<slug>"
git push -u origin add-<owner>-<slug>
gh pr create --repo siopenany/justmcp --title "Add <owner>/<slug>" --body "$(cat <<'EOF'
## 提交的 MCP / MCP being submitted
- 仓库 Repo: <url>
- 数据文件 File: servers/<owner>/<slug>.json
- 提交方式 Submitted via: Agent

## 自查 Checklist
- [ ] 我是该仓库的所有者或维护者（否则请在此说明）
- [ ] summary 第一句说明交付物，没有营销词
- [ ] 我用 install 里的配置在本机实际启动过一次
- [ ] 没有在任何字段里写星数、用户数或效果承诺
- [ ] 本 PR 只包含一个 MCP
- [ ] 我同意本数据文件按 Apache-2.0 授权

Submitted via agent.
EOF
)"
```

## 5. Report back

- Give the user the pull request URL.
- CI posts a comment. It does not run code from the pull request.
- Merges usually happen within 2 days. That is a target, not a guarantee.
- Questions: team@openany.si or https://github.com/siopenany/justmcp/issues
