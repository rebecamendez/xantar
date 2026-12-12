---
name: xan-workflow
argument-hint: '[issue|discover|build|review|ship] [auto]'
description: 'Use when starting or continuing work on Xantar and it is unclear which step comes next: from a problem to a merged PR. Looks at the state of the repo and points to the skill for that step, or goes straight to a phase if the user names one (issue, discover, build, review, ship). Trigger words: "workflow", "what''s next", "next step", "start a task".'
---

# xan-workflow

The launcher of the repo's AI-driven workflow. The AI does the work and the user decides at fixed points. It only routes: it holds no logic of its own, so every step lives in its own skill.

## 1. The phases

A task goes through these phases in order, except `discover`, which is optional and can be repeated. Each phase starts and ends at something you can check, so it is always clear where the work is. The workflow ends at the merge for now.

| Phase      | Starts when                                                                                   | Done when                                                                           | You decide                                                                | Skill                                                                                                                             |
| ---------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `issue`    | There is a problem or an idea and no ticket yet                                               | The issue exists, with its context, why it matters and its acceptance criteria      | The draft                                                                 | `xan-create-issue`                                                                                                                |
| `discover` | Optional. You want to research or try approaches first; it can come before or after the issue | You say you have an approach worth building                                         | Everything: nothing is written unless you ask, and you see the text first | `xan-discover` TBD                                                                                                                |
| `build`    | The approach is agreed and there is no branch yet                                             | A short-lived branch off `main` has the change committed and the checks passing     | Each stage, by default (see below)                                        | `xan-build` TBD. Until then, `xan-create-pr` also covers the branch, the commits and the checks                                   |
| `review`   | The build is done and nothing is pushed yet                                                   | You and the AI have reviewed the changes, and the findings are fixed or accepted    | Your own review comes first, then which findings to fix                   | `xan-review` TBD. Until then, run `/code-review` on the diff                                                                      |
| `ship`     | The changes are reviewed                                                                      | The PR is squashed into `main` with CI green and every reviewer's comments resolved | The merge                                                                 | `xan-create-pr` opens the PR if there is none. Watching CI and other reviewers' comments, and the merge, are TBD: do them by hand |

A skill marked TBD does not exist yet. When a phase needs one, say so and do the phase by hand, following its row and [CONTRIBUTING](../../../CONTRIBUTING.md).

## 2. The stages of `build` and the pace

`build` has three stages:

1. `code`: implement the agreed approach.
2. `commit`: atomic Conventional Commits.
3. `check`: lint and tests of what changed.

By default the AI stops after each stage and asks for confirmation before the next one. If the user says `auto`, e.g. `/xan-workflow build auto`, it runs the three stages without stopping and reports at the end.

## 3. The phase, if the user names one

The phase is optional, e.g. `/xan-workflow review`. If the user names one, skip the look at the repo and go straight to its row.

Without a phase, do the next section.

## 4. Where are we

Look at the state before asking anything:

```bash
git branch --show-current
git status --short
gh pr view --json number,state,url 2>/dev/null
```

Then pick the phase whose "Starts when" matches, and go to its skill. A PR that is already open means `ship`. `discover` is never picked on its own: offer it only if the user is unsure of the approach.

## 5. Growing it

- When a TBD skill is created, remove its TBD in the same change.
- When a phase is added, add its row to the table and to the `argument-hint` in the frontmatter.
