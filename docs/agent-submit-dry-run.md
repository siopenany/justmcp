# Agent submission dry run (2026-12-10)

This is a dry run of the instructions in `submit.md`. No pull request was opened. All 88 published `@openanysi/*` packages from `siopenany/just-mcps` were already listed, so the source repository is the public reference server `mcp-server-fetch` in `modelcontextprotocol/servers` (`subfolder` `src/fetch`).

The listing written by this run is `servers/modelcontextprotocol/fetch.json`.

## What an agent is supposed to do

1. Confirm `gh auth status` and use that account only.
2. Read `package.json`, `server.json` if present, and the README. Do not invent stars or results.
3. Write `servers/<github-owner>/<slug>.json`. The owner is the GitHub login (`modelcontextprotocol`), not an npm scope. For this monorepo the slug is the package directory, `fetch`, and `subfolder` is `src/fetch`.
4. Search `servers/` for the same repo plus subfolder, npm or PyPI name, and registry id. The live site search is not enough while the site is still `noindex`.
5. Run `node scripts/validate.mjs`. With `--online`, also check GitHub, the package registry, and the official MCP Registry id.
6. Show the file and wait for a yes before `git push` or `gh pr create`.
7. Fork `siopenany/justmcp` with the user's `gh`, push the branch to that fork, and open the pull request with `gh pr create --repo siopenany/justmcp`.

This dry run stopped before step 7. The file is in this branch so reviewers can see it. It was not submitted as its own pull request.

## Facts used

Read from `modelcontextprotocol/servers` `src/fetch/README.md` on 2026-12-10:

- Tool `fetch`: fetches a URL and extracts the contents as markdown.
- Arguments named in the README include `url`, `max_length`, `start_index`, and `raw`.
- Install command: `uvx mcp-server-fetch`. PyPI name: `mcp-server-fetch`. Python 3.11.5 or newer.
- The README says the server follows `robots.txt` unless `--ignore-robots-txt` is set, and refuses private addresses unless `--allow-private-ips` is set.
- License section: MIT.
- Official registry id, checked against `registry.modelcontextprotocol.io`: `io.github.modelcontextprotocol/server-fetch`, repository `https://github.com/modelcontextprotocol/servers`, subfolder `src/fetch`.

Not copied into the file: star count, download count, or a version number. The README has no "Example prompts" heading, so `example_prompts` was left out. There is no Chinese README for this package in the paths we checked, so `summary_zh` was left out. `first_party` and `thin` were not set.

## What worked

- `node scripts/validate.mjs` accepts the file: schema, summary length, no banned claim words, no spam links, path owner matches the repository owner, and no duplicate of an existing repo plus subfolder.
- `node scripts/validate.mjs --online` is the CI check. A GitHub 404 fails it. A rate limit or a dropped connection is a warning and does not by itself fail the run. That distinction was added after PR #1, where six imported listings pointed at repositories GitHub really answers with 404.
- PyPI `mcp-server-fetch` and the registry id both returned HTTP 200 when this file was written.

## What was confusing in the previous submit.md

These are the problems in the file as it stood at the start of this dry run. The current `submit.md` is the revision.

- The schema URL was only `https://justmcp.openany.si/schema/server.v1.json`. The site is still `noindex` and may still be the placeholder, so an agent can get a 404. The schema file in the git repository is the source of truth.
- Category values were "see the schema" with no list. An agent that cannot fetch the schema has to guess.
- Duplicate detection pointed at the website search first. That index does not contain listings that are not deployed yet.
- It did not say that `<owner>` is the GitHub login of the source repo. A monorepo makes this easy to get wrong: the npm name is `mcp-server-fetch`, the directory is `src/fetch`, and the GitHub owner is `modelcontextprotocol`.
- It did not say to omit `example_prompts` when the README has no prompt list. Inventing a prompt would violate "use only facts you find".
- It did not say to omit `registry_name` unless the official registry was actually queried. A guessed id fails CI.
- It did not say the pull request author must be the source repository owner, or a maintainer must add `on-behalf`. CI rejects other authors.
- `gh repo fork siopenany/justmcp --clone` then `cd justmcp` fails if that directory already exists. The steps did not say what to do then.
- It did not say `git push` goes to the user's fork, while `gh pr create --repo siopenany/justmcp` targets this repository.
- It did not mention `node scripts/validate.mjs` before the pull request, or that a skipped online check (rate limit) is not a pass.
- `first_party` was forbidden, but `thin` was not. An agent copying an imported file could set `thin` and force the page to stay `noindex`.

## Checks run for this file

```sh
node scripts/validate.mjs
node scripts/validate.mjs --online
```

The fetch listing was included in the branch-wide run on 2026-12-10: offline validation and `node scripts/validate.mjs --online` both exited 0. The online run reported no "repository not found" failures. No pull request was created.
