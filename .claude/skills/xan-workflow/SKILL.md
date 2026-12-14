---
name: xan-workflow
argument-hint: '[ticket|discover|plan|build|pr] [auto]'
description: 'Use when starting or continuing work on Xantar and it is unclear which step comes next: from a problem to a merged PR. Looks at the state of the repo and points to the skill for that step, or goes straight to a phase if the user names one (ticket, discover, plan, build, pr). Trigger words: "workflow", "what''s next", "next step", "start a task".'
---

# xan-workflow

The launcher of the repo's AI-driven workflow. The AI does the work and the user decides at fixed points. It only routes: it holds no logic of its own, so every step lives in its own skill.

## 1. The phases

A task goes through these phases in order, except `discover` and `plan`, which are optional. Each phase starts and ends at something you can check, so it is always clear where the work is. The workflow ends at the merge for now. A plan with several PRs repeats `build` and `pr` for each one.

| Phase      | Starts when                                                                                                   | Done when                                                                                       | You decide                                                                | Skill                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `ticket`   | There is a problem or an idea and no ticket yet                                                               | The ticket exists, with its context, why it matters and its acceptance criteria                 | The draft                                                                 | `xan-create-ticket`                                                   |
| `discover` | Optional. An idea or a draft is not clear yet: what to do and which option                                    | You say you have an approach worth a ticket                                                     | Everything: nothing is written unless you ask, and you see the text first | To be done                                                            |
| `plan`     | Optional. The ticket needs more than one PR, changes how the web looks, or touches docs and rules             | You approve the plan: how it is cut into PRs, the steps and the proof of each criterion         | The plan                                                                  | `xan-plan-work`                                                       |
| `build`    | The plan is approved (or the ticket is clear, if there is no plan) and there is no branch for the next PR yet | The branch has the PR's change committed, and its review is clean or the two rounds are used up | Each stage, by default (see below)                                        | • `api` ticket: `xan-build-api-endpoint`<br>• Other areas: to be done |
| `pr`       | The build is done                                                                                             | The PR is squashed into `main` with CI green and every reviewer's comments resolved             | The merge                                                                 | `xan-create-pr` opens the PR if there is none. The rest: to be done   |

A skill marked "to be done" does not exist yet. When a phase needs one, say so and do the phase by hand, following its row and [CONTRIBUTING](../../../CONTRIBUTING.md).

## 2. The stages of `build` and the pace

`build` is done once for each PR of the plan, and has two stages:

1. `code`: implement the agreed approach, with the atomic Conventional Commits it needs ([repo-git](../../rules/repo-git.md)).
2. `review`: [xan-review](../xan-review/SKILL.md) on the whole change. It starts with `pnpm lint` and `pnpm test`, as [CONTRIBUTING](../../../CONTRIBUTING.md#-checks) says, and then reviews with AI. If it finds blocking findings or warnings, go back to `code`, fix them, commit each fix and review the whole change again, at most twice. After the second round, stop and tell the person what is left. Suggestions are not part of the loop: ask about them once at the end.

By default the AI stops after each stage and asks for confirmation before the next one. If the user says `auto`, e.g. `/xan-workflow build auto`, it runs the stages and the loop without stopping and reports at the end.

## 3. The phase, if the user names one

The phase is optional, e.g. `/xan-workflow build`. If the user names one, skip the look at the repo and go straight to its row.

Without a phase, do the next section.

## 4. Where are we

Look at the state before asking anything:

```bash
git branch --show-current
git status --short
gh pr view --json number,state,url 2>/dev/null
ls .tmp/plans 2>/dev/null
```

Then pick the phase whose "Starts when" matches, and go to its skill. For `build`, read the ticket's area label (`gh issue view <N> --json labels`) to choose the skill, and the plan in `.tmp/plans/<ticket>.md`, if there is one, to know which PR is next. A PR that is already open means `pr`. `discover` is never picked on its own: offer it only if the user is unsure of the approach. Offer `plan` when the ticket needs more than one PR.

## 5. Outside the phases

- Park something to look into later, without a ticket: `xan-add-idea`. It is not a phase, because an idea is not work yet.

## 6. Growing it

- When a skill marked "to be done" is created, replace that mark with its name in the same change.
- When a phase is added, add its row to the table and to the `argument-hint` in the frontmatter.
