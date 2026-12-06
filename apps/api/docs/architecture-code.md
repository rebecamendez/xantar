# Architecture: Code

How the API code is organized. It follows hexagonal architecture (ports and adapters) with the four layers of DDD, as a modular monolith: each module owns its data and talks to the others only through their use cases. Below: the layers, how a request goes through them, and which file to copy for each kind; "create reservation" is the example used throughout.

## The big picture

```mermaid
flowchart LR
    guest([Guest app])
    staff([Staff app])
    voice([Voice agent])

    subgraph interfaces ["interfaces (channels)"]
        direction TB
        http[HTTP controllers]
        mcp[MCP tools]
    end

    guest & staff --> http
    voice --> mcp

    subgraph module ["a module (e.g. reservations)"]
        app["application (use cases)"]
        domain["domain (entities, policies, ports)"]
        infra["infrastructure (repositories, adapters)"]
    end

    interfaces --> app --> domain
    infra -. implements the ports .-> domain
    infra --> db[(Postgres)]
    infra --> other[use cases of other modules]
```

| Layer              | What lives here                                              | Knows about                     |
| ------------------ | ------------------------------------------------------------ | ------------------------------- |
| **interfaces**     | Controllers, MCP tools, auth: translate input into a command | application                     |
| **application**    | One use case per folder: load, apply the rules, save, answer | domain                          |
| **domain**         | Entities, value objects, policies, errors, ports             | nothing: no Nest, no Prisma     |
| **infrastructure** | Repositories and adapters that implement the ports           | domain, Prisma, other use cases |

dependency-cruiser enforces these arrows in `pnpm lint`; the full rules are in [repo-api-architecture.md](../../../.claude/rules/repo-api-architecture.md).

```
apps/api/src/
├── interfaces/
│   ├── http/            endpoints/<resource>/ (controller, dtos/, e2e tests), errors/, responses/, openapi/
│   ├── mcp/             tools/<resource>/ (tool class, dtos/, e2e tests), errors/
│   └── auth/            authentication/ (who is calling), authorization/ (role checks)
├── modules/
│   ├── reservations/    domain/ (policies/, ports/, value-objects/), application/<use-case>/, infrastructure/(postgres/)
│   ├── restaurants/
│   └── customers/
├── shared/              base errors, clock, id generator, local date and time, config, Prisma
└── main.ts
```

### Why it is shaped like this

