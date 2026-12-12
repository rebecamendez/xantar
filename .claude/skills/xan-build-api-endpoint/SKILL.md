---
name: xan-build-api-endpoint
description: 'Use when building or changing an API endpoint for a Xantar ticket labeled `api`: the use case, its HTTP controller and MCP tool, their DTOs and their tests, in the shape of the golden sample. Stops after each stage. Trigger words: "build endpoint", "add endpoint", "change endpoint", "implement use case".'
---

# xan-build-api-endpoint

The `build` phase of [xan-workflow](../xan-workflow/SKILL.md) for the API. It takes the ticket's acceptance criteria and leaves a branch with the change committed and the checks passing, ready for `xan-create-pr`.

## 1. Before you start

1. Find the ticket: take its number from the branch or the user, then read it with `gh issue view <N> --json title,url,body`. Its acceptance criteria are the spec. If they are unclear, ask the user to fix the ticket first: never guess.
2. Read the rules for what you will touch: [repo-api-architecture](../../rules/repo-api-architecture.md), [repo-api-testing](../../rules/repo-api-testing.md), [repo-api-logging](../../rules/repo-api-logging.md) and [repo-code](../../rules/repo-code.md). The shape to copy is the golden sample in [architecture-code](../../../apps/api/docs/architecture-code.md#golden-samples-layer-by-layer).
3. Decide whether the ticket adds an endpoint or changes one. A change updates every file that depends on it: the use case, both channels, their DTOs and tests, and the docs that name it.

## 2. The stages

The pace is the one in [xan-workflow](../xan-workflow/SKILL.md#2-the-stages-of-build-and-the-pace): stop after each stage and ask before the next, unless the user said `auto`.

1. `code`: build the use case, its HTTP controller and MCP tool, their DTOs and their tests. Templates: to be done. Until then, copy the golden sample ([repo-api-architecture.copy-golden-sample](../../rules/repo-api-architecture.md)).
2. `commit`: atomic Conventional Commits scoped `api` ([repo-git](../../rules/repo-git.md)), on a short-lived branch off `main`.
3. `check`: from `apps/api`, run `pnpm lint` and `pnpm test` (the tests need Docker), and fix what fails.

## 3. Hand off

The skill is done when the branch has the change committed and the checks pass. Do not push: the next step is `xan-create-pr`, which opens the PR when the user asks.
