# Architecture: Testing

Most confidence comes from fast tests on the business; the few slow ones prove that the pieces fit. Every behavior is tested once, at the cheapest level that can prove it. Why the levels have these names: [ADR 0004](../../../docs/adrs/0004-test-levels.md).

## Which test proves which piece

```mermaid
flowchart LR
    c["Controller or tool (e2e)"] --> u["Use case (unit, tagged acceptance)"]
    u --> p["Policies and entities (unit)"]
    u --> port["Ports (mocked in the use case test)"]
    r["Repository (integration)"] -. implements .-> port
    r --> db[(Postgres)]
```

| Level           | What it runs                                             | I/O                                                   | Suffix                 |
| --------------- | -------------------------------------------------------- | ----------------------------------------------------- | ---------------------- |
| **unit**        | Policies and entities; use cases with their ports mocked | none                                                  | `.unit.test.ts`        |
| **integration** | One repository against real Postgres                     | Postgres in Testcontainers                            | `.integration.test.ts` |
| **e2e**         | The whole API from outside, over HTTP and MCP            | app in-process, Postgres, third parties usually faked | `.e2e.test.ts`         |

```
         ▲  e2e          few: one per response an endpoint documents
        ▲▲▲ integration  one per repository method
     ▲▲▲▲▲▲ unit         many, in milliseconds: every acceptance criterion, rule and edge case
```

## Where a test goes

| If the test proves...                                              | Level                        | Next to                |
| ------------------------------------------------------------------ | ---------------------------- | ---------------------- |
| A business rule, or one of its edge cases                          | unit                         | the policy or entity   |
| An acceptance criterion: what the use case does for the business   | unit, tagged `acceptance`    | the use case           |
| How an adapter works with real tech: mapping, filters, constraints | integration                  | the adapter            |
| What a channel promises: a status, the response, auth              | e2e                          | the controller or tool |
| None of these: it is wiring                                        | no test, e2e already runs it |                        |

### Acceptance criteria live in the use case test

Each criterion of the ticket is one scenario, in the ticket's words: the happy path, and each rule that can reject or change the result. A rule's edge cases (exactly at the threshold, the last minute of a shift) go in the rule's own test.

The ports are mocked with `mock<Port>()` from `vitest-mock-extended`. Read ports only return data, and only writes such as `save` are checked, so the test says what the use case does, not how. Each repository method has an integration test, so a mock never promises what the database does not do.

To hand QA or business the criteria and their result:

```bash
pnpm test:unit use-case --tags-filter=acceptance --reporter=tree
```

### e2e tests prove the channel

One file per controller or tool class, one `describe` per use case, with only:

- the happy path, asserting the whole response;
- one success per accepted credential (user, service account);
- each other status the endpoint documents (400, 403, 404, 409, 422), once.

Business outcomes are never repeated here, so a second channel (MCP) only adds this same short list: `reservations.tool.e2e.test.ts` calls the tool in memory with `callTool` and checks errors with `expectToolError`.

### Auth is proven once, where it lives

| What                                                                        | Where                                                                     | Level |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----- |
| No route answers an anonymous caller, except the listed public ones         | `interfaces/auth/authentication/authenticated-routes.fitness.e2e.test.ts` | e2e   |
| Which credentials are accepted: audience, issuer, signature, known API keys | `interfaces/auth/authentication/authentication.e2e.test.ts`               | e2e   |
| Each role's answer in a `@Can` policy, and how `toActor` maps a caller      | `*.unit.test.ts` next to them in `interfaces/auth/`                       | unit  |
| Per endpoint: one success per credential, its role check                    | the controller's e2e test                                                 | e2e   |

The first one is a fitness function: it calls every route Express serves without credentials, so a new endpoint is checked without editing the test. Neither of the first two reaches the database, so they start no container.

Another fitness function, `interfaces/http/responses/success-response.fitness.e2e.test.ts`, fails on any HTTP handler that does not declare its response schema, so none skips response validation.

