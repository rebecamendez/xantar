# Architecture: Testing

The business is tested in the API, so the web tests prove what is its own: that a screen shows what the API says, accessibly, and that it speaks each language. Every behavior is tested once, at the cheapest level that can prove it. Why the levels have these names: [ADR 0004](../../../docs/adrs/0004-test-levels.md).

## Which test proves which piece

```mermaid
flowchart LR
    s["Story (component)"] --> c["A component and its states"]
    u["Unit test"] --> l["Logic: error messages, claims"]
    e["e2e (browser, mocked API)"] --> p["A page with its feature"]
    y["system (browser, real API)"] --> w["Web + API + Postgres"]
```

| Level         | Tool           | What it runs                                              | Network         | Suffix or name    | Command               |
| ------------- | -------------- | --------------------------------------------------------- | --------------- | ----------------- | --------------------- |
| **unit**      | **Vitest**     | Plain logic, no browser, no React                         | none            | `.unit.test.ts`   | `pnpm test:unit`      |
| **component** | **Vitest**     | Each story of a component in a real browser, with axe     | mocked with MSW | `*.stories.tsx`   | `pnpm test:component` |
| **e2e**       | **Playwright** | The web as a user sees it, in Chromium, with a mocked API | mocked with MSW | `.e2e.test.ts`    | `pnpm test:e2e`       |
| **system**    | **Playwright** | The built web against the real API and Postgres           | real            | `.system.test.ts` | `pnpm test:system`    |

**Two tools, unlike the API, which only has Vitest.** Vitest runs what lives next to the code: logic, and stories in a browser it drives through Playwright's engine. Playwright runs what needs a whole running app: it starts the server, opens Chromium like a user and keeps a report, a trace and a video of every failure. Each has its own config (`vitest.config.ts`, `playwright.config.ts` and `playwright.system.config.ts`), its own report and its own way to debug.

`pnpm test` runs unit, component and e2e. The system level needs the API and Postgres already running (`pnpm dev:setup` and `pnpm dev` in `apps/api`), so it is not part of `pnpm test`. CI runs it in its own job, `web / test:system`, whenever the API or the web changes: the steps are in [ci.yml](../../../.github/workflows/ci.yml).

```
         ▲  system     one scenario per thing only a real API can prove
        ▲▲▲ e2e        the page: it opens, a reservation made through it, accessibility
     ▲▲▲▲▲▲ component  one story per variant or state of a component
  ▲▲▲▲▲▲▲▲▲▲ unit       the logic that is not a screen
```

## Where a test goes

| If the test proves...                                     | Level     | Lives in                                    |
| --------------------------------------------------------- | --------- | ------------------------------------------- |
| Logic with no screen: choosing a message, reading a token | unit      | next to the code, `*.unit.test.ts`          |
| A component's variants, states and accessibility          | component | next to it, `*.stories.tsx`                 |
| That a page opens and works as a whole, in English        | e2e       | `tests/suites/e2e/<page>.e2e.test.ts`       |
| That the web and the API still agree                      | system    | `tests/suites/system/<page>.system.test.ts` |

### Components are tested by their stories

A story is documentation and a test at once: [button.stories.tsx](../src/shared/ui/atoms/button.stories.tsx) has one story per variant, and a `play` function where there is behavior to check. Storybook is configured so that an accessibility violation fails the story (`a11y: { test: 'error' }`).

A component that calls the API gets one story per state, with the same generated handlers and answers as the e2e tests. [book-table-form.stories.tsx](../src/features/book-table/ui/book-table-form.stories.tsx) covers the form without a date, while it waits, booked, no free table, a session that is not valid and an API that does not answer. A story says what the API answers in its `beforeEach`, with `msw.use(...)`. These states cost milliseconds here, and an e2e test would need a whole browser page for each.

The service worker that MSW needs in the browser is [.storybook/public/mockServiceWorker.js](../.storybook/public/mockServiceWorker.js). When `msw` is upgraded, regenerate it with `pnpm exec msw init .storybook/public --save=false`: a unit test fails if the two versions differ.

### e2e: the page, with the API's contract as mock

The network is replaced with the handlers Orval generated from `openapi.yaml` ([ADR 0001](adrs/0001-api-client-generated-from-openapi.md)). There is no default answer: each test gives the handler a complete answer, typed with the generated models, so a mock cannot promise what the API does not document.

```ts
// tests/suites/e2e/book-table.e2e.test.ts
test.describe('given a free table', () => {
  test.describe('when the customer books', () => {
    test('should show the table', async ({ bookTablePage, network }) => {
      network.use(RESERVATION_CONFIRMED);

      await bookTablePage.book();

      await expect(bookTablePage.status).toHaveText('Booked: table T3 on June 15, 2030 at 21:00');
    });
  });
});
```

