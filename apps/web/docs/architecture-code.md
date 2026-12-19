# Architecture: Code

How the web code is organized. The web is a thin client of the API: the business rules live there, so this app only asks, shows and explains. Below: the stack, the layers, how a screen talks to the API, and the file to copy for each kind. "Book a table" is the example used throughout.

New to the business? Read [domain.md](../../../docs/context/domain.md) first. Coming from the backend, or new to React? Read [For backend developers](context/for-backend-developers.md) first.

**Contents:** [The stack](#the-stack) · [Layers](#layers) · [Golden sample](#golden-sample-book-a-table) · [Hooks](#hooks) · [Talking to the API](#talking-to-the-api) · [Errors and languages](#errors-and-languages) · [Dates and times](#dates-and-times) · [Routes and loading](#routes-and-loading) · [Who is signed in](#who-is-signed-in) · [Design system](#design-system) · [Keeping the architecture true](#keeping-the-architecture-true)

## The stack

Versions are in [package.json](../package.json). Each piece has one job:

| Piece                          | Job                                                     | Why this one                                                                           |
| ------------------------------ | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| React, Vite, strict TypeScript | The app and its build                                   | The common default; the React Compiler removes hand-made `useMemo`                     |
| React Router                   | Routes, each page loaded lazily                         | Standard, and its `lazy` keeps pages out of the first download                         |
| TanStack Query                 | Server state: loading, errors, caching                  | Orval generates its hooks ([ADR 0001](adrs/0001-api-client-generated-from-openapi.md)) |
| React Hook Form + Zod          | Forms, validated with the schema the API contract gives | One validation, the contract's                                                         |
| Zustand                        | The little client state there is (the token)            | Readable outside React, which the HTTP client needs                                    |
| i18next                        | English and Spanish                                     | [ADR 0002](adrs/0002-error-messages-live-in-the-web.md)                                |
| Tailwind, Base UI, shadcn      | Styles and accessible components                        | See [Design system](#design-system)                                                    |
| Orval, MSW                     | Client, form schemas and mocks, from `openapi.yaml`     | [ADR 0001](adrs/0001-api-client-generated-from-openapi.md)                             |

## Layers

Four layers, and a layer imports only the ones below it. dependency-cruiser enforces it in `pnpm lint`.

```mermaid
flowchart LR
    app["app: router, providers, layout"] --> pages["pages: one per route, compose features"]
    pages --> features["features: one per business capability"]
    features --> shared["shared: api, auth, i18n, ui"]
    pages --> shared
    app --> shared
```

| Layer        | What lives here                                                                 | Knows about      |
| ------------ | ------------------------------------------------------------------------------- | ---------------- |
| **app**      | The router, providers and the layout around every page                          | everything below |
| **pages**    | One folder per route: reads the URL and the session, picks the features to show | features, shared |
| **features** | One folder per capability a customer or staff member uses, with its own screens | shared           |
| **shared**   | What has no business: the HTTP client, the token, messages, UI components       | nothing above it |

Two more rules keep features movable: a feature never imports another feature, and a page never imports another page. If two need the same thing, it goes down to `shared` or a page composes them.

Inside a feature, each folder has one job:

```
src/features/book-table/
├── api/     the only place that knows the API's shapes: its hook and its form schema
├── model/   the feature's own types, plain data
└── ui/      the screens, which use only `model/` and the hook's result
```

```
apps/web/src/
├── app/        router.tsx, providers.tsx, layout.tsx and the shell around the pages (notice, header, footer)
├── pages/      <route>/<route>-page.tsx
├── features/   <feature>/{api,model,ui}
└── shared/     api/ (client, Problem Details), auth/, i18n/, ui/ (atoms, molecules, docs)
```

The names follow the business words of the [glossary](../../../docs/context/domain.md), such as `reservation` and `customer`. Where the word on screen differs ("book a table"), the user-facing text lives in the locale files, not in the code.

## Golden sample: book a table

To add a feature, copy these files and change only names and what is shown: the web has no scaffold script, because with one feature there is nothing yet to extract. To understand one, read them from the URL down to the API: page, screen, hook, then model and schema.

| Kind        | Golden sample                                                                 | What to look for                                                      |
| ----------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Hook        | [use-book-table.ts](../src/features/book-table/api/use-book-table.ts)         | Maps the generated response into the feature's model                  |
| Form schema | [reservation-schema.ts](../src/features/book-table/api/reservation-schema.ts) | The API's request schema, minus what the session provides             |
| Model       | [reservation.ts](../src/features/book-table/model/reservation.ts)             | Plain readonly types, no generated ones                               |
| Screen      | [book-table-form.tsx](../src/features/book-table/ui/book-table-form.tsx)      | Uses the hook and the model, shows errors with `errorMessage`         |
| Page        | [book-table-page.tsx](../src/pages/book-table/book-table-page.tsx)            | Reads the URL and the session; exports `Component` for the lazy route |

The route is registered in [router.tsx](../src/app/router.tsx). Its tests are in [architecture-testing.md](architecture-testing.md).

A component of the design system has its own samples, by what it is:

| Kind                | Golden sample                                           | What to look for                                       |
| ------------------- | ------------------------------------------------------- | ------------------------------------------------------ |
| Atom                | [button.tsx](../src/shared/ui/atoms/button.tsx)         | Built on Base UI, its variants with `cva`, tokens only |
| Molecule            | [field.tsx](../src/shared/ui/molecules/field.tsx)       | Built from atoms and Base UI, plain props              |
| Piece with no logic | [error-text.tsx](../src/shared/ui/atoms/error-text.tsx) | Only an element and its look: no library behind it     |

## Hooks

A hook is a function a component calls to get something (see [React in a minute](context/for-backend-developers.md#react-in-a-minute)). There is no `hooks/` folder: a hook lives next to what it serves.

| The hook...                      | Lives in                     | Example                                                               |
| -------------------------------- | ---------------------------- | --------------------------------------------------------------------- |
| calls the API for a feature      | that feature's `api/`        | [use-book-table.ts](../src/features/book-table/api/use-book-table.ts) |
| is logic of one screen, no API   | that feature's `ui/`         | none yet                                                              |
| serves several features or pages | `shared/`, in its own folder | `useToken` in [token-store.ts](../src/shared/auth/token-store.ts)     |
| was generated by Orval           | `shared/api/generated/`      | never called from the UI: use the feature's hook                      |

A feature hook gives the UI only what it shows (`book`, `isPending`, `error`, `confirmation`) and maps the answer into the feature's `model/`.

## Talking to the API

```mermaid
sequenceDiagram
    participant U as Screen
    participant H as Feature hook
    participant G as Generated hook (Orval)
    participant C as httpClient
    participant A as API
    U->>H: book(request)
    H->>G: mutate({ restaurantId, data })
    G->>C: fetch(url, init)
    C->>A: /api/... with the bearer token
    A-->>C: 201, or Problem Details
    C-->>H: the response, or an ApiError
    H-->>U: confirmation, or error
```

- **One client, like one adapter.** Every generated call goes through [http-client.ts](../src/shared/api/http-client.ts): it adds the token, and turns any non-2xx answer into an `ApiError` with the `status` and `code` of the Problem Details ([problem.ts](../src/shared/api/problem.ts)).
- **Generated code is confined.** It lives in `src/shared/api/generated/`, is not committed and is rebuilt by `pnpm gen:api`. Only `shared/api` and the `api` folder of a feature import it. A paginated list also needs its entry in the `operations` of [orval.config.ts](../orval.config.ts), so Orval generates its infinite hook.
- **What to read in the generated code.** Nothing in it is reviewed, since it is not committed and `tsc` checks it. When you need to look: `models/` has the types, one short file each; `zod/` has the request schemas the forms use; `endpoints/*.ts` are the hooks, mostly shared helpers around a few lines per endpoint; `endpoints/*.msw.ts` are the mocks, whose random data the tests never use ([testing](architecture-testing.md#e2e-the-page-with-the-apis-contract-as-mock)).
- **A refused token ends the session.** On a 401 the client forgets the token. There is no refresh: the API has no login yet ([Who is signed in](#who-is-signed-in)).
- **The `/api` proxy.** The API has no CORS, so the browser calls `/api` on its own origin and Vite forwards it to `API_URL` (default `http://localhost:3000`), in `pnpm dev` and in `pnpm preview`. A deployment must do the same or set `VITE_API_BASE_URL`.

## Errors and languages

[ADR 0002](adrs/0002-error-messages-live-in-the-web.md) decides it. In code, a screen never builds a message: it calls [errorMessage](../src/shared/i18n/error-message.ts), which looks up the `code`, then the status, then a generic text, in the [English](../src/shared/i18n/locales/en.ts) and [Spanish](../src/shared/i18n/locales/es.ts) files.

Keys are flat (`error.code.reservation.no_table_available`), so an error `code` is one key. Typing comes from the English file: a Spanish file that misses a key fails the type check, and a unit test compares every language with English. ESLint also rejects a literal text in JSX, so no text skips the locale files.

## Dates and times

The API sends a reservation's `date` and `time` as the restaurant's own calendar day and clock ([API ADR 0003](../../api/docs/adrs/0003-dates-times-and-locales.md)). The web shows them as they are, written for the language by [format.ts](../src/shared/i18n/format.ts) (`June 15, 2030` or `15 de junio de 2030`, and the time on 24 hours), and never moves them to the browser's zone: a customer abroad still reads the hour at the restaurant.

## Routes and loading

- **The routes** are in [router.tsx](../src/app/router.tsx): the [home page](../src/pages/home/home-page.tsx) at `/`, with a link to book, and the page to book a table at `/restaurants/:restaurantId/book`. The header has the navigation.
- **The restaurant** is the seeded Casa Xantar (`VITE_DEFAULT_RESTAURANT_ID` changes it) until the web can list restaurants.
- **Pages load before they show.** Each route is lazy, so the router loads a page's code before it appears and a page needs no loading state of its own. A call in progress shows through the hook's `isPending`: the Book button is disabled meanwhile.
- **A path that does not exist** reaches [not-found-page.tsx](../src/pages/not-found/not-found-page.tsx), the `*` route, with a link home.
- **An error inside a route** is caught by [route-error.tsx](../src/app/route-error.tsx), which shows it with `errorMessage`.

## Who is signed in

The API has no login yet ([API ADR 0002](../../api/docs/adrs/0002-verify-tokens-no-user-management.md)), so the web holds a stand-in:

- `pnpm dev:setup` ([dev-setup.mjs](../scripts/dev-setup.mjs)) copies `.env.example` to the ignored `.env.local` the first time, and puts in it a token minted with the API's own script, never printing it. It is `.env.local` and not `.env` because Vite also reads `.env` in a build.
- The user's JWT lives in a [Zustand store](../src/shared/auth/token-store.ts), in memory only. It starts from `VITE_DEV_TOKEN`, which only `pnpm dev` reads. There is no box to paste it in: a screen that asks for a token would only be there until the login exists. When the API refuses it (a 401), the client forgets it and the page says the session is not valid: run `pnpm dev:setup` again.
- Every variable is read and validated in [env.ts](../src/shared/config/env.ts), the one place that touches `import.meta.env`; the list is in `.env.example`.
- [claims.ts](../src/shared/auth/claims.ts) reads the token to know who the user is. It does not verify it: the API does, on every call.

## Design system

The look of the web has its own living docs: **Storybook**, published at `/storybook` of the built app and run with `pnpm storybook`. It shows the tokens (colors, type, shape), the components and where each kind of component goes. Not copied here, so it cannot drift.

- **Tokens** are CSS variables in [theme.css](../src/shared/ui/theme.css) (the drawings' own shades in [illustration.css](../src/shared/ui/illustration.css)), next to the components, with a light and a dark value, named like [shadcn/ui](https://ui.shadcn.com) so its components work unedited.
- **Components** in `shared/ui/` are built on Base UI, most of them starting from shadcn's `base-nova` style ([components.json](../components.json)). Which one and why: [Design system](design-system.md#where-a-new-component-comes-from). Atoms never import molecules.
- **Everything goes through it.** A screen uses only these components and tokens: ESLint rejects a raw `<input>` or `<button>` outside the atoms.
- **Every story is a test:** it runs in a browser, with axe checking accessibility. [Testing](architecture-testing.md) has the detail.

> [!NOTE]
> **The design system is not a package of its own.** It lives in `shared/ui` inside the web, for convenience: there is one frontend, and a separate package would add a build and a version to maintain for nobody. What keeps the door open is that it imports only packages and itself, which dependency-cruiser checks (`design-system-knows-nothing-of-the-app`), and that its tokens sit in the same folder. Another frontend would need it moved out whole.

How we design, from a sketch to a component, is in [Design system](design-system.md). The rules are in [repo-web-ui](../../../.claude/rules/repo-web-ui.md).

## Keeping the architecture true

| What                                                                                                          | Checked by                                                              | Run with            |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------- |
| Layers, independent features and pages, confined generated client, atoms and molecules                        | [.dependency-cruiser.cjs](../.dependency-cruiser.cjs)                   | `pnpm lint:arch`    |
| Strict types, hooks rules, style                                                                              | `tsc` and ESLint                                                        | `pnpm lint`         |
| No `fetch` outside the client, no `../../` imports                                                            | ESLint                                                                  | `pnpm lint`         |
| No literal text in JSX                                                                                        | ESLint                                                                  | `pnpm lint`         |
| A page exports `Component`, a feature holds only `api/`, `model/` and `ui/`, a shared component has its story | [structure.fitness.unit.test.ts](../src/structure.fitness.unit.test.ts) | `pnpm arch:fitness` |
| The generated client matches the API's contract                                                               | `pnpm gen:api` runs before `lint` and `build`                           | `pnpm gen:api`      |

The rules behind these are in [repo-web-architecture](../../../.claude/rules/repo-web-architecture.md).
