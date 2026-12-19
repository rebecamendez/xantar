---
paths:
  - 'apps/api/**/*.test.ts'
  - 'apps/api/test/**'
  - 'apps/api/vitest.config.ts'
---

# repo-api-testing

## Context

See [architecture-testing.md](../../apps/api/docs/architecture-testing.md).

- Decided in [ADR 0004](../../docs/adrs/0004-test-levels.md)

## Rules

### Levels

- [MUST] name the levels `unit`, `integration` and `e2e`, and write each in a file with the matching suffix: `.unit.test.ts`, `.integration.test.ts`, `.e2e.test.ts`. Never call a level `acceptance`: acceptance criteria are a tag on unit tests. { repo-api-testing.names }
- [MUST] keep `unit` tests free of I/O: domain entities and policies, use cases with their ports mocked, and the auth policies and `toActor` in `interfaces/auth/`. { repo-api-testing.unit-no-io }
- [MUST] run `integration` tests against real Postgres with Testcontainers. { repo-api-testing.integration-real-db }
- [MUST] write `e2e` tests against the whole API running in-process, entering through HTTP or MCP. { repo-api-testing.e2e-whole-app }

### Acceptance criteria

- [MUST] give every acceptance criterion of a use case exactly one scenario in its unit test, `<name>.use-case.unit.test.ts` next to the use case, in the ticket's words: the happy path, and each business rule that can reject or change the result. Edge cases of a rule go in the rule's own unit test. { repo-api-testing.acceptance-criteria }
- [MUST] tag the use case's outer `describe` with `{ tags: ['acceptance'] }` and name it after the use case's folder: `describe('create-reservation', { tags: ['acceptance'] }, ...)`. { repo-api-testing.acceptance-tag }
- [MUST] mock a use case's ports with `mock<Port>()` from `vitest-mock-extended`. Read ports only return data; assert the result, and check calls only for writes such as `save`. { repo-api-testing.use-case-mocks }
- [MUST] give every repository method an integration test, so the mocks in use case tests promise only what the database does. A cross-module adapter only translates another module's use case, so e2e proves it. { repo-api-testing.port-integration }
- [MUST] not unit test controllers, nor mock anything but a use case's ports: e2e proves the wiring with the real app. { repo-api-testing.no-wiring-mocks }

### e2e

- [MUST] put e2e tests next to the entry point they test, one file per controller or tool class named after it: `src/interfaces/http/endpoints/reservations/reservations.controller.e2e.test.ts`, `src/interfaces/mcp/tools/reservations/reservations.tool.e2e.test.ts`. Inside, one `describe` per use case, so all its endpoints share one app and one database. { repo-api-testing.e2e-location }
- [MUST] cover in an endpoint's or tool's e2e test only what the channel promises: the happy path asserting the whole response, and each other status or tool error it documents, once. Never repeat the business outcomes the acceptance criteria prove. { repo-api-testing.e2e-outcomes }
- [MUST] test auth once, where it lives: an endpoint's e2e test covers one success per accepted provider, a 401 per provider it rejects, and its `@Can` role check (403). It never repeats the anonymous 401, which `authenticated-routes.fitness.e2e.test.ts` proves for every route, nor credential checks (audience, issuer, signature, unknown keys), which `authentication.e2e.test.ts` proves once. Data checks ("only your own reservations") are domain policies: they are acceptance criteria. { repo-api-testing.auth-once }
- [MUST] in e2e tests, assert only what the API returns, never the database. Arrange data through the API when an endpoint for it exists, and with the Prisma builders until then. { repo-api-testing.e2e-black-box }
- [MUST] in e2e tests, call the app through `useTestApp`'s `get`, `post` or `request`, and assert an error with `expectProblem(response, status, code)`. Over MCP, call a tool with `callTool(name, args, { token })` and assert an error with `expectToolError(result, code)`. { repo-api-testing.e2e-helpers }
- [MUST] name an e2e file's outer `describe` `<Controller> over <channel>`, and each use case inside `<use-case> (<entry point>)`, with the use case's folder name in `application/`: `describe('ReservationsController over HTTP')`, then `describe('create-reservation (POST /restaurants/:restaurantId/reservations)')`. Operational endpoints, which are not use cases, use a plain name: `describe('Health check (GET /health)')`. End each `it` with the HTTP status: `it('should book the table (201 Created)')`. Over MCP, the entry point is the tool name, and each `it` ends with `(result)` or the tool error code: `describe('ReservationsTool over MCP')`, `describe('create-reservation (create_reservation)')`, `it('should refuse it (tool error reservation.party_too_large)')`. { repo-api-testing.e2e-naming }
- [MUST] name a fitness function (a test of any level that checks every route, tool or file of a kind, so a new one is covered without editing it) `<what>.fitness.<level>.test.ts`, such as `.fitness.e2e.test.ts`, so `pnpm arch:fitness` runs it with the architecture rules. { repo-api-testing.fitness-name }

### Data and databases

- [MUST] start an isolated Testcontainers database per integration/e2e test file that uses the database, in `beforeAll`, apply migrations, and stop it in `afterAll`; suites may then run in parallel without sharing database state. In e2e tests, `useTestApp({ database: '<name>', prepare })` from `test/support/e2e.ts` does all of this; leave `database` out when no call reaches the database. { repo-api-testing.container-per-suite }
- [SHOULD] define a suite-local `prepareScenario` for database preconditions and run it once per suite (`useTestApp`'s `prepare`, or `beforeAll` in integration tests), not before every test. { repo-api-testing.prepare-scenario }
- [SHOULD] when the e2e tests of HTTP and MCP need the same data and it takes more than about 10 lines, put it in one file in `test/fixtures/` that both import, such as `cancellable-reservations.ts`. Shorter data stays in the test, next to the assertions that use it. { repo-api-testing.shared-scenario }
- [MUST] put reusable Prisma test-data builders in `test/builders/prisma/`; each implements `PrismaBuilder<TData, TRecord>`, exposes `build(overrides?: Partial<TData>)` and `save(overrides?: Partial<TData>)`, and persists through the test `PrismaService`. { repo-api-testing.prisma-builders }
- [MUST] create a parent row before saving a Prisma builder whose model has a required foreign key. { repo-api-testing.builder-relations }
- [MUST] import shared test code (`test/support`, `test/builders`, `test/fixtures`) through the `#test/*` subpath import, never a `../` path, so a test file looks the same at any folder depth. Production code under `src` keeps relative imports: an alias there would need a separate `dist` mapping at runtime. { repo-api-testing.test-imports }

### Naming and assertions

- [MUST] name tests "given, when, should": `describe('<subject>')`, then `describe('given ...')`, then `describe('when ...')`, then `it('should ...')`. { repo-api-testing.bdd-naming }
- [MUST] group repository integration tests by method, named exactly as in the code: `describe('PrismaXRepository')`, then `describe('findById')`, then `describe('given ...')`, then `it('should ...')`. The method takes the place of `when`, which would only repeat it in prose. { repo-api-testing.repository-naming }
- [MUST] assert what a repository loads with `toStrictEqual` against the whole domain object, written with literal values, never `toMatchObject` or field-by-field checks: a column `toDomain` forgets, or one it should not expose, then fails the test, and the test shows a real example of the mapped object. { repo-api-testing.full-mapping }
- [MUST] assert behavior through the public entry point, never internals such as private methods or SQL. { repo-api-testing.behavior-not-implementation }
