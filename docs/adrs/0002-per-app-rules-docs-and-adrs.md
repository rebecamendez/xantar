# 0002. Per-app rules, docs and ADRs in the monorepo

- Status: accepted; the rules part is superseded by [0003](0003-rules-in-claude-rules.md)
- Date: 2026-12-05

## Context

The global documentation rules expect `rules/`, the architecture docs and the ADRs at the project root. In a monorepo, most of those describe one app: the API's DDD layers, file shapes, Testcontainers tests or database choice mean nothing to the future React app. The apps will also evolve on different cycles, so their decisions should too.

## Decision

Layer rules, docs and ADRs by scope:

- **Root:** what is true for the whole repo. Git rules, the domain (the shared language of every app), the system view (C4), and ADRs that affect every app. The README says where each doc goes.
- **Each app** (`apps/<app>/`): its own `README.md`, `AGENTS.md`, `CLAUDE.md`, `rules/` (with an app prefix, e.g. `api-`), and `docs/` with `architecture-code.md`, `architecture-testing.md` and its own `adrs/`, numbered independently.

App rules win over root rules for files inside the app. When citing an ADR across scopes, use the path, not just the number: "API ADR 0002" and "root ADR 0002" are different decisions.

## Consequences

- Agents pick up the nearest `AGENTS.md`, so whoever works in `apps/api` gets the API rules, and nobody else does.
- Adding `apps/web` means adding its own rules, docs and ADRs, without touching the API's.
- Navigation has two levels; the root README and AGENTS.md link to each app's entry points.
