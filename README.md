# 🍽️ Xantar

> [!NOTE]
> **A learning side project, not a product.** Xantar is a golden sample: a small app built with DDD and hexagonal architecture to explore how AI can develop software with the highest possible quality, guided by a harness of rules, docs and automated checks.

_Xantar_ is Galician for "lunch, the main meal of the day". It is a restaurant reservations system:

- Guests check availability, book a table, and change or cancel it.
- Staff mark no-shows.

Guests can book through any channel:

- a web app;
- an AI assistant over MCP;
- later, chat apps or a phone voice agent.

It has a second, more important purpose: it is the **reference project for a future tool that generates boilerplate deterministically from templates**. Every use case, controller, MCP tool and repository has exactly the same shape, so code reviews only need to look at business logic.

## 🧩 Parts of the system

| Part           | Folder                         | What it is                                    |
| -------------- | ------------------------------ | --------------------------------------------- |
| **API**        | [apps/api](apps/api/README.md) | NestJS backend with HTTP and MCP entry points |
| **Web app**    | [apps/web](apps/web/README.md) | React + Vite frontend, not started            |
| **API client** | `packages/api-client`          | Client generated with Orval, later            |

## 🚀 Quick setup

You need **Node 26**, **pnpm 12** and **Docker**. On Windows, use Docker Desktop with WSL integration and work inside WSL.

```bash
nvm use          # Node version from .nvmrc
pnpm install
cd apps/api
pnpm dev:setup   # Postgres, .env, migrations and seed
pnpm dev
```

Each app has its own commands, run from its folder; the root only holds repo-wide formatting and checks. The rest of the API's commands are in the [API README](apps/api/README.md).

`curl localhost:3000/health` answers `{"status":"ok"}`, and the interactive API docs are at `localhost:3000/docs`.

## 📖 Read in this order

1. [The domain](docs/context/domain.md): the business in its own words, glossary and rules. **Start here.**
2. [The system](docs/architecture-system.md): the parts, how they fit together and their status.
3. [The API modules](apps/api/docs/context/modules.md): what each module owns, its use cases and how they connect.
4. [The API code](apps/api/docs/architecture-code.md): layers, modules, auth, errors and the golden sample "create reservation", which every use case copies.
5. [The API tests](apps/api/docs/architecture-testing.md): what each level proves and where it lives.
6. [The rules](.claude/rules/index.md): what Claude and you must follow, by file.
7. Decisions: [repo-wide ADRs](docs/adrs/index.md) and [API ADRs](apps/api/docs/adrs/index.md).
8. [How to contribute](CONTRIBUTING.md): the flow, the checks to run before pushing, and pinned dependencies.

New to the team? [docs/onboarding.md](docs/onboarding.md) says who to ask. Every doc: [docs/index.md](docs/index.md).

## ☁️ Deployment

Planned: Google Cloud Run, from `main`. Not wired yet: CI only checks and tests.

## 📄 License

[MIT](LICENSE)
