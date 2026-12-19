---
name: xan-workflow
argument-hint: '[ticket|discover|plan|build|pr] [auto]'
description: 'Use when starting or continuing work on Xantar and it is unclear which step comes next: from a problem to a merged PR. Looks at the state of the repo and points to the skill for that step, or goes straight to a phase if the user names one (ticket, discover, plan, build, pr). Trigger words: "workflow", "what''s next", "next step", "start a task".'
---

# xan-workflow

The launcher of the repo's AI-driven workflow. The AI does the work and the user decides at fixed points. It only routes: it holds no logic of its own, so every step lives in its own skill.

## 1. The phases

A task goes through these phases in order, except `discover` and `plan`, which are optional. Each phase starts and ends at something you can check, so it is always clear where the work is. The workflow ends at the merge for now. A plan with several PRs repeats `build` and `pr` for each one.

| Phase      | Starts when                                                                                                   | Done when                                                                                       | You decide                                                                | Skill                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `ticket`   | There is a problem or an idea and no ticket yet                                                               | The ticket exists, with its context, why it matters and its acceptance criteria                 | The draft                                                                 | `xan-create-ticket`                                                                                         |
| `discover` | Optional. An idea or a draft is not clear yet: what to do and which option                                    | You say you have an approach worth a ticket                                                     | Everything: nothing is written unless you ask, and you see the text first | To be done                                                                                                  |
| `plan`     | Optional. The ticket needs more than one PR, changes how the web looks, or touches docs and rules             | You approve the plan: how it is cut into PRs, the steps and the proof of each criterion         | The plan                                                                  | Claude's plan mode, no skill                                                                                |
| `build`    | The plan is approved (or the ticket is clear, if there is no plan) and there is no branch for the next PR yet | The branch has the PR's change committed, and its review is clean or the two rounds are used up | Each stage, by default (see below)                                        | • `api` ticket: `xan-build-api-endpoint`<br>• `web` ticket: `xan-build-web-ui`<br>• Other areas: to be done |
| `pr`       | The build is done                                                                                             | The PR is squashed into `main` with CI green and every reviewer's comments resolved             | The merge                                                                 | • `xan-create-pr` opens the PR<br>• `xan-follow-pr` takes it to the merge                                   |

The `plan` phase is Claude's own plan mode, with nothing of ours on top. For `build` to run with `auto`, the plan says: how the ticket is cut into PRs (each with its title and its `(refs #N)` or `(closes #N)`), the steps of each PR, what proves each acceptance criterion, for a ticket with a screen the endpoint behind each thing the screen reads or does (the ones that do not exist yet go in an API PR before the web one), and every doubt, all at once. If your agent has no plan mode, write the plan in the reply, change nothing and wait for the approval.

### What passes from one phase to the next

Each thing below has one owner skill, and no other skill creates or removes it. How each one does it is in its own skill. If two skills seem to disagree about one, this table wins.

| Thing             | Where                              | Owner                                                                        |
| ----------------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| Ticket            | GitHub issue                       | `xan-create-ticket` creates it, and the PR that says `(closes #N)` closes it |
| Ticket draft      | `.tmp/issues/<title>.md`           | `xan-create-ticket` creates it, `xan-follow-pr` removes it                   |
| Branch            | Git                                | `build` creates it, `xan-follow-pr` removes it                               |
| Review report     | `.tmp/reviews/<branch>-<round>.md` | `xan-review` creates it, the person removes it                               |
| Build log         | `.tmp/builds/<branch>.md`          | `xan-review` creates it, `xan-create-pr` completes it, the person removes it |
| PR draft          | `.tmp/prs/<branch>.md`             | `xan-create-pr` creates it, `xan-follow-pr` removes it                       |
| PR                | GitHub                             | `xan-create-pr` opens it, the person merges it                               |
| `needs-attention` | Label on the PR                    | `xan-create-pr` or `xan-follow-pr` adds it, and the same one removes it      |

A skill marked "to be done" does not exist yet. When a phase needs one, say so and do the phase by hand, following its row and [CONTRIBUTING](../../../CONTRIBUTING.md).

