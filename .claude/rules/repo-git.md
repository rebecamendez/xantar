# repo-git

## Context

- Decided in [ADR 0001](../../docs/adrs/0001-trunk-based-development.md)
- Replaces [aip-global-git.rebase-ff](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-git.md): { repo-git.squash-only }
- Relaxes [aip-global-git.atomic-commits](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-git.md): { repo-git.squash-only }
- Tightens [aip-global-git.feature-branches](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-git.md): { repo-git.short-lived-branches }
- Tightens [aip-global-git.scope](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-git.md): { repo-git.scope-by-app }
- Tightens [aip-global-git.ticket-ref](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-git.md): { repo-git.ticket-in-title }

## Rules

- [MUST] work on short-lived branches (`feat/...`, `fix/...`, `docs/...`), a day at most, merged through a PR with green CI. { repo-git.short-lived-branches }
- [MUST] merge with "Squash and merge" only. { repo-git.squash-only }
- [MUST] write the PR title as a Conventional Commit with its scope and its ticket: `feat(api): book a table over MCP (closes #12)`. { repo-git.pr-title }
- [MUST] scope by where the change lands: the app (`api`, `web`), or for repo-wide changes `rules`, `adrs`, `ci`, `deps`, or `repo` for anything else at the root. A module goes in the subject, not the scope. Leave the scope out only when a change spans several apps. { repo-git.scope-by-app }
- [MUST] end the title with `(refs #N)` while the ticket has more work left, or `(closes #N)` when this PR finishes it. Leave it out only for changes with no ticket. All the combinations: [CONTRIBUTING](../../CONTRIBUTING.md#-tickets). { repo-git.ticket-in-title }
