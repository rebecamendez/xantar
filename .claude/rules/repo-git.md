# repo-git

## Context

- Decided in [ADR 0001](../../docs/adrs/0001-trunk-based-development.md)
- Tightens [aip-global-git.feature-branches](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-git.md): `repo-git.short-lived-branches`
- Tightens [aip-global-git.scope](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-git.md): `repo-git.scope-by-app`
- Tightens [aip-global-git.ticket-ref](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-git.md): `repo-git.ticket-in-title`

## Rules

- [MUST] work on short-lived branches (`feat/...`, `fix/...`, `docs/...`), a day at most, merged through a PR with green CI. { repo-git.short-lived-branches }
- [MUST] merge with "Squash and merge" only. { repo-git.squash-only }
- [MUST] write the PR title as a Conventional Commit with its scope and its ticket: `feat(api): book a table over MCP (closes #12)`. { repo-git.pr-title }
- [MUST] scope by where the change lands: the app (`api`, `web`), or for repo-wide changes `rules`, `adrs`, `ci`, `deps`, or `repo` for anything else at the root. A module goes in the subject, not the scope. Leave the scope out only when a change spans several apps. { repo-git.scope-by-app }
- [MUST] end the title with `(refs #N)` while the ticket has more work left, or `(closes #N)` when this PR finishes it. Leave it out only for changes with no ticket. All the combinations: [CONTRIBUTING](../../CONTRIBUTING.md#-tickets). { repo-git.ticket-in-title }
- [MUST] never turn on auto-merge on a PR unless the person asks for it on that PR: they often review the code in the PR itself, so a green CI alone must not merge it. { repo-git.auto-merge-opt-in }
- [MUST] never credit a co-author with a GitHub noreply email (`@users.noreply.github.com`) unless it is a bot: GitHub shows it as the account that owns it, which may be a stranger. Claude's `noreply@anthropic.com` is fine. Checked by `scripts/check-coauthors.mjs`, in the `commit-msg` hook and in CI on every commit of a PR. { repo-git.no-fake-coauthors }
