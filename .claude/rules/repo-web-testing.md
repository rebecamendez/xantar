---
paths:
  - 'apps/web/**/*.test.ts'
  - 'apps/web/**/*.stories.tsx'
  - 'apps/web/tests/**'
  - 'apps/web/vitest.config.ts'
  - 'apps/web/playwright*.config.ts'
---

# repo-web-testing

## Context

See [architecture-testing.md](../../apps/web/docs/architecture-testing.md).

- Decided in [ADR 0004](../../docs/adrs/0004-test-levels.md)
- Decided in [Web ADR 0001](../../apps/web/docs/adrs/0001-api-client-generated-from-openapi.md)

## Rules

### Levels

- [MUST] name the levels `unit`, `component`, `e2e` and `system`: `.unit.test.ts` next to the code, a `*.stories.tsx` per component, `tests/suites/e2e/*.e2e.test.ts`, `tests/suites/system/*.system.test.ts`. { repo-web-testing.names }
- [MUST] keep `unit` tests to logic: no I/O, browser or React. The one exception is a fitness function, `*.fitness.unit.test.ts`, which reads the source tree to check what dependency-cruiser cannot see: a file that must exist, or what a file exports. { repo-web-testing.unit-no-io }
- [MUST] test a component with its stories: one per variant, and a `play` function for its behavior. A component that calls the API gets one story per state, with the answers of `tests/data/`. { repo-web-testing.stories-are-tests }
- [MUST] fail on accessibility violations: stories run with `a11y: { test: 'error' }`, and each e2e page file has one axe scan. { repo-web-testing.a11y }
- [MUST] run `e2e` in Chromium against the web with the network mocked, and `system` against the built web and the real API. { repo-web-testing.e2e-and-system }
- [MUST] cover in a page's e2e file only what the whole page proves: that it opens, its main action succeeds through it, and the axe scan. Each error and state of a component is a story; business rules are the API's. { repo-web-testing.e2e-outcomes }
- [MUST] run e2e and system tests in English. Prove each other language once, in `tests/suites/e2e/translations.e2e.test.ts`: one row per language, that the page shows its texts. { repo-web-testing.base-language }
- [MUST] limit system tests to what a mock cannot prove: that web and API still agree. { repo-web-testing.system-outcomes }

### Data and mocks

- [MUST] mock the network with the handlers Orval generates, each with a complete answer typed with the generated models. No default handler, no random defaults. { repo-web-testing.generated-mocks }
- [MUST] let no e2e test or story reach a real service: only the web's own files pass without a handler, and any other request, the API included, fails the test. { repo-web-testing.no-real-network }
- [MUST] write test data in `tests/data/<name>.data.ts` as complete literals typed with the generated models. No random data, no Faker: `@faker-js/faker` is installed only because the generated mocks import it. { repo-web-testing.fixtures }
- [MUST] import no `src` code in a test, except the generated mocks and the code under test. { repo-web-testing.black-box }

### Folders and page objects

- [MUST] keep only tests in `tests/suites/`. The rest sits beside it: `pages/`, `fixtures/`, `data/`. { repo-web-testing.suites-only-tests }
- [MUST] follow the Page Object Model: keep each page's locators and actions in `tests/pages/<name>.page.ts`, a class `<Name>Page` (a shared piece, such as the header, too). A test never writes a locator. { repo-web-testing.page-objects }
- [MUST] hand page objects to tests as fixtures from `tests/fixtures/pages.ts`, and build other fixtures on that `test`. { repo-web-testing.page-fixtures }
- [MUST] keep assertions out of page objects: they expose locators and actions, the test says what must be true. { repo-web-testing.no-assert-in-pages }
- [MUST] let only the page object know its page's labels, in English. { repo-web-testing.pages-know-labels }
- [MUST] keep a test file to its scenarios: days, tokens, API answers and opening the page live in `tests/data/` or `tests/fixtures/`. { repo-web-testing.clean-suites }

### Locators and naming

- [MUST] find elements as a user does: by role, then label, then text. Never by CSS class, XPath or position. { repo-web-testing.by-role }
- [SHOULD] use `getByTestId` only when nothing accessible and stable names the element, and say why in a comment. { repo-web-testing.test-id-last }
- [MUST] name tests `describe('<subject>')` > `describe('given ...')` > `describe('when ...')` > `it('should ...')`. { repo-web-testing.bdd-naming }
