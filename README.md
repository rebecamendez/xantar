# 🍽️ Xantar

> [!NOTE]
> **A learning side project, not a product.** Xantar is a golden sample: a small app built with DDD and hexagonal architecture to explore how AI can develop software with the highest possible quality, guided by a harness of rules, docs and automated checks.
>
> The focus is the quality of the backend. The web app only exists to try the product end to end, so it gets little attention.

_Xantar_ is Galician for "lunch, the main meal of the day". It is a restaurant reservations system:

- Guests check availability, book a table, and change or cancel it, from a web app or an AI assistant over MCP (later, chat apps or a phone voice agent).
- Staff mark no-shows.

Its more important purpose: it is the **reference project for a future tool that generates boilerplate deterministically from templates**. Every use case, controller, MCP tool and repository has the same shape, so reviews only look at business logic.

## 🧩 Parts of the system

| Part        | Folder                         | What it is                                    |
| ----------- | ------------------------------ | --------------------------------------------- |
| **API**     | [apps/api](apps/api/README.md) | NestJS backend with HTTP and MCP entry points |
| **Web app** | [apps/web](apps/web/README.md) | React + Vite frontend, not started            |

## 🚀 Quick setup

You need **Node 26**, **pnpm 12** and **Docker**. On Windows, use Docker Desktop with WSL integration and work inside WSL.

```bash
nvm use          # Node version from .nvmrc
pnpm install

# API
cd apps/api
pnpm dev:setup   # Postgres, .env, migrations and seed
pnpm dev
```

`curl localhost:3000/health` answers `{"status":"ok"}`, and the interactive API docs are at `localhost:3000/docs`. Each app runs its own commands from its folder: the API's are in its [README](apps/api/README.md).

## 📖 Read in this order

1. [The domain](docs/context/domain.md): the business, its glossary and rules. **Start here.**
2. [The system](docs/architecture-system.md): how the parts fit together.
3. [The rules](.claude/rules/index.md) and [how to contribute](CONTRIBUTING.md): what Claude and you must follow, the checks before pushing, and how the work is tracked on the public board.
4. [Repo-wide decisions (ADRs)](docs/adrs/index.md).
5. The docs of the part you work on. For the API: [modules](apps/api/docs/context/modules.md), [code architecture](apps/api/docs/architecture-code.md), [testing architecture](apps/api/docs/architecture-testing.md) and [decisions (ADRs)](apps/api/docs/adrs/index.md).

New to the team? [docs/onboarding.md](docs/onboarding.md) says who to ask. Every doc: [docs/index.md](docs/index.md).

## ☁️ Deployment

Planned: Google Cloud Run, from `main`. Not wired yet: CI only checks and tests.

## 📄 License

[MIT](LICENSE)
