# Xantar API

The reservations backend: NestJS, Postgres with Prisma, HTTP and MCP entry points over the same use cases.

> Status: "create reservation" works over HTTP and MCP, with auth. The other use cases come next.

## 🚀 Run it locally

Prerequisites are in the [root README](../../README.md#-quick-setup). Two commands from `apps/api` start the API on `localhost:3000`:

```bash
nvm use          # in every new terminal: the Node version of .nvmrc (the first time, `nvm install`)
pnpm dev:setup   # dev:services (Postgres in Docker) + dev:env (.env) + dev:db (migrations and seed)
pnpm dev
```

`dev:setup` is safe to rerun after every pull, and each of its three steps also runs alone. `dev:env` builds `.env` from `.env.example` plus your local `.env.overrides`. `pnpm build && pnpm start` runs the compiled build.

The API listens on port `3000` by default. Set `PORT` in `.env.overrides` to choose another port; the interactive API docs advertise the configured port.

From `apps/api`, book a table as Ana, the seeded customer (Casa Xantar opens Tuesday to Sunday, 13:00-16:00 and 20:30-23:30):

```bash
TOKEN=$(pnpm --silent dev:token)
curl -X POST localhost:3000/restaurants/01900000-0000-7000-8000-000000000001/reservations \
  -H "Authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"customerId":"01900000-0000-7000-8000-000000000101","partySize":2,"date":"2030-06-15","time":"21:00"}' \
  -w '\n'
```

Prefer a client? Use [Bruno](#-try-it-in-bruno), or import [openapi.yaml](openapi.yaml) into Postman with a `dev:token` as the bearer token.

🤖 Or let an AI book it: the MCP server lives at `/mcp`. Hook it to Claude Code with a token, then ask it for a table:

```bash
claude mcp add --transport http --header "Authorization: Bearer $(pnpm --silent dev:token)" xantar http://localhost:3000/mcp
```

### 🐶 Try it in Bruno

[bruno](bruno) holds a [Bruno](https://www.usebruno.com) collection linked to `openapi.yaml`.

1. `pnpm dev:bruno` copies it to `.tmp/bruno`, which git ignores, signed in as Ana with the same token as `dev:token`.
2. In Bruno, open `apps/api/.tmp/bruno` and pick the `local` environment.
3. To get the requests, open **OpenAPI** in the collection settings and import. Bruno checks `openapi.yaml` every 5 minutes and tells you when it changes, so you can sync it again.

> [!NOTE]
> Query params not sent? Uncheck one in **Params** and check it again.

**Everything you change there stays on your machine.** The API refuses tokens older than 8 hours: run `pnpm dev:bruno` again, which keeps your requests. To sign in as someone else, it takes the same options as `dev:token`: `pnpm dev:bruno --role staff`.

## 🛠️ Commands

The ones you use every day; the rest are in `package.json`.

```bash
pnpm lint                # formatting, ESLint, architecture rules, types and the OpenAPI file
pnpm test                # every test level (test:unit, test:integration, test:e2e)
pnpm arch:fitness        # the architecture rules and the fitness functions, in one go
pnpm dev:token           # a user JWT: --sub, --customer, --restaurant, --role
pnpm dev:bruno           # the Bruno collection in .tmp/bruno, with a fresh token: same options as dev:token
pnpm dev:new-endpoint    # what the xan-build-api-endpoint skill runs: --module, --name, --kind, --channels, and --list for a list
pnpm openapi:export      # regenerates openapi.yaml from the code (commit it)
pnpm db:migration:new    # a migration from schema changes, without applying it
pnpm db:reset            # drops everything, reapplies migrations and seeds
```

The Postgres/Prisma schema, migrations, seed and CLI config live in `infrastructure/postgres/`: how they fit together and how to change the schema are in [Persistence](docs/architecture-code.md#persistence).

## 📚 Documentation

Read in this order, after the [repo-wide docs](../../README.md#-documentation):

1. [Architecture: Code](docs/architecture-code.md): how the code is organized and how to write more of it.
2. [Architecture: Testing](docs/architecture-testing.md): what each test level proves and where those tests live.
3. [Modules](docs/context/modules.md): what each domain module owns and what it lets others do.
4. [ADRs](docs/adrs/index.md): the decisions behind all of the above.

AI rules for this app: the `repo-api-*` files in [.claude/rules](../../.claude/rules/index.md).
