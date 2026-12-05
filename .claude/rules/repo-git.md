# repo-git

## Context

Trunk-based development: `main` is always deployable. Builds on the global git rules (Conventional Commits, atomic commits), and makes the scope mandatory. See [ADR 0001](../../docs/adrs/0001-trunk-based-development.md).

## Rules

- [MUST] work on short-lived branches (`feat/...`, `fix/...`, `docs/...`), hours or a day at most, merged through a PR. { repo-git.short-lived-branches }
- [MUST] merge with "Rebase and merge" only: no merge commits, no squash. { repo-git.rebase-only }
- [MUST] have CI green before merging. { repo-git.green-ci }
- [MUST] scope every commit by where it lands: the app for app changes, `feat(api): ...`, `fix(web): ...`; for repo-wide ones, one of `rules`, `adrs`, `ci`, `deps`, or `repo` for anything else at the root: `docs(rules): ...`, `chore(deps): ...`, `chore(repo): pin pnpm`. A module or layer goes in the subject, not the scope: `feat(api): book a table in the customers module`. Leave the scope out only when a change spans several apps. { repo-git.scope-by-app }
- [MUST] bootstrap exception: until the skeleton and CI are green on `main`, commits go straight to `main`. { repo-git.bootstrap-exception }
