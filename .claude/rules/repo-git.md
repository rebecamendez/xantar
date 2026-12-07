# repo-git

## Context

Trunk-based development: `main` is always deployable. Builds on the global git rules (Conventional Commits, atomic commits), and makes the scope mandatory. See [ADR 0001](../../docs/adrs/0001-trunk-based-development.md).

## Rules

- [MUST] work on short-lived branches (`feat/...`, `fix/...`, `docs/...`), hours or a day at most, merged through a PR. { repo-git.short-lived-branches }
- [MUST] merge with "Squash and merge" only: no merge commits, no rebase merges. { repo-git.squash-only }
- [MUST] write the PR title as a Conventional Commit with its scope: it becomes the commit on `main`. { repo-git.pr-title }
- [MUST] end the PR title with its ticket in parentheses, `(refs #N)` while the ticket has more work left or `(closes #N)` when this PR finishes it: `feat(api): book a table over MCP (closes #12)`. Leave it out only for changes with no ticket. Combinations and their effects: [CONTRIBUTING](../../CONTRIBUTING.md#-tickets). { repo-git.ticket-in-title }
- [MUST] have CI green before merging. { repo-git.green-ci }
- [MUST] scope every commit by where it lands: the app for app changes, `feat(api): ...`, `fix(web): ...`; for repo-wide ones, one of `rules`, `adrs`, `ci`, `deps`, or `repo` for anything else at the root: `docs(rules): ...`, `chore(deps): ...`, `chore(repo): pin pnpm`. A module or layer goes in the subject, not the scope: `feat(api): book a table in the customers module`. Leave the scope out only when a change spans several apps. { repo-git.scope-by-app }