A fitness function is a test of any level, named `<what>.fitness.<level>.test.ts`. `pnpm arch:fitness` runs all of them together with the architecture rules (`lint:arch`). CI already runs them, in the test level of each one and in `lint`, so the command is a shortcut, not an extra check.

## Golden samples

Copy the file of the same kind:

| Kind                       | Golden sample                                                                                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit: policy               | [table-assignment.policy.unit.test.ts](../src/modules/reservations/domain/policies/table-assignment.policy.unit.test.ts)                                   |
| unit: acceptance criteria  | [create-reservation.use-case.unit.test.ts](../src/modules/reservations/application/create-reservation/create-reservation.use-case.unit.test.ts)            |
| integration: repository    | [prisma-reservation.repository.integration.test.ts](../src/modules/reservations/infrastructure/postgres/prisma-reservation.repository.integration.test.ts) |
| e2e: controller            | [reservations.controller.e2e.test.ts](../src/interfaces/http/endpoints/reservations/reservations.controller.e2e.test.ts)                                   |
| e2e: MCP tool              | [reservations.tool.e2e.test.ts](../src/interfaces/mcp/tools/reservations/reservations.tool.e2e.test.ts)                                                    |
| e2e: smallest, no database | [health.controller.e2e.test.ts](../src/interfaces/http/endpoints/health/health.controller.e2e.test.ts)                                                     |

## Writing a test

**Names read as "given, when, should":** `describe('<subject>')`, then `given ...`, then `when ...`, then `it('should ...')`. The subject is the use case's folder name in acceptance criteria, and `<Controller> over HTTP` or `<Tool> over MCP` in e2e, where each `it` ends with the status, `(201 Created)`, or over MCP with `(result)` or the tool error code. Repository tests group by method instead (`describe('findById')`), since the method is the only action they test.

**Choosing the assertion:**

| Use                      | When                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------- |
| `toStrictEqual`          | The whole object matters: what a repository loads, the e2e happy path response, a use case result |
| `toMatchObject`          | The scenario is about one or two fields (`tableCode: 'T2'`), and the rest is proven elsewhere     |
| `expectProblem` (e2e)    | An error response: status, `application/problem+json` and its `code`                              |
| `expectToolError` (e2e)  | A tool error over MCP: `isError` and its `code`                                                   |
| `rejects.toThrow(Error)` | A use case or policy refuses: assert the domain error class, not its message                      |

We prefer `toStrictEqual` with literal values to snapshots: a missing or extra field still fails, the test shows a real example, and nobody can rewrite it blindly with `vitest -u`. Asymmetric matchers such as `expect.any(Date)` cover what the test does not control, like a generated id.

**Test data.** `test/fixtures/casa-xantar.ts` is the example restaurant as raw rows: the seed inserts the same rows, and `bookable-restaurant.fixture.ts` turns them into domain objects. Database tests arrange their scenario once per file with the Prisma builders in `test/builders/prisma/`. Exact locations and suffixes: [repo-api-testing](../../../.claude/rules/repo-api-testing.md).

## Running them

```bash
pnpm test               # everything
pnpm test:unit          # no Docker needed
pnpm test:integration   # Postgres in Testcontainers
pnpm test:e2e           # the whole API, in-process
```

- **Vitest** has one project per level in `vitest.config.ts`, with `unit` split by layer (`unit:domain`, `unit:application`, `unit:interfaces`) so the output says which one a test checks, plus the `acceptance` tag. `pnpm test:unit` runs all three. SWC compiles the tests so Nest's decorators work as in the real build.
- **Testcontainers** starts one throwaway Postgres 18 per integration or e2e file, with every migration applied. Each file has its own database, so files run in parallel with no resets.
- **Coverage** comes from any command with `--coverage`: `pnpm test --coverage` for every level together, since an e2e test covers what no unit test reaches, such as controllers and adapters. It prints a summary and the path to the HTML report, `coverage/index.html`, with every file line by line. There is no threshold and CI does not run it: it is there to find untested branches, not to chase a number.
- **Docker** is needed for integration and e2e. On Windows, use Docker Desktop with WSL integration for your distro. GitHub's Ubuntu runners already have it.
