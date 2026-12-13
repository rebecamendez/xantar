# For backend developers

How to read the web if you know the API better than React. It explains the words, not the rules: the rules are in [Architecture: Code](../architecture-code.md).

## Coming from the backend

If you know the API's layers, the web has the same idea with other names. It is an analogy, not a one-to-one match: the web is thinner, because the business rules stay in the API.

| In the API                                   | In the web                                           | What they share                                                             |
| -------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------- |
| Interfaces: controllers and MCP tools        | `app/` and `pages/`                                  | The entry point: receives a request (here, a URL), calls what does the work |
| A module (`modules/reservations`)            | A feature (`features/book-table`)                    | One folder per business capability, and it never imports another one        |
| Application: the use case                    | The feature's hook (`api/use-book-table.ts`)         | Takes the intent ("book") and talks to the outside; it decides nothing      |
| Domain: entities and ports                   | The feature's `model/`                               | Plain types with no framework, much thinner here                            |
| Infrastructure: adapters, Prisma             | `shared/api/`: the HTTP client and the generated one | The only code that talks to the outside, here over HTTP                     |
| `shared/`                                    | `shared/`                                            | No business, and everyone may import it                                     |
| Nest's dependency injection and mocked ports | Plain imports, and MSW mocking the network           | React has no injection: a file imports what it uses                         |

The dependency rule is the same too: it is checked by dependency-cruiser, and breaking it fails `pnpm lint`.

## React in a minute

Just the words this doc uses:

- **Component:** a function that returns what to show, written in JSX (HTML inside TypeScript). `BookTableForm` is one.
- **Props:** the arguments of a component. **State:** a value it remembers. When state changes, React calls the function again and updates the screen. That is a **render**.
- **Hook:** a function whose name starts with `use` that a component calls to get something: state, the token, an answer from the API. `useBookTable` is ours. A hook may only be called while a component renders, never inside an `if` or a callback.
- **Query and mutation** (TanStack Query): a query reads from the API and the library keeps the answer, with its loading and error flags; a mutation writes (creating a reservation is one).
- **Form:** React Hook Form holds the fields, and Zod checks them with the schema the API contract gives.
- **React Compiler:** it caches work between renders by itself, so we never write `useMemo` or `useCallback`.

## Where to go next

1. Read the [golden sample](../architecture-code.md#golden-sample-book-a-table), from the page down to the hook.
2. Run `pnpm dev` and `pnpm storybook` in `apps/web` and book a table.
3. Read [how the tests are organized](../architecture-testing.md): it follows the same levels as the API's.
