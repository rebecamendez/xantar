# Contributing

How a change gets to `main`. The branch, commit and merge rules live in [repo-git](.claude/rules/repo-git.md), and why in [ADR 0001](docs/adrs/0001-trunk-based-development.md).

## 🔁 Flow

The skills in [.claude/skills](.claude/skills) walk through it: ask `xan-workflow` which step comes next.

1. Branch off `main`.
2. Commit in small steps.
3. Run the checks from the folder of the app you changed: `pnpm lint` (formatting, ESLint, architecture, types) and `pnpm test` (the API's need Docker). `pnpm format` at the root fixes formatting. The pre-commit hook checks formatting and runs every app's `pnpm lint` for you; it installs itself with `pnpm install`.
4. Rebase on `main` and open a PR with the `xan-create-pr` skill, which fills the [template](.github/pull_request_template.md). Its title becomes the commit on `main`, so write it as a Conventional Commit. Squash and merge once CI is green.

## 🎫 Tickets

The backlog lives in the GitHub Project, and each ticket is an issue. Only issues go in the Project: a PR shows on its issue's card through the `Closes #12` line, so it never appears twice. Issues are opened with the `xan-create-issue` skill, which fills the [template](.github/issue_template.md). The PR title carries the ticket reference at the end, in parentheses, and since the title becomes the commit on `main`, the reference lands in the history too. GitHub acts on it when the commit reaches `main`, not before.

```
feat(api): book a table over MCP (refs #12)      → still in progress
feat(api): book a table over MCP (closes #12)    → done
```

| In the PR title            | When it merges   |
| -------------------------- | ---------------- |
| no reference               | Nothing.         |
| `(refs #12)`               | #12 stays open.  |
| `(closes #12)`             | #12 is closed.   |
| `(closes #12, closes #13)` | Both are closed. |

The PR description repeats it in its `Ticket` line, as `Closes #12` or `Refs #12`. `Closes` links the PR to the issue right away, so it shows under Development; `Refs` only leaves a mention in the issue, so link it by hand from the PR's sidebar if you want it there.

A ticket that takes several PRs gets `(refs #12)` on every PR but the last one, which gets `(closes #12)`. GitHub also accepts `fixes` and `resolves` as synonyms of `closes`; we stick to `refs` and `closes` so the history reads the same everywhere.

## 🏷️ Types and labels

Each says one thing, so nothing is said twice:

- **Type**, on an issue: the kind of work. `Feature`, `Bug`, or `Task` for the rest. A PR has no type: its Conventional Commit type says it.
- **Labels**, on issues and PRs: the topic or the area. Add the ones that fit; a PR takes its ticket's.

| Label  | Means                                       |
| ------ | ------------------------------------------- |
| `docs` | Documentation                               |
| `dx`   | Developer experience: tooling, workflow, CI |
| `api`  | Area: the API (`apps/api`)                  |
| `web`  | Area: the web (`apps/web`)                  |

GitHub's triage labels (`duplicate`, `question`, `wontfix`...) stay as they are.

## 📦 Dependencies

Versions are pinned: no `^` or `~`. `pnpm add` saves exact versions, and CI runs `pnpm check:versions` and `pnpm audit --audit-level=high`. GitHub Actions are pinned too, to a commit SHA with the version in a comment, since a tag can be moved. Upgrade on purpose, in its own commit: Dependabot opens one monthly PR for npm packages and one for actions, minor and patch only, at least 7 days after their release; majors are done by hand.

## 🗂️ Where things go

- Code conventions: the rules in [.claude/rules/](.claude/rules/index.md).
- Decisions: a numbered ADR, repo-wide or inside the app: see [docs/adrs/index.md](docs/adrs/index.md).
- Docs are part of the change: update them in the same PR.

## 📄 License

Contributions are licensed under the project's [MIT license](LICENSE).
