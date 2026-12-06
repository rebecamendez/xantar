# Architecture: System

## The big picture

Xantar is one backend with several entry channels. Every channel is just another adapter over the same use cases, so adding WhatsApp or a voice agent later means adding an adapter, not new logic.

```mermaid
flowchart LR
    subgraph people [People]
        staff([Staff])
        manager([Manager])
        customer([Customer])
    end
    subgraph clients [Third-party clients]
        assistant[AI assistant]
        sa[Service account]
    end
    subgraph xantar [Xantar]
        web[Web app<br/>planned]:::planned
        api[API]
        db[(Database)]
    end
    staff -. works the floor .-> web
    manager -. manages shifts and tables .-> web
    customer -. books .-> web
    customer -- asks for a table --> assistant
    customer -- talks to --> sa
    web -. HTTP + JWT .-> api
    assistant -- MCP + JWT --> api
    sa -- HTTP or MCP + API key --> api
    api -- reads and writes --> db
    classDef planned stroke-dasharray: 5 5
```

The source of truth is [architecture-diagrams/xantar.c4](architecture-diagrams/xantar.c4), written in [LikeC4](https://likec4.dev): architecture as code. Each element and relation is defined once, and each view picks what to show, so a rename reaches every view at once. The diagram above copies its containers view, so GitHub shows it without tools.

[C4](https://c4model.com) has four levels, from the outside in, and the model draws the first three:

1. **System context:** who uses Xantar, directly or through third-party clients.
2. **Containers:** the API, its database and the planned web app.
3. **Components:** inside the API, its channels and modules.
4. **Code:** not drawn, since it would go stale with every change. [The API code architecture](../apps/api/docs/architecture-code.md) covers it with the layers and the golden sample.

Behavior is not a level: each use case shows its flow and checks in its own `*.use-case.md`, next to its code, such as [create reservation](../apps/api/src/modules/reservations/application/create-reservation/create-reservation.use-case.md).

To browse the views, with zoom and links between levels, run:

```bash
pnpm docs:diagrams
```

CI runs `pnpm docs:diagrams:check`, so a broken reference in the model fails the build. When the model has to change is in [repo-docs](../.claude/rules/repo-docs.md).

## Containers

| Container | Tech               | Status      |
| --------- | ------------------ | ----------- |
| API       | NestJS, TypeScript | in progress |
| Database  | Postgres, Prisma   | in progress |
| Web app   | React + Vite       | later       |

## Runtime

- **Local:** each app starts its own services with Docker Compose (`pnpm dev:setup` in its folder) and runs with `pnpm dev`.
- **CI:** GitHub Actions. Tests start their own Postgres with Testcontainers.
- **Production:** Google Cloud Run (planned, not wired yet).
