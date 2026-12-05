# 0004. Test levels and where the acceptance criteria live

- Status: accepted
- Date: 2026-12-06

## Context

Test names are murky. In [On the Diverse and Fantastical Shapes of Testing](https://martinfowler.com/articles/2021-test-shapes.html), Martin Fowler calls "unit test" and "integration test" "rather murky" and advises: "when anyone starts talking about various testing categories, dig deeper on what they mean by their words". NestJS calls whole-app tests _e2e_, many Python projects call them _acceptance_, and Toby Clemson's [Testing Strategies in a Microservice Architecture](https://martinfowler.com/articles/microservice-testing/#testing-component-introduction), on Fowler's site, calls them _component_ tests. The names mix axes: how much a test runs (unit, e2e), what it is for (acceptance), when it runs (smoke).

Here the business rules live in the domain and the use cases, below the channels, and the API will have two channels (HTTP and MCP).

## Decision

Levels are named by **how much of the system a test runs**:

| Level           | What it runs                                                                     | Apps     |
| --------------- | -------------------------------------------------------------------------------- | -------- |
| **unit**        | No I/O: domain rules, use cases with their ports mocked, UI logic                | all      |
| **integration** | One adapter against its real technology (a repository against Postgres)          | backend  |
| **component**   | One UI component on its own                                                      | frontend |
| **e2e**         | One app as a whole, from outside: the API over HTTP or MCP, the web in a browser | each app |
| **system**      | Every app together, with Playwright                                              | all      |

- **Acceptance criteria are a purpose, not a level.** Each criterion of a ticket is one scenario in its use case's unit test, tagged `acceptance`, so QA or business can run just those. As Ham Vocke writes in [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html), the concept of acceptance tests "is completely orthogonal to your test pyramid", and if the design permits an acceptance test at a lower level, "go for it".
- **Use case tests mock their ports.** Only writes are verified, and every repository method has an integration test, so a mock never promises what the database does not do.
- **e2e tests prove the channel, not the business:** the happy path, one success per credential, and each documented status. A new channel never repeats a business scenario.

We kept _e2e_ because NestJS and Playwright use it and most people understand it. Elsewhere it is called _acceptance_, _functional_ or _component_.

## Consequences

- Each name has one meaning across the monorepo, and the business is tested in milliseconds.
- Mocks do not prove the wiring: e2e and the repository integration tests do.
- If tickets ever arrive in Gherkin, a tool such as `vitest-cucumber` can run them and link ticket and test.
