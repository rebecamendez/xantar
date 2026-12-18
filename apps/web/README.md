# Xantar Web

The customer web app: React + Vite. It is the end-to-end way to try the product, and the API stays the focus.

## 🚀 Run it locally

Prerequisites are in the [root README](../../README.md#-quick-setup). The web needs the API running, so you open two terminals:

**1. The API**, first, in its own terminal: follow its [README](../api/README.md#-run-it-locally). Every call from the web fails until it is up.

**2. The web** (in another terminal).

```bash
cd apps/web
nvm use
pnpm install     # also generates the API client from apps/api/openapi.yaml
pnpm dev:setup   # a dev token in .env.local, minted by the API (valid 7 days)
pnpm dev         # http://localhost:5173
```

> [!WARNING]
> **There is no login yet.** The web gets its session token from `.env.local`, which `pnpm dev:setup` writes. The API signs the token, so its own setup must be done once. Without a token, or when it expires after 7 days, a call fails with "session is not valid": run `dev:setup` again.

The browser talks to `/api` and Vite forwards it to `http://localhost:3000`; set `API_URL` to point elsewhere.

## 🛠️ Commands

`pnpm dev:setup` and `pnpm dev` are in [Run it locally](#-run-it-locally). The rest:

```bash
pnpm lint                 # formatting, ESLint, architecture rules and types

pnpm test                 # unit, component and e2e, in that order
pnpm test:unit            # logic, in milliseconds
pnpm test:component       # the stories, in Chromium
pnpm test:e2e             # the pages, in Chromium, with the network mocked
pnpm test:system          # the built web against the real API (API and Postgres up; not part of pnpm test)

pnpm test:e2e home.e2e    # only the files whose path matches (here, home.e2e.test.ts)
pnpm test:e2e --ui        # debug: a window to run, replay and inspect each step
EVIDENCE=1 pnpm test:e2e  # 🎬 records video, screenshot and trace of every test, to attach to a ticket

pnpm storybook            # the design system, on localhost:6006 (alias: pnpm ds)
pnpm build                # production build and Storybook, in dist/
pnpm gen:api              # regenerates the API client from the OpenAPI file
pnpm arch:fitness         # architecture rules and fitness functions, in one go
pnpm readme:illustration  # redraws the README's hearth scene from its story (Storybook running, ffmpeg)
```

> [!NOTE]
> **On Windows with WSL (or a bare Linux), run this once before the tests.** `pnpm install` downloads Chromium, but not the system libraries it needs, and without them every browser test fails with `libnspr4.so: cannot open shared object file`. The whole command is the line below, not a part of the install: it asks for your password itself, so do not put `sudo` in front.
>
> ```bash
> pnpm exec playwright install-deps chromium
> ```

## 📚 Documentation

Read in this order, after the [repo-wide docs](../../README.md#-documentation):

1. [For backend developers](docs/context/for-backend-developers.md): the web's pieces compared with the API's. Skip it if you know React.
2. [Architecture: Code](docs/architecture-code.md): how the code is organized and how to write more of it.
3. [Architecture: Testing](docs/architecture-testing.md): what each test level proves and where those tests live.
4. [Design system](docs/design-system.md): how we design, and where the design lives (Storybook is the source of truth).
5. [ADRs](docs/adrs/index.md): the decisions behind all of the above.

- Storybook: [localhost:6006](http://localhost:6006) with `pnpm storybook` (`pnpm ds`), and at `/storybook` of the built app.
- AI rules for this app: the `repo-web-*` files in [.claude/rules](../../.claude/rules/index.md).
