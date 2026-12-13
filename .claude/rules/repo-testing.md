---
paths:
  - '**/*.test.ts'
  - '**/*.stories.tsx'
  - 'apps/*/vitest.config.ts'
  - 'apps/*/playwright*.config.ts'
---

# repo-testing

## Context

A test that passes on a second try is a test that cannot be trusted: it hides the real failure and teaches the team to ignore red. So a test gives the same result on every run of the same code, and a flaky one is a bug in the test or in the code, never something to retry. This applies to every app. The levels are in [ADR 0004](../../docs/adrs/0004-test-levels.md).

## Rules

### Deterministic

- [MUST] write deterministic tests: the same code gives the same result on every run, on any machine and in any order. { repo-testing.deterministic }
- [MUST] leave no hidden input in a test: freeze or inject the clock, never wait a fixed time (`waitForTimeout`, `sleep`) but for a state to show, and never depend on another test having run first. In the web, ESLint rejects `waitForTimeout`. { repo-testing.no-hidden-inputs }
- [MUST] write test data out, never random. When a test must vary a value, such as a day that is free in a database that keeps state, derive it from a seed shown in the report, so a failing run can be repeated. { repo-testing.seeded-random }

### Retries and flaky tests

- [MUST] configure no retries in unit, integration, component and e2e tests: `retries` stays at 0. { repo-testing.no-retries }
- [SHOULD] allow at most one retry in system tests, and only in CI: they run on real services, which can fail for reasons the test does not own. A test that passes only on retry shows as flaky in the report: read it, do not ignore it. { repo-testing.system-retry }
- [MUST] fix a flaky test or delete it. Never skip it, and never hide it behind a retry. In the web, ESLint rejects `test.skip` and `test.only`. { repo-testing.flaky-is-a-bug }
