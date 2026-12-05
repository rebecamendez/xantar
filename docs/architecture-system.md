# Architecture: System

## The big picture

Xantar is one backend with several entry channels. Every channel is just another adapter over the same use cases, so adding WhatsApp or a voice agent later means adding an adapter, not new logic.

```mermaid
flowchart LR
    customer([Customer / Staff / Manager]) -- HTTPS + JWT --> api
    agent([MCP client / voice agent]) -- MCP + API key --> api
    api[Xantar API<br/>NestJS] --> db[(Postgres)]
    web[Web app<br/>React + Vite<br/>later]:::later -. Orval client .-> api
    api -. domain events, later .-> pubsub[Pub/Sub → BigQuery]:::later
    classDef later stroke-dasharray: 5 5
```

The source of truth for this view is the LikeC4 model in [architecture-diagrams/xantar.c4](architecture-diagrams/xantar.c4). Preview it with:

```bash
npx likec4 start docs/architecture-diagrams
```

## Containers

| Container | Tech                       | Status      |
| --------- | -------------------------- | ----------- |
| API       | NestJS 12, TypeScript 6    | in progress |
| Database  | Postgres 18, Prisma 7      | in progress |
| Web app   | React + Vite, Orval client | later       |
| Analytics | Pub/Sub → BigQuery         | later       |

## Runtime

- **Local:** each app starts its own services with Docker Compose (`pnpm dev:setup` in its folder) and runs with `pnpm dev`.
- **CI:** GitHub Actions. Tests start their own Postgres with Testcontainers.
- **Production:** Google Cloud Run (planned, not wired yet).