- **Test data is written out, never random.** [reservations.data.ts](../tests/data/reservations.data.ts) has each answer as a complete literal typed with the generated models: if the API adds a required field, the type check fails here. [credentials.ts](../tests/data/credentials.ts) builds a token the web can read, with fixed ids. The generated handlers fill unknown fields with random data from Faker, the only reason it is a dependency, so a test never relies on their defaults.
- **Only what a whole page proves:** that it opens from its route with the session, a reservation made through it, and an axe scan. Each error and state of the form is a story, which costs less. All in English, the base language.
- **Nothing reaches a real service.** The web's own files, from its server, are the only requests that pass without a handler. A call to the API with no handler, or to any other server, fails the test and lists what it called. Stories follow the same rule.

### system: what mocks cannot prove

[book-table.system.test.ts](../tests/suites/system/book-table.system.test.ts) runs the production build (`vite preview`, which also proxies `/api`) against the real API. The build is made with a real token that the API's `dev:token` script mints (through `VITE_SYSTEM_TEST_TOKEN`, on the config's command line only), so it needs `apps/api/.env`. It checks only what a mock cannot: a reservation is made, a closed day is refused with its sentence, a token the API refuses ends the session, and Storybook is published next to the app.

> [!NOTE]
> **System tests do not belong to the web.** They run the web, the API and Postgres together, so they are candidates to leave this app for a place of their own, at the repo level. They stay here for now because it is convenient: the web is where a user sees the result, and it has Playwright already.

## Page objects

