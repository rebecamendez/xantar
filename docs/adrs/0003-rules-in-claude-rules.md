# 0003. Rules in .claude/rules, scoped by paths

- Status: accepted
- Date: 2026-12-06
- Supersedes: the rules part of [0002](0002-per-app-rules-docs-and-adrs.md)

## Context

Rules lived in `rules/` at the root and in each app, behind an `index.md`, following the format of ai-principles, which was built with OpenCode. The team works with Claude Code, and Claude Code never loads that folder on its own: `CLAUDE.md` imports `AGENTS.md`, which only links to the rules, so an agent read them only if it chose to follow the link. Importing them all with `@` would load every rule in every session, whatever the file at hand.

## Decision

- Every rule lives in `.claude/rules/` at the root: Claude Code loads that folder by itself.
- Each file declares in its `paths` frontmatter the files it applies to, so it loads only when Claude works on a matching file. A file with no `paths` (git) always loads.
- Files are grouped by the files they apply to, not by topic: one file per set of paths. Every file starts with `repo-`, so rules are named the same in every repo and apart from the global `aip-` ones; app rules add the app (`repo-api-`) and scope themselves with `apps/<app>/...` paths.
- `index.md` has no `paths`, so it always loads: it points to ai-principles for the global rules, states the precedence and lists each file with its paths. `AGENTS.md` links to it, so other agents find the rules too. The format stays: levels and an id per rule, `{ <file>.<rule> }`.

## Consequences

- Rules reach Claude without relying on a link being followed, and a change to a Prisma schema does not load the testing or auth rules.
- An app's rules are no longer inside the app folder; its docs and ADRs still are.
- This repo departs from the ai-principles layout (`rules/`), and the boilerplate generator should produce `.claude/rules/`.
