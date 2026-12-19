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

| Part        | Folder                         | What it is                                                                                                           |
| ----------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| **API**     | [apps/api](apps/api/README.md) | NestJS backend with HTTP and MCP entry points                                                                        |
| **Web app** | [apps/web](apps/web/README.md) | React + Vite frontend, to book a table, with its [visual identity and design system](apps/web/docs/design-system.md) |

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

## 🤖 AI workflow

The AI does the work and you decide at fixed points, from the idea to the merged PR. The phases and when you decide are in [how we work](CONTRIBUTING.md#-flow-from-the-idea-to-production). **Start with `xan-workflow`, always:** it looks at where the work is and sends you to the right skill, or runs it all in `auto` up to a PR that is ready (never the merge). One skill per step:

| Skill                                                                    | For                                                      |
| ------------------------------------------------------------------------ | -------------------------------------------------------- |
| [xan-workflow](.claude/skills/xan-workflow/SKILL.md)                     | **Start here:** says which step comes next and runs it   |
| [xan-add-idea](.claude/skills/xan-add-idea/SKILL.md)                     | Park something to look into later                        |
| [xan-create-ticket](.claude/skills/xan-create-ticket/SKILL.md)           | Turn an idea or a bug into a ticket                      |
| [xan-build-api-endpoint](.claude/skills/xan-build-api-endpoint/SKILL.md) | Build an API endpoint, its tests and docs                |
| [xan-build-web-ui](.claude/skills/xan-build-web-ui/SKILL.md)             | Build a screen or component of the web, with its stories |
| [xan-review](.claude/skills/xan-review/SKILL.md)                         | Review the change against our rules and ADRs             |
| [xan-create-pr](.claude/skills/xan-create-pr/SKILL.md)                   | Open the PR from the repo's template                     |
| [xan-follow-pr](.claude/skills/xan-follow-pr/SKILL.md)                   | Prove the PR and take it to the merge                    |

## 📚 Documentation

Docs are layered: **repo-wide** at the root, **app-specific** inside each app (`apps/api`, `apps/web`). Each fact lives in one place; the rest link to it.

### Read in this order

1. [The domain](docs/context/domain.md): the business, its glossary (the ubiquitous language) and rules. **Start here.**
2. [The system](docs/architecture-system.md): how the parts fit together, as a C4 diagram.
3. [The rules](.claude/rules/index.md) and [how to contribute](CONTRIBUTING.md): what Claude and you must follow, the checks before pushing, and how the work is tracked on the public board.
4. [Repo-wide decisions (ADRs)](docs/adrs/index.md): each with its trade-offs.
5. **The part you work on**: [API](apps/api/README.md#-documentation) or [Web app](apps/web/README.md#-documentation) (each README is the source of truth for its app docs).

### Where each doc goes

What belongs in each kind of doc is defined by the [repo-docs rule](.claude/rules/repo-docs.md). App-specific docs are listed in each app's README (single source).

<pre>
.
├── <a href="README.md">README.md</a>                              # front door: what it is, setup, where to read next
├── <a href="AGENTS.md">AGENTS.md</a>                              # agent entry point
├── <a href="CONTRIBUTING.md">CONTRIBUTING.md</a>                        # how we work and make a change
├── <a href="SECURITY.md">SECURITY.md</a>                            # how to report vulnerabilities
├── <a href=".claude/rules/index.md">.claude/rules/</a>                         # rules to follow when writing (index at the root)
├── docs/
│   ├── context/
│   │   └── <a href="docs/context/domain.md">domain.md</a>                      # business: actors, glossary, rules
│   ├── <a href="docs/architecture-system.md">architecture-system.md</a>             # system view (C4)
│   ├── <a href="docs/architecture-diagrams/">architecture-diagrams/</a>             # C4 model source (LikeC4)
│   ├── <a href="docs/adrs/index.md">adrs/</a>                              # repo-wide architecture decisions
│   └── <a href="docs/assets/">assets/</a>                            # images used by docs
└── apps/
    ├── api/
    │   ├── <a href="apps/api/README.md">README.md</a>                      # API front door + its docs: <a href="apps/api/README.md#-documentation">Documentation</a>
    │   ├── <a href="apps/api/AGENTS.md">AGENTS.md</a>                      # API agent entry point
    │   └── docs/                          # API docs (architecture, testing, context, adrs)
    └── web/
        ├── <a href="apps/web/README.md">README.md</a>                      # web front door + its docs: <a href="apps/web/README.md#-documentation">Documentation</a>
        ├── <a href="apps/web/AGENTS.md">AGENTS.md</a>                      # web agent entry point
        └── docs/                          # web docs (architecture, testing, context, adrs)
</pre>

New to the team? Read this README, then the docs in order above, then follow one "create reservation" request through the API. For anything else, ask Rebeca, the project owner.

## ☁️ Deployment

Planned: Google Cloud Run, from `main`. Not wired yet: CI only checks and tests.

## 🔒 Security

Found a vulnerability? Report it privately, as [SECURITY.md](SECURITY.md) says, never in an issue.

## 📄 License

[MIT](LICENSE)