We organize the Playwright tests with the **Page Object Model** (POM), the pattern [Playwright itself documents](https://playwright.dev/docs/pom). A test says what must be true, and a page object knows how to reach it: where the elements are and what a user does with them. When a label or a layout changes, one file changes, not every test.

```
tests/
├── suites/
│   ├── e2e/                      only scenarios: <page>.e2e.test.ts, navigation and translations
│   └── system/                   only scenarios: <page>.system.test.ts
├── pages/                        <name>.page.ts, a page object per page
├── fixtures/
│   ├── pages.ts                  hands the page objects to the tests
│   ├── e2e.ts                    the e2e `test`: the mocked network, and the page already open
│   └── system.ts                 the system `test`: the page open, and the seed in the report
├── data/
│   ├── <name>.data.ts            the API's answers, as literals typed with the generated models
│   ├── credentials.ts            the tokens
│   ├── routes.ts                 the paths a test opens
│   └── days.ts                   the days a test asks for, and the seed of the run
```

```ts
// tests/pages/book-table.page.ts
export class BookTablePage {
  public readonly title: Locator;
  public readonly alert: Locator;
  public readonly status: Locator;
  public readonly bookButton: Locator;

  constructor(page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
    this.alert = page.getByRole('alert');
    this.status = page.getByRole('status');
    this.bookButton = page.getByRole('main').getByRole('button');
  }

  public async book(): Promise<void> {
    await this.bookButton.click();
  }
}
```

- **They arrive as fixtures:** `async ({ bookTablePage }) => { ... }`, so a test never builds one.
- **They do not assert.** They expose locators, and the test calls `expect(bookTablePage.status)`, so the given, when, should reads whole in the test.
- **They own the labels,** in the base language: when a label changes, one file changes. The other languages have their own test, [below](#languages).
- **Shared pieces are page objects too:** `AppPage` is the header, with the navigation.

Rules: [repo-web-testing](../../../.claude/rules/repo-web-testing.md#page-objects).

## Languages

Every e2e and system test runs in English, the base language, so a scenario is written once however many languages the web has. So does every story: the Storybook preview sets English, whatever the browser's language is. A language is proven apart, in [translations.e2e.test.ts](../tests/suites/e2e/translations.e2e.test.ts): one row per language, with the browser set to it, checking that the page shows its texts. Adding a language adds a row, never a scenario.

Three cheaper checks cover the rest:

- **Same keys:** a unit test compares every file in `locales/` with English, so a language that misses a text fails.
- **No literal in the code:** ESLint rejects a text written in JSX, so nothing skips the locale files.
- **Error messages:** the lookup by `code` is the same for every language and is tested once ([ADR 0002](adrs/0002-error-messages-live-in-the-web.md)); each language only needs its keys.

## Finding elements

A test finds an element as a person does, in this order:

1. **By role,** with its name when it has one: `getByRole('button', { name: 'Book' })`.
2. **By label** for a field, or **by text** for what only reads.
3. **By test id** (`getByTestId`) only when nothing accessible and stable names the element, with a comment saying why.

Never by CSS class, XPath or position. This is [repo-web-testing.by-role](../../../.claude/rules/repo-web-testing.md).

Why not a fixed id on every element?

- **The role is the check.** If a test cannot find a button by its role and name, a person using a screen reader may not either. An id would let the test pass while the page stays unusable. Playwright's own guidance goes this way too.
- **An id lies about the page.** It stays when the button changes its text or its role, so a test can pass over a broken screen. A role and a name only match what a user sees.
- **It costs less to keep:** no `data-testid` to add and remember in every component, and it is not shipped to production.

An id is still right for what has no accessible name, such as a canvas or a decorative container a test needs. The attribute is Playwright's default, `data-testid`, and the page object is the only place that uses it.

## Deterministic tests

A test gives the same result on every run: [repo-testing](../../../.claude/rules/repo-testing.md) has the rules. For the web it means:

- **No retries in e2e, component or unit tests.** A test that needs one is flaky, and a retry would turn it green and hide it. `playwright.config.ts` sets `retries: 0` and keeps the trace of a failure.
- **System tests may retry once in CI,** because they run on a real API and database. A test that passes only on the retry shows as flaky in the report: treat it as a bug.
- **No random data.** The e2e data is literal. Only the system tests vary something: they pick a free day per run, since the real database keeps the reservations, and print the seed as an annotation of each test. Rerun with `E2E_SEED=<seed> pnpm test:system` to repeat a failure.

## Fitness functions

A fitness function is a test that walks the source tree, so a new page, feature or component is checked without editing the test. [structure.fitness.unit.test.ts](../src/structure.fitness.unit.test.ts) and the ones next to it check what dependency-cruiser cannot, because it looks at imports and not at what a file holds or whether it exists:

- **Every page** has `<name>-page.tsx` and exports `Component`.
- **Every feature** holds only `api/`, `model/` and `ui/`.
- **Every shared component** has its story next to it.
- **Every paginated list of the API** asks Orval for its infinite hook ([paginated-lists.fitness.unit.test.ts](../src/shared/api/paginated-lists.fitness.unit.test.ts)).

Name them `<what>.fitness.unit.test.ts`. They are the one kind of unit test allowed to read files. `pnpm arch:fitness` runs them together with the architecture rules (`lint:arch`); in CI they already run with the unit tests. If a rule can be a dependency-cruiser rule, make it one and not a fitness function.

## Golden samples

| Kind                   | Golden sample                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| unit                   | [error-message.unit.test.ts](../src/shared/i18n/error-message.unit.test.ts)              |
| component              | [button.stories.tsx](../src/shared/ui/atoms/button.stories.tsx)                          |
| component with the API | [book-table-form.stories.tsx](../src/features/book-table/ui/book-table-form.stories.tsx) |
| e2e                    | [book-table.e2e.test.ts](../tests/suites/e2e/book-table.e2e.test.ts)                     |
| page object            | [book-table.page.ts](../tests/pages/book-table.page.ts)                                  |
| system                 | [book-table.system.test.ts](../tests/suites/system/book-table.system.test.ts)            |

## Writing a test

**Names read as "given, when, should"**, the same as in the API:

```
describe('<subject>')
  describe('given ...')
    describe('when ...')
      it('should ...')
```

**Choosing the assertion:**

| Use                               | When                                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| `toHaveText`, `toBeVisible` (e2e) | What the page shows. They wait until it is true, so a test never sleeps                   |
| `toStrictEqual`                   | The whole value matters: a unit result, or the list of axe violations, which must be `[]` |
| `toThrow`                         | A unit refuses bad input, such as an environment variable that is not valid               |

We prefer literal values to snapshots: a missing or extra field still fails, the test shows a real example, and nobody can rewrite it blindly.

**Test data.** A test file keeps only its scenarios: opening the page, the days, the tokens and the API's answers come from `tests/fixtures/` and `tests/data/`.

## Running them

The commands are in the [README](../README.md). What they do not say:

- **Chromium** is needed for component, e2e and system. `pnpm install` downloads it, and it is a no-op once it is there. On WSL or a bare Linux it may miss system libraries: the README has the one command that adds them. CI installs it with its libraries in its own step.
- **Each level starts its own server and never reuses one:** e2e on port 5174 (the dev server), system on 4173 (`vite preview`), so a `pnpm dev` left running cannot change a result.
- **The UI mode** (`--ui`) is the best way to write or debug a Playwright test: a time-travel view of each step and the page as it was. It works for e2e and system.
- **Running one thing:** a file filter matches the full path, so give a name that is not in your own folders: `home` would match everything under `/home/you`, `home.e2e` does not. `-g "should show"` filters by test name, and `--headed` shows the browser.

### Evidence

Every failed e2e or system test keeps, with no flag to remember:

| Evidence        | What it shows                                                      | Where                                                                                                                                |
| --------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Trace**       | A replay: each step, the DOM before and after, network and console | `node_modules/.playwright/<level>`, open with `pnpm exec playwright show-trace <trace.zip>`                                          |
| **Screenshot**  | The whole page at the moment it failed                             | the same folder                                                                                                                      |
| **Video**       | The whole test, in the same folder                                 | the same folder                                                                                                                      |
| **HTML report** | All of the above, per test                                         | the test command prints how to open it when a test fails: `pnpm exec playwright show-report node_modules/.playwright-report/<level>` |

To keep it for tests that pass, to attach to a ticket, set `EVIDENCE=1` and the same three are recorded for every test, with a 1280×720 video and a full-page screenshot (`EVIDENCE=1 pnpm test:e2e`, or `pnpm test:system`). The run says so with a 🎬 line at the start. The folder is cleaned at the start of every run, so copy what you need out of `node_modules/.playwright/<level>`. The settings live in [evidence.ts](../tests/evidence.ts).

In CI, a failed e2e job uploads the e2e report and its folder as the artifact `e2e-evidence` (7 days), and a failed system job uploads `system-evidence`, with the API's log too, both under the run's Summary. Passing tests keep nothing, so a green run costs no space.
