---
name: xan-create-pr
description: 'Use when opening a pull request for Xantar: branch, atomic commits, repo checks, push, and the PR with the repo''s template filled in and its ticket linked. In this repo, prefer it over the generic create-pr skill. Trigger words: "create pr", "open pr", "make a pr", "pull request".'
---

# xan-create-pr

Turn finished work into a pull request that follows this repo's conventions, which live in [repo-git](../../rules/repo-git.md) and [CONTRIBUTING](../../../CONTRIBUTING.md).

## 1. Before you start

1. Check that this is a git repo with a remote, and that `gh` is available and logged in (`gh auth status`). If `gh` is missing, share the `pull/new/<branch>` URL at the end instead.
2. Read `.claude/rules/repo-git.md` and follow it: branches, squash-only merges, the PR title and its ticket reference.
3. Find the ticket. Take its number from the branch, the commits or the user; if there is none, ask. Then read it with `gh issue view <N> --json title,url,body`: its context and acceptance criteria feed the PR.

## 2. Branch and commits

1. If you are on `main`, update it (`git pull --ff-only`) and branch off it: `feat/...`, `fix/...` or `docs/...`. Never commit to `main`.
2. Make atomic Conventional Commits, scoped by where the change lands (`repo-git.scope-by-app`).

## 3. Checks

Before pushing, check that the branch has a review of its current commit: a report in `.tmp/reviews/<branch>-<round>.md` whose `Reviewed commit` is `git rev-parse --short HEAD`. Its first layer already ran the checks in [CONTRIBUTING](../../../CONTRIBUTING.md), so they do not run again. If there is none, run [xan-review](../xan-review/SKILL.md) first. Never push a branch without one, unless the person says to skip the review: then run the checks in [CONTRIBUTING](../../../CONTRIBUTING.md), fix what fails, and the AI review line says `none`. After the two rounds are used up, no new review runs locally: if the person asks for fixes after the second round, commit them and push without one, because the final review on the PR ([section 5](#5-send-it-only-when-asked)) covers them.

## 4. The pull request

1. Read `.github/pull_request_template.md` now and fill every section. It is the source of truth for the structure: never copy it into this skill.
   - **Ticket:** `Closes #N` or `Refs #N`, the same as in the title. Nothing else: GitHub shows the ticket's name by itself.
   - **What:** what changes for the user or the team, taken from the ticket's context.
   - **Why:** why it was needed, from the ticket's "why it matters".
   - **How:** a short numbered list with the approach and what the diff does not show, like trade-offs or what was left out.
   - **API changes:** only if the diff changes `apps/api/openapi.yaml`. One row per operation that is new, changed or removed, written from `git diff origin/main -- apps/api/openapi.yaml`, and whether it breaks a caller: a field that becomes required, a value that is removed or a type that changes does. Delete it if the contract does not change.
   - **On merge:** what changes at the functional level once it is live, as users or the system will notice it; "nothing visible" if there is no change.
   - **Warning:** look at the diff for env vars, migrations, breaking changes or an architecture change. Enable the `[!WARNING]` block only if there is something to do or know when it ships, and link the ADR when the architecture changed: it is what to read. Use a full URL on the PR branch, because the ADR may be new in this PR.
   - Keep the optional diagram or screenshot only when it helps.
   - **Evidence:** one line per check that tests and CI do not cover, with who does it, 🤖 Claude or 🧑 a person. Leave `⏳ pending` as the proof: [xan-follow-pr](../xan-follow-pr/SKILL.md) fills it in. Delete the section if everything is automated.
   - **AI review** (above the AI assistance line): read the log in `.tmp/builds/<branch>.md` and pick the sentence of the template that says what happened. Without a log, `none` if there was no review, or the result of the one report there is.
   - **AI assistance** (the last line, after a `---` separator): the model running this session and its version.
   - Delete the comments that are left.
2. Labels: the ticket's, plus the area of each app the diff touches, from the table in [CONTRIBUTING](../../../CONTRIBUTING.md). Add `needs-attention` if the two rounds were used up with findings open.
3. Title: a Conventional Commit with its scope, ending in the ticket: `(refs #N)` while the ticket has more work left, `(closes #N)` when this PR finishes it. If unsure which one, ask. See [CONTRIBUTING](../../../CONTRIBUTING.md#-tickets).
4. Write the title and the body in English, whatever language the user speaks, following the issue and PR rules in [repo-docs](../../rules/repo-docs.md): extremely concise, business language, bullets, a Mermaid diagram over a long explanation.
5. Save the draft to `.tmp/prs/<branch>.md`, with every `/` of the branch name replaced by `-` (git-ignored, so create the folder if it is not there): the title as `# <title>` on the first line, `Labels: <labels>` on the second, a blank line, then the body. If the file already exists, ask before overwriting it. Tell the user the path so they can preview it as Markdown, and stop.

## 5. Send it, only when asked

The repo is public, so pushing and opening a PR are visible to everyone. Do both only if the user says so explicitly, e.g. "create it now" or "send it". A plain "create the PR" means write the draft. `auto` ([xan-workflow](../xan-workflow/SKILL.md#3-auto-the-unattended-mode)) counts as saying so.

1. Push the branch: `git push -u origin <branch>`.
2. Open it from the draft: `sed '1,/^$/d' .tmp/prs/<branch>.md | gh pr create --assignee @me --title "<title>" --label "<labels>" --body-file -`, taking the title and labels from the header lines and dropping the header with `sed`, as `--draft` if the user asks for it, the work is still in progress, the PR changes how the web looks (its video comes after, in [xan-follow-pr](../xan-follow-pr/SKILL.md)), or the two rounds of the review were used up with findings open. There is no argument for it: the user just says so.
3. If the two rounds were used up, publish the final review on the PR as [xan-review](../xan-review/SKILL.md#9-publish-it-only-when-asked-pull-request-mode) says, with the reason `two cycles completed`: threads for the findings that remain, or a plain comment if it is clean. If it is clean, mark the PR ready (`gh pr ready`), remove the label and set the AI review line of the description to say the final review is clean (both with `gh pr edit`). Record `result` in the log.
4. Do not add the PR to the Project: it shows on its ticket's card through `Closes #N`, and adding it would duplicate the card.
5. Record the PR number in the log, and report the PR URL. The user squashes and merges once CI is green.