## 2. The stages of `build` and the pace

`build` is done once for each PR of the plan, and has two stages:

1. `code`: implement the agreed approach, with the atomic Conventional Commits it needs ([repo-git](../../rules/repo-git.md)).
2. `review`: [xan-review](../xan-review/SKILL.md) on the whole change. It starts with `pnpm lint` and `pnpm test`, as [CONTRIBUTING](../../../CONTRIBUTING.md#-checks) says, and then reviews with AI. If it finds blocking findings or warnings, go back to `code`, fix them, commit each fix and review the whole change again, at most twice. Each round is logged ([the build log](../xan-review/SKILL.md#11-the-build-log)). After the second round, if findings remain, stop and tell the person what is left. If they ask to fix them, the fixes go to the PR and its final review covers them: there is no third round. With `auto`, the PR is opened as a draft instead, as the next section says. Suggestions are not part of the loop: ask about them once at the end.

```mermaid
flowchart LR
    plan([plan]) --> code --> review --> pr --> merge([merge])
    review -. "fails, at most 2 rounds" .-> code
    review -- "still fails after 2" --> pr
    merge -. "another PR of the plan" .-> code
```

By default the AI stops after each stage and asks for confirmation before the next one. If the user says `auto`, e.g. `/xan-workflow build auto`, it runs the stages and the loop without stopping and reports at the end. If the user has said neither, ask once when `build` starts, manual or auto, and do not ask again.

## 3. Auto, the unattended mode

By default the manual steps stay manual. With `auto`, e.g. `/xan-workflow auto`, the AI runs them without asking, so the person can leave and come back to review. It starts from an approved plan, or from a ticket that is clear: doubts are settled before leaving, never guessed.

| Phase                | By default                                    | With `auto`                                                                     |
| -------------------- | --------------------------------------------- | ------------------------------------------------------------------------------- |
| `ticket`, `discover` | The person approves                           | The same: always manual                                                         |
| `plan`               | The person approves it                        | The same: it is the last decision before leaving                                |
| `build`              | Stops after each stage                        | `code` and `review`, with the two rounds                                        |
| `pr`                 | Asks before pushing and before opening the PR | Pushes, opens the PR (a draft if findings remain), proves it and marks it ready |
| After                | The person reviews and merges                 | The same: never the merge, never auto-merge                                     |

`auto` is the person's explicit permission to push, open the PR, prove it ([xan-follow-pr](../xan-follow-pr/SKILL.md)) and mark it ready, and, if findings remain after the second round, to open it as a draft, publish the final review on it and add `needs-attention`, as [xan-create-pr](../xan-create-pr/SKILL.md#5-send-it-only-when-asked) says. These are otherwise asked each time. It stops and does not guess when the ticket or the plan is unclear, a doubt needs a decision, something is missing (Docker, a tool), there is a conflict or CI is red. When it stops or finishes it leaves a short summary for the person: what was done, what stopped and why, and the log in `.tmp/builds/<branch>.md`.

## 4. The phase, if the user names one

The phase is optional, e.g. `/xan-workflow build`. If the user names one, skip the look at the repo and go straight to its row.

Without a phase, do the next section.

## 5. Where are we

Look at the state before asking anything:

```bash
git branch --show-current
git status --short
gh pr view --json number,state,url 2>/dev/null
```

Then pick the phase whose "Starts when" matches, and go to its skill. For `build`, read the ticket's area label (`gh issue view <N> --json labels`) to choose the skill, and the approved plan, if there is one, to know which PR is next. A PR that is already open means `pr`. A branch with no PR is in `build` until it has a review report of its current commit in `.tmp/reviews`, and in `pr` once it has one. `discover` is never picked on its own: offer it only if the user is unsure of the approach. Offer `plan` when the ticket needs more than one PR.

## 6. Outside the phases

- Park something to look into later, without a ticket: `xan-add-idea`. It is not a phase, because an idea is not work yet.

## 7. Growing it

- When a skill marked "to be done" is created, replace that mark with its name in the same change.
- When a phase is added, add its row to the table and to the `argument-hint` in the frontmatter.
