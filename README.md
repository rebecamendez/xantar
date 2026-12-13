# 🍽️ Xantar

A table reservations system for restaurants, built as a **golden sample of AI-native development**: high quality, in a pragmatic way.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/hearth-scene.png" />
    <img src="docs/assets/hearth-scene.gif" alt="A clay pot from Buño on the fire, with steam rising from it" width="360" />
  </picture>
</p>

> [!NOTE]
> **A learning side project, not a product.**

## 🍴 The product

_Xantar_ is Galician for "lunch". Several restaurants share one system:

- **Customers** check availability, book, change or cancel, from a web app or an AI assistant over MCP, the standard that lets an AI call an app's actions as tools.
- **Each restaurant** has its own tables, shifts, rules and time zone. Dates and time zones, the classic headaches of going international, are handled from the start.
- **Staff and managers** mark no-shows. Roles are per restaurant.

## 💡 The idea

- **Think a little first, then apply it every time.** The author's philosophy: rushing piles up technical debt, and later only new features look like progress, so improving the architecture or how we work is hard to justify. So, pragmatically, lay solid foundations at the start and apply them the same way afterwards.
- **Built for AI.** Rules, docs and automated checks an agent can trust, and [skills](.claude/skills) that take a ticket from idea to merged PR. The AI works and you decide at fixed points: [how we work](CONTRIBUTING.md#-how-we-work).
- **Cheap to write, costly to keep.** AI makes code, tests, ADRs and docs much cheaper to write, not to maintain: each is complexity the team carries and must earn its place. The costly part is keeping the product coherent as it grows, so each fact lives in one place.
- **Solid foundations, one shape.** The practical principles of DDD (a ubiquitous language, a domain kept apart), a hexagonal architecture enforced by checks, tests at every level and an ADR for every architecture decision. Every use case has the same shape, so reviews only look at business logic and boilerplate can be generated from templates. That makes this repo a reference to reuse.
- **Step by step.** The goal is a whole product, end to end, built piece by piece. The focus now is the backend: quality, deployment and observability. The web app follows good practices but gets less attention.

## 🧩 Parts of the system

| Part        | Folder                         | What it is                                                                                                            |
| ----------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| **API**     | [apps/api](apps/api/README.md) | NestJS backend with HTTP and MCP entry points                                                                         |
| **Web app** | [apps/web](apps/web/README.md) | React + Vite frontend, to book a table, with its [brand guidelines and design system](apps/web/docs/design-system.md) |

## 🚀 Quick setup

You need **Node 26**, **pnpm 12** and **Docker**. On Windows, use Docker Desktop with WSL integration and work inside WSL.

```bash
nvm install      # first time only: installs the Node version of .nvmrc
nvm use          # every new terminal: switches to it
pnpm install

# 1. The API, in its own terminal: the web needs it running
cd apps/api
pnpm dev:setup   # Postgres, .env, migrations and seed
pnpm dev

# 2. The web, in another terminal
cd apps/web
pnpm dev:setup   # a dev token in .env.local, minted by the API
pnpm dev
```

`curl localhost:3000/health` answers `{"status":"ok"}`, and the interactive API docs are at `localhost:3000/docs`. The web app is on `localhost:5173`. Each app runs its own commands from its folder: see the [API](apps/api/README.md) and [web](apps/web/README.md) READMEs.

## 📖 Read in this order

1. [The domain](docs/context/domain.md): the business, its glossary (the ubiquitous language) and rules. **Start here.**
2. [The system](docs/architecture-system.md): how the parts fit together, as a C4 diagram.
3. [The rules](.claude/rules/index.md) and [how to contribute](CONTRIBUTING.md): what Claude and you must follow, the checks before pushing, and how the work is tracked on the public board.
4. [Repo-wide decisions (ADRs)](docs/adrs/index.md): each with its trade-offs.
5. **The docs of the part you work on**, inside its folder. Start at its README, which leads to the rest: [API](apps/api/README.md) or [Web app](apps/web/README.md).

New to the team? [docs/onboarding.md](docs/onboarding.md) says who to ask. Every doc: [docs/index.md](docs/index.md).

## ☁️ Deployment

Planned: Google Cloud Run, from `main`. Not wired yet: CI only checks and tests.

## 🔒 Security

Found a vulnerability? Report it privately, as [SECURITY.md](SECURITY.md) says, never in an issue.

## 📄 License

[MIT](LICENSE)