- **`interfaces` sits on top, not inside each module.** HTTP resources and MCP tool sets do not map one to one onto modules, and channels get added often.
- **HTTP and MCP are not `infrastructure`.** They are inbound adapters; `infrastructure` holds the outbound ones. Keeping directions apart lets every channel call the same use cases. [DDDSample Core](https://github.com/citerus/dddsample-core), from Eric Evans' company, also keeps an `interfaces` layer.
- **Auth lives in `interfaces/auth/`, not `shared/`.** Modules may import `shared/` but never `interfaces/`, so a use case can never touch tokens or roles: it only sees the `Actor` that `toActor()` builds.

## Golden samples, layer by layer

To add a use case, copy the file of the same kind and change only names and business logic. The layers go from the entry point inward, in the order a request goes through them. Each file's test sits next to it; which level proves what is in [architecture-testing.md](architecture-testing.md).

The reference slice is booking a table. This is how a request goes through it, with the real names:

```mermaid
sequenceDiagram
    participant C as ReservationsController
    participant U as CreateReservationUseCase
    participant P as Policies
    participant R as Ports (repositories, catalog)
    C->>C: validate the DTO, toActor(), build the command
    C->>U: execute(command)
    U->>R: findBookableRestaurant, findNoShowCount, findActiveOverlapping
    U->>P: assertBookableTime, assertWithinOpenShift, chooseTable...
    U->>R: save(reservation)
    U-->>C: result
    C->>C: toResponse(result)
```

If a policy refuses, it throws a domain error and the channel turns it into a response (see [Errors](#errors)).

### Interfaces: the entry point

Validate input → build the command → call the use case → map the response. No business logic.

| Kind              | Golden sample                                                                                                       | What to look for                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Controller        | [reservations.controller.ts](../src/interfaces/http/endpoints/reservations/reservations.controller.ts)              | `@Can`, `@ApiSuccessResponse`, `@ApiProblemResponses`, `toActor()`, `toResponse()` |
| Request DTO       | [create-reservation.request.ts](../src/interfaces/http/endpoints/reservations/dtos/create-reservation.request.ts)   | A Zod schema with `.meta()`: validation and the OpenAPI spec                       |
| Response DTO      | [create-reservation.response.ts](../src/interfaces/http/endpoints/reservations/dtos/create-reservation.response.ts) | The response schema and its `toResponse()` mapping                                 |
| Policy for `@Can` | [restaurant-access.policy.ts](../src/interfaces/auth/authorization/restaurant-access.policy.ts)                     | Role checks only; data checks are domain policies                                  |
| MCP tool          | [reservations.tool.ts](../src/interfaces/mcp/tools/reservations/reservations.tool.ts)                               | `description`, `annotations`, `@Can`                                               |
| MCP request DTO   | [create-reservation.request.ts](../src/interfaces/mcp/tools/reservations/dtos/create-reservation.request.ts)        | A Zod schema with `.describe()` on every field                                     |
| MCP response DTO  | [create-reservation.response.ts](../src/interfaces/mcp/tools/reservations/dtos/create-reservation.response.ts)      | The output schema and its `toResponse()` mapping                                   |
| MCP tool errors   | [tool-error.filter.ts](../src/interfaces/mcp/errors/tool-error.filter.ts)                                           | Same `code` as HTTP, as a result with `isError`                                    |

### Application: one folder per use case

The input, the use case, its acceptance criteria and its doc. A use case orchestrates: load → policies → save → result, with no `if` that is a business rule.

| Kind             | Golden sample                                                                                                               | What to look for                                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Use case         | [create-reservation.use-case.ts](../src/modules/reservations/application/create-reservation/create-reservation.use-case.ts) | Orchestration only; its acceptance criteria sit next to it in `.use-case.unit.test.ts`                                                            |
| Command + result | [create-reservation.command.ts](../src/modules/reservations/application/create-reservation/create-reservation.command.ts)   | Plain types; `actor` first; result uses `Temporal`, not strings                                                                                   |
| Use case doc     | [create-reservation.use-case.md](../src/modules/reservations/application/create-reservation/create-reservation.use-case.md) | Who, entry points, what it changes, a sequence diagram of its port calls, the checks in order with their `code`, status and where each is checked |
| Query + result   | [get-restaurant.query.ts](../src/modules/restaurants/application/get-restaurant/get-restaurant.query.ts)                    | Same shape, for reads                                                                                                                             |

### Domain: the business rules

Entities, value objects, policies, errors and ports. Pure TypeScript: no Nest, no Prisma.

| Kind              | Golden sample                                                                                             | What to look for                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Aggregate         | [reservation.ts](../src/modules/reservations/domain/reservation.ts)                                       | `public readonly` fields, private constructor, `create()` for new, `restore()` for stored |
| Value object      | [time-slot.ts](../src/modules/reservations/domain/value-objects/time-slot.ts)                             | Private constructor, static factory, immutable                                            |
| Policy            | [table-assignment.policy.ts](../src/modules/reservations/domain/policies/table-assignment.policy.ts)      | Pure function, `assert…` or `choose…`                                                     |
| Domain errors     | [reservation.errors.ts](../src/modules/reservations/domain/reservation.errors.ts)                         | One class per failure: `kind` + stable `code`                                             |
| Repository port   | [reservation-repository.port.ts](../src/modules/reservations/domain/ports/reservation-repository.port.ts) | Abstract class; the contract in its doc comment                                           |
| Cross-module port | [restaurant-catalog.port.ts](../src/modules/reservations/domain/ports/restaurant-catalog.port.ts)         | In the consumer's words (`BookableRestaurant`)                                            |
| Local date & time | [local-date-time.ts](../src/shared/domain/local-date-time.ts)                                             | Formats and the only local-to-instant conversions                                         |

### Infrastructure: how the ports are met

Outbound adapters only. Postgres repositories live in `infrastructure/postgres/`.

| Kind        | Golden sample                                                                                                            | What to look for                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Repository  | [prisma-reservation.repository.ts](../src/modules/reservations/infrastructure/postgres/prisma-reservation.repository.ts) | Private `toDomain` and `toPersistence`; translates DB errors into domain errors                                   |
| Adapter     | [restaurant-catalog.adapter.ts](../src/modules/reservations/infrastructure/restaurant-catalog.adapter.ts)                | An anti-corruption layer: calls the other module's use case and translates its result into this module's language |
| Nest module | [reservations.module.ts](../src/modules/reservations/reservations.module.ts)                                             | Binds ports to implementations; exports only use cases                                                            |

## Persistence

Postgres 18 through Prisma 7. Each module owns its tables, and the database refuses any row the domain could not load.

```mermaid
erDiagram
    restaurants ||--o{ shifts : "opens in"
    restaurants ||--o{ tables : has
    restaurants ||..o{ reservations : "restaurant_id"
    tables ||..o{ reservations : "table_id"
    customers ||..o{ reservations : "customer_id"

    restaurants {
        uuid id
        text time_zone
        int reservation_duration_minutes
        int slot_interval_minutes
    }
    shifts {
        uuid id
        int weekday
        varchar opens_at
        varchar closes_at
    }
    tables {
        uuid id
        text code
        int capacity
        table_zone zone
    }
    customers {
        uuid id
        text user_id
        text name
        text phone
        int no_show_count
    }
    reservations {
        uuid id
        int party_size
        timestamptz starts_at
        timestamptz ends_at
        reservation_status status
    }
```

Solid lines are foreign keys inside one module, `restaurants`. Dashed lines are ids from another module: plain columns, never relations, so a module can move to its own database without untangling the others. A module never queries another module's tables: it asks through a port, as in the module boundaries above.

- **Where it lives:** `infrastructure/postgres/`: one `.prisma` file per module in `schema/`, the migrations, the seed and the Prisma config.
- **What Prisma cannot model** is hand-written SQL at the end of a migration: the `reservations_no_overlap` exclusion constraint, which keeps two bookings off one table under concurrent requests, and a `CHECK` for each invariant a column type cannot hold (`party_size > 0`, `closes_at > opens_at`).
- **Not checked yet:** `time_zone` is free text; an invalid zone fails only when it is used.
- **From a row to the domain:** `toDomain` rebuilds the aggregate with `restore`, which checks invariants but not the rules for new bookings, so a row stored under an older rule still loads. `toPersistence` writes every column, as a value or `null`.

To change the schema:

1. Edit the module's `.prisma` file.
2. `pnpm db:migration:new` creates the migration without applying it.
3. Add the SQL Prisma cannot write: constraints, and the conversion of existing rows when the change narrows what the domain accepts.
4. `pnpm db:reset` applies everything locally; the repository integration tests run every migration on a fresh container.

The rules are in [repo-api-persistence](../../../.claude/rules/repo-api-persistence.md).

## Errors

Domain errors are typed, and each channel translates them: HTTP into `application/problem+json` (RFC 9457), MCP into a tool result with `isError`. Each error's `kind` sets the status:

| Domain error `kind` | HTTP status | Example code                       |
| ------------------- | ----------- | ---------------------------------- |
| `not_found`         | 404         | `reservation.restaurant_not_found` |
| `forbidden`         | 403         | `reservation.not_yours`            |
| `rule_violation`    | 422         | `reservation.outside_open_shift`   |
| `conflict`          | 409         | `reservation.no_table_available`   |

Every refusal carries a stable `code`, and `type` is `urn:xantar:problem:<code>`. Clients branch on `code`, never on `detail`. Auth refusals use our own codes, `auth.unauthenticated` (401) and `auth.forbidden` (403), set in `ProblemDetailsFilter`, and in `ToolErrorFilter` over MCP. A tool error is a JSON text `{ code, message }`, so the model reads why and can tell the guest; invalid input is refused by the SDK before the tool runs. Validation errors (400) list the problems in `errors`.

**What an error never reveals:**

- **Unexpected errors** (a bug, the database down) answer a bare `500` with no message and no stack. `ProblemDetailsFilter` logs the real error on the server, and [problem-details.e2e.test.ts](../src/interfaces/http/errors/problem-details.e2e.test.ts) proves it with the database down. Over MCP, `ToolErrorFilter` does the same with a bare `Internal server error`, proven by [tool-error.e2e.test.ts](../src/interfaces/mcp/errors/tool-error.e2e.test.ts).
- **Fields a response does not declare** never leave: every HTTP response goes through its schema before it is sent, which drops extra fields and turns a mismatch into a bare `500`. Over MCP the SDK validates the output but sends it as it is, so MCP response schemas are `z.strictObject`: an extra field fails the call instead of leaving. `RESPONSE_VALIDATION_ENABLED=false` turns it off for HTTP, only to rule it out when debugging.
- **`detail`** is for developers and only repeats what the caller sent or public settings (`Reservations start every 15 minutes`). Never another customer's data, internal ids, SQL or stack traces.
- **Checks run in an order that leaks nothing:** the role check before the use case, and ownership (`assertMayActFor`) before any data is loaded, so a customer cannot even learn whether another customer exists.

## Authentication and authorization

Two kinds of callers use the API: people (guests, staff, managers) with a JWT from the identity provider, and service accounts (a voice agent, an MCP client) with an API key. We only verify credentials; issuing them is not our job ([ADR 0002](adrs/0002-verify-tokens-no-user-management.md)).

Every request answers two questions, in this order:

```mermaid
flowchart LR
    req([request])
    subgraph authn [Authentication: who are you?]
        who{"JWT or API key?"}
    end
    subgraph authz [Authorization: may you do this?]
        direction LR
        can{"① Role check<br/>@Can"}
        data{"② Data check<br/>domain policy"}
    end
    req --> who
    who -- none recognized --> e401[401]
    who -- Principal --> can
    can -- no, or no @Can --> e403[403 auth.forbidden]
    can --> data
    data -- no --> e403b[403 reservation.not_yours]
    data --> uc([use case])
```

- **Authentication: who are you?** A global guard: the controller's (or tool's) providers try the credential. `JwtUserProvider` reads a user JWT and `ServiceAccountKeyProvider` an API key (`xan_<id>_<secret>`); each builds a `Principal`. If none recognizes it: 401.
- **Authorization: may you do this?** Two steps, and either can answer 403:
  1. **Role check**, a global guard: `@Can(RestaurantAccessPolicy, 'book', ...)` runs before the handler and sees only route params (or a tool's input), so it can only check roles ("are you staff here?").
  2. **Data check**, in the domain: `toActor(principal)` gives the use case an `Actor`, and a policy such as `assertMayActFor` decides with the data ("is this reservation yours?"). The domain never sees tokens or roles.

Both guards deny by default: a forgotten `@Can` closes an endpoint instead of opening it.

| Where                 | Authentication                                             | Authorization                                                                  |
| --------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Global (`AuthModule`) | Every route needs a caller; both providers accepted        | Every route needs a `@Can`                                                     |
| Controller/tool class | `@Authenticate({ providers: [...] })`, or `@Public()`      | A class `@Can` applies to every handler                                        |
| Endpoint (method)     | `@Authenticate(...)` merges over the class, field by field | Method `@Can`s add to the class ones; `@Public()` or `@Can.Anyone()` lift them |

Every controller and tool declares its providers at class level, even when they match the default, so it reads on its own:

```ts
@Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] })
@Controller('restaurants/:restaurantId/reservations')
export class ReservationsController {
  @Post()
  @Can(RestaurantAccessPolicy, 'book', restaurantIdParam)
  public async create(/* ... */ @CurrentUser() principal: Principal) {
    // toActor(principal, restaurantId) goes into the command
  }
}
```

To narrow one endpoint, decorate the method: `@Authenticate({ providers: [ServiceAccountKeyProvider] })` makes it machines only. A credential the route does not accept counts as none: 401.

**Environments and tenants:**

- User tokens are checked for issuer and audience, so a token for another API or environment gets a 401.
- API keys are per deployment (`SERVICE_ACCOUNT_KEYS`), so a key from another environment is unknown there: also 401.
- Service accounts have no scopes or tenant yet: any of them may call every endpoint its controller accepts, for any restaurant. When one must be limited, the plan is scopes and restaurant ids per key, checked in the `@Can` policies.

## OpenAPI

- The spec, [openapi.yaml](../openapi.yaml), is generated from the controllers and DTOs and committed.
- After changing the API, run `pnpm openapi:export` and commit the result; CI fails if it is out of date.
- Import it into Bruno or Postman to try the API (see the [API README](../README.md)).
- Interactive docs live at `/docs`, only when `API_DOCS_ENABLED=true`. It is off by default, so a deployed environment never exposes them.

## MCP

AI assistants and voice agents book through MCP, the protocol they already speak. It is one more channel over the same use cases: same auth, same `@Can`, same error codes.

```mermaid
sequenceDiagram
    participant A as AI assistant
    participant M as /mcp (McpModule)
    participant T as ReservationsTool
    participant U as CreateReservationUseCase
    A->>M: tools/list
    M-->>A: create_reservation: description and schemas
    A->>M: tools/call create_reservation + bearer token
    M->>M: check the caller (@Authenticate, @Can) and the input (Zod)
    M->>T: create(input, principal)
    T->>U: execute(command)
    U-->>T: result
    T-->>A: structuredContent, or isError with a code (ToolErrorFilter)
```

- **One endpoint, many tools.** `/mcp` serves stateless Streamable HTTP, so any instance can answer any call. Each tool is a method with `@Tool` in a `.tool.ts` class.
- **The model reads the contract.** It picks a tool from its `description` and fills the input from each field's `.describe()`, so they are written for it, not for us.
- **Not in OpenAPI.** An MCP client discovers the tools with `tools/list`, so `/mcp` is excluded from [openapi.yaml](../openapi.yaml).
- **Try it** with Claude Code, as in the [API README](../README.md). Why `@nestjs/mcp`: [ADR 0005](adrs/0005-mcp-with-nestjs-mcp.md).
