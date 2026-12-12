---
name: xan-create-pr
description: 'Use when opening a pull request for Xantar: branch, atomic commits, repo checks, push, and the PR with the repo''s template filled in and its ticket linked. In this repo, prefer it over the generic create-pr skill. Trigger words: "create pr", "open pr", "make a pr", "pull request".'
---

# xan-create-pr

Turn finished work into a pull request that follows this repo's conventions. It builds on the generic `create-pr` flow and only adds what is specific to Xantar, so the conventions themselves stay in [repo-git](../../rules/repo-git.md) and [CONTRIBUTING](../../../CONTRIBUTING.md).

## 1. Before you start

1. Check that this is a git repo with a remote, and that `gh` is available and logged in (`gh auth status`). If `gh` is missing, share the `pull/new/<branch>` URL at the end instead.
2. Read `.claude/rules/repo-git.md` and follow it: branches, squash-only merges, the PR title and its ticket reference.
3. Find the ticket. Take its number from the branch, the commits or the user; if there is none, ask. Then read it with `gh issue view <N> --json title,url,body`: its name goes in the PR and its acceptance criteria tell you what to check.

## 2. Branch and commits

1. If you are on `main`, update it (`git pull --ff-only`) and branch off it: `feat/...`, `fix/...` or `docs/...`. Never commit to `main`.
2. Make atomic Conventional Commits, scoped by where the change lands (`repo-git.scope-by-app`).

## 3. Checks

Run them before pushing and fix what fails:

1. In the folder of each app you changed: `pnpm lint` and `pnpm test` (the API's tests need Docker).
2. At the root: `pnpm format:check`, and `pnpm docs:diagrams:check` when the architecture docs or the C4 model changed.

## 4. The pull request

1. Read `.github/pull_request_template.md` now and fill every section. It is the source of truth for the structure: never copy it into this skill.
   - **Ticket:** `Closes #N` or `Refs #N`, the same as in the title, then the issue with its name and link, `[#N Title](url)`.
   - **AI assistance:** the model running this session and its version.
   - **What:** what changes for the user or the team, taken from the ticket's context.
   - **Why:** why it was needed, from the ticket's "why it matters".
   - **How:** a short numbered list with the approach and what the diff does not show, like trade-offs or what was left out.
   - **On merge:** what changes at the functional level once it is live, as users or the system will notice it; "nothing visible" if there is no change.
   - **Warning:** look at the diff for env vars, migrations, breaking changes or an architecture change. Enable the `[!WARNING]` block only if there is something to do or know when it ships, and link the ADR when the architecture changed: it is what to read. Use a full URL on the PR branch, because the ADR may be new in this PR.
   - Keep the optional diagram or screenshot only when it helps.
   - **How to test manually:** only what tests and CI do not cover. Run those checks with the user when you can, and record each with its evidence. Delete the section if everything is automated.
   - Delete the comments that are left.
2. Labels: the ticket's, plus the area of each app the diff touches, from the table in [CONTRIBUTING](../../../CONTRIBUTING.md).
3. Title: a Conventional Commit with its scope, ending in the ticket: `(refs #N)` while the ticket has more work left, `(closes #N)` when this PR finishes it. If unsure which one, ask. See [CONTRIBUTING](../../../CONTRIBUTING.md#-tickets).
4. Write the title and the body in English, whatever language the user speaks, following the issue and PR rules in [repo-docs](../../rules/repo-docs.md): extremely concise, business language, bullets, a Mermaid diagram over a long explanation.
5. Save the draft to `.tmp/pr.md` (git-ignored): the title as `# <title>` on the first line, `Labels: <labels>` on the second, a blank line, then the body. If the file already exists, ask before overwriting it. Tell the user the path so they can preview it as Markdown, and stop.

## 5. Send it, only when asked

The repo is public, so pushing and opening a PR are visible to everyone. Do both only if the user says so explicitly, e.g. "create it now" or "send it". A plain "create the PR" means write the draft.

1. Push the branch: `git push -u origin <branch>`.
2. Open it from the draft: `tail -n +4 .tmp/pr.md | gh pr create --assignee @me --title "<title from the first line>" --label "<labels from the second line>" --body-file -`, as `--draft` if the user asks for it or the work is still in progress. There is no argument for it: the user just says so.
3. Do not add the PR to the Project: it shows on its issue's card through `Closes #N`, and adding it would duplicate the card.
4. Report the PR URL. The user squashes and merges once CI is green.
