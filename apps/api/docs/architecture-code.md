# Architecture: Code

How the API code is organized. It follows hexagonal architecture (ports and adapters) with the four layers of DDD, as a modular monolith: each module owns its data and talks to the others only through their use cases. Below: the layers, how a request goes through them, and which file to copy for each kind; "create reservation" is the example used throughout.

The stack: [NestJS 12](https://docs.nestjs.com), Postgres 18 with Prisma 7, Zod for every input and output, and `Temporal` for dates ([API ADR 0003](adrs/0003-dates-times-and-locales.md)). New to the business? Read [domain.md](../../../docs/context/domain.md) first, then the [modules and their use cases](context/modules.md).

**Contents:** [The big picture](#the-big-picture) · [Golden samples](#golden-samples-layer-by-layer) · [Channels](#channels) · [Authentication and authorization](#authentication-and-authorization) · [Errors](#errors) · [Logging](#logging) · [Persistence](#persistence) · [Keeping the architecture true](#keeping-the-architecture-true)

## The big picture

```mermaid
flowchart LR
    customer(["Customer app (planned)"])
    staff(["Staff app (planned)"])
    voice([Voice agent])

    subgraph interfaces ["interfaces (channels)"]
        direction TB
        http[HTTP controllers]
        mcp[MCP tools]
    end

    customer & staff --> http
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

| Layer              | What lives here                                              | Knows about                         |
| ------------------ | ------------------------------------------------------------ | ----------------------------------- |
| **interfaces**     | Controllers, MCP tools, auth: translate input into a command | application                         |
| **application**    | One use case per folder: load, apply the rules, save, answer | domain; of Nest, only `@Injectable` |
| **domain**         | Entities, value objects, policies, errors, ports             | nothing: no Nest, no Prisma         |
| **infrastructure** | Repositories and adapters that implement the ports           | domain, Prisma, other use cases     |

A use case takes `@Injectable` from Nest only so Nest can inject its ports. It is a marker with no behavior, and registering each use case by hand would add noise and no purity. Nothing else from Nest belongs in `application`.

dependency-cruiser enforces these arrows in `pnpm lint`; the full rules are in [repo-api-architecture.md](../../../.claude/rules/repo-api-architecture.md).

Code reaches anything farther than its parent folder through an alias (`#shared/*`, `#modules/*`, `#interfaces/*`, and `#app.module.js` for the root module): `package.json` maps each to `src` for the tools and to `dist` for Node. The custom condition `xantar:source` makes `tsc`, vitest and dependency-cruiser read `src`: a new tool that resolves imports needs it too, or it silently reads `dist`.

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

### Vocabulary

| Term                 | What it means here                                                                                                                                         | Example                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Module               | A part of the business that owns its data and its use cases                                                                                                | `reservations`, `restaurants`, `customers`              |
| Use case             | One thing a caller can do: a class with `execute()`                                                                                                        | `CreateReservationUseCase`                              |
| Command, query       | A use case's input: a command changes state, a query only reads                                                                                            | `CreateReservationCommand`, `GetRestaurantQuery`        |
| Aggregate            | The entity a use case loads, changes and saves as a whole                                                                                                  | `Reservation`                                           |
| Value object         | An immutable value with its own rules, compared by value                                                                                                   | `TimeSlot`, `PartySize`                                 |
| Domain policy        | A business rule as a pure function: `assert…` throws a domain error, `choose…` returns a decision                                                          | `assertWithinOpenShift`, `chooseTable`                  |
| `@Can` policy        | A role check before the handler runs, in `interfaces/auth/`. Not a business rule, despite the name                                                         | `RestaurantAccessPolicy`                                |
| Port                 | What the domain needs from outside, as an abstract class                                                                                                   | `ReservationRepository`, `RestaurantCatalogPort`        |
| Adapter              | What connects the domain to the outside: in `infrastructure`, a class that implements a port (outbound); the channels in `interfaces` are the inbound ones | `PrismaReservationRepository`, `ReservationsController` |
| Domain error         | A refusal with a `kind`, which sets the status, and a stable `code`                                                                                        | `RestaurantNotFoundError`                               |
| `Principal`, `Actor` | Who is calling: as auth sees it (a JWT user or a service account), and as the domain sees it, built by `toActor()`                                         | a customer, staff or a service account                  |

### How modules talk

A module never imports another module's domain or reads its tables. When `reservations` needs a restaurant's shifts and tables, it asks in its own words:

```mermaid
flowchart LR
    uc[CreateReservationUseCase] --> port["RestaurantCatalogPort<br/>(reservations domain)"]
    adapter["RestaurantCatalogAdapter<br/>(reservations infrastructure)"] -. implements .-> port
    adapter --> other["GetRestaurantUseCase<br/>(restaurants module)"]
```

- The port lives in the module that needs the data and speaks its language: `BookableRestaurant`, only what a reservation needs.
- The adapter calls the other module's public use case and translates its result: an anti-corruption layer, so a change in `restaurants` stops there.
- When a use case must change data in two modules together, it runs inside a `UnitOfWork`, and the repositories write through `PrismaService.client`, which joins the open transaction ([API ADR 0008: Writing across modules in one transaction](adrs/0008-writing-across-modules-in-one-transaction.md)).
- Each module's Nest module exports only its use cases, and dependency-cruiser fails the lint if a module imports another's `domain` or `infrastructure`.

## Golden samples, layer by layer

To add a use case, copy the file of the same kind and change only names and business logic. The templates in `scripts/templates/endpoint` copy these shapes: change them in the same PR as a golden sample. The layers go from the entry point inward, in the order a request goes through them. Each file's test sits next to it; which level proves what is in [architecture-testing.md](architecture-testing.md).

The reference slice is creating a reservation. Every use case goes through the layers the same way:

```mermaid
sequenceDiagram
    participant C as Controller or tool
    participant U as Use case
    participant P as Policies
    participant R as Ports
    C->>C: validate the DTO, toActor(), build the command
    C->>U: execute(command)
    U->>R: load what it needs
    U->>P: check the business rules
    U->>R: save
    U-->>C: result
    C->>C: toResponse(result)
```

What each step does for creating a reservation, and the checks in order, are in [create-reservation.use-case.md](../src/modules/reservations/application/create-reservation/create-reservation.use-case.md).

If a policy refuses, it throws a domain error and the channel turns it into a response (see [Errors](#errors)).

### Interfaces: the entry point

Validate input → build the command → call the use case → map the response. No business logic. Each channel has the same four pieces: the entry point, its request DTO, its response DTO and its error filter.

**HTTP**, in `interfaces/http/`:

| Kind         | Golden sample                                                                                                       | What to look for                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Controller   | [reservations.controller.ts](../src/interfaces/http/endpoints/reservations/reservations.controller.ts)              | `@Can`, `@ApiSuccessResponse`, `@ApiProblemResponses`, `toActor()`, `toResponse()` |
| Request DTO  | [create-reservation.request.ts](../src/interfaces/http/endpoints/reservations/dtos/create-reservation.request.ts)   | A Zod schema with `.meta()`: validation and the OpenAPI spec                       |
| Response DTO | [create-reservation.response.ts](../src/interfaces/http/endpoints/reservations/dtos/create-reservation.response.ts) | The response schema and its `toResponse()` mapping                                 |
| Error filter | [problem-details.filter.ts](../src/interfaces/http/errors/problem-details.filter.ts)                                | Domain errors into Problem Details, with their `code`                              |

**MCP**, in `interfaces/mcp/`:

| Kind         | Golden sample                                                                                                  | What to look for                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Tool         | [reservations.tool.ts](../src/interfaces/mcp/tools/reservations/reservations.tool.ts)                          | `description`, `annotations`, `@Can`, `toActor()`, `toResponse()` |
| Request DTO  | [create-reservation.request.ts](../src/interfaces/mcp/tools/reservations/dtos/create-reservation.request.ts)   | A Zod schema with `.describe()` on every field, read by the model |
| Response DTO | [create-reservation.response.ts](../src/interfaces/mcp/tools/reservations/dtos/create-reservation.response.ts) | A `z.strictObject` output schema and its `toResponse()` mapping   |
| Error filter | [tool-error.filter.ts](../src/interfaces/mcp/errors/tool-error.filter.ts)                                      | Same `code` as HTTP, as a result with `isError`                   |

**Both channels**, in `interfaces/auth/`:

| Kind              | Golden sample                                                                                   | What to look for                                  |
| ----------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Policy for `@Can` | [restaurant-access.policy.ts](../src/interfaces/auth/authorization/restaurant-access.policy.ts) | Role checks only; data checks are domain policies |

### Application: one folder per use case

The input, the use case, its acceptance criteria and its doc. A use case orchestrates: load → policies → save → result, with no `if` that is a business rule.

| Kind             | Golden sample                                                                                                               | What to look for                                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Use case         | [create-reservation.use-case.ts](../src/modules/reservations/application/create-reservation/create-reservation.use-case.ts) | Orchestration only; its acceptance criteria sit next to it in `.use-case.unit.test.ts`                                                            |
| Command + result | [create-reservation.command.ts](../src/modules/reservations/application/create-reservation/create-reservation.command.ts)   | Plain types; `actor` first; result uses `Temporal`, not strings ([ADR 0003](adrs/0003-dates-times-and-locales.md))                                |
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
| Unit of work      | [unit-of-work.ts](../src/shared/domain/unit-of-work.ts)                                                   | Abstract class in `shared`; a use case that writes across modules runs inside `run`       |
| Local date & time | [local-date-time.ts](../src/shared/domain/local-date-time.ts)                                             | Formats and the only local-to-instant conversions                                         |

### Infrastructure: how the ports are met

Outbound adapters only. Postgres repositories live in `infrastructure/postgres/`.

| Kind        | Golden sample                                                                                                            | What to look for                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Repository  | [prisma-reservation.repository.ts](../src/modules/reservations/infrastructure/postgres/prisma-reservation.repository.ts) | Private `toDomain` and `toPersistence`; translates DB errors into domain errors                                   |
| Adapter     | [restaurant-catalog.adapter.ts](../src/modules/reservations/infrastructure/restaurant-catalog.adapter.ts)                | An anti-corruption layer: calls the other module's use case and translates its result into this module's language |
| Nest module | [reservations.module.ts](../src/modules/reservations/reservations.module.ts)                                             | Binds ports to implementations; exports only use cases                                                            |

## Channels

A channel is one way into the same use cases. Every channel does the same five things:

1. **Checks the caller** with `@Authenticate` and `@Can` (see [Authentication and authorization](#authentication-and-authorization)).
2. **Validates the input** against the request DTO's Zod schema, so invalid input never reaches the use case.
3. **Builds the command** with `toActor()` and calls the use case.
4. **Validates the output** against the response DTO's schema, so undeclared fields never leave.
5. **Translates errors** into its own format, with the same `code` (see [Errors](#errors)).

### HTTP

- **Input:** `@Body({ schema })` and the global `StandardSchemaValidationPipe`. An invalid body answers `400`, with each problem in `errors` as `field: message`.
- **Output:** `@ApiSuccessResponse(status, schema, description)` documents the response and attaches its schema. `ResponseValidationInterceptor` checks it before it is sent: it drops undeclared fields, and a mismatch answers a bare `500` whose server log names the handler and the field. [success-response.fitness.e2e.test.ts](../src/interfaces/http/responses/success-response.fitness.e2e.test.ts) fails on a handler without it. `RESPONSE_VALIDATION_ENABLED=false` turns it off, only to rule it out when debugging.

**OpenAPI:**

- The spec, [openapi.yaml](../openapi.yaml), is generated from the controllers and DTOs and committed.
- Each operation has an explicit `operationId` named after its use case (`createReservation`). It is part of the contract: generated clients name their functions after it, so renaming a controller never renames them. [operation-id.fitness.e2e.test.ts](../src/interfaces/http/openapi/operation-id.fitness.e2e.test.ts) fails on a handler without one, or on two with the same one.
- After changing the API, run `pnpm openapi:export` and commit the result; CI fails if it is out of date.
- Bruno syncs its requests from it, and Postman can import it (see the [API README](../README.md#-try-it-in-bruno)).
- Interactive docs live at `/docs`, only when `API_DOCS_ENABLED=true`. It is off by default, so a deployed environment never exposes them.

### MCP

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
    M->>M: authenticate the caller, validate the input (Zod), then @Can
    M->>T: create(input, principal)
    T->>U: execute(command)
    U-->>T: result
    T-->>A: structuredContent, or isError with a code (ToolErrorFilter)
```

- **One endpoint, many tools.** `/mcp` serves stateless Streamable HTTP, so any instance can answer any call. Each tool is a method with `@Tool` in a `.tool.ts` class.
- **Who may call what.** `/mcp` accepts any authenticated caller, user or service account, and answers 401 to everyone else. It carries `@Can.Anyone()` because the route belongs to `@nestjs/mcp` and has no check of its own: without it, the deny-by-default guard would close the whole endpoint. Each tool declares its own `@Can`, checked on every call, and that is where a caller without access gets `auth.forbidden`. Proven by [reservations.tool.e2e.test.ts](../src/interfaces/mcp/tools/reservations/reservations.tool.e2e.test.ts).
- **Input and output:** the SDK checks the input against the request schema before the tool runs, and the output against the response schema. It sends the output unfiltered, so MCP response schemas are `z.strictObject`: an extra field fails the call instead of leaving.
- **The model reads the contract.** It picks a tool from its `description` and fills the input from each field's `.describe()`, so they are written for it, not for us.
- **Not in OpenAPI.** An MCP client discovers the tools with `tools/list`, so `/mcp` is excluded from [openapi.yaml](../openapi.yaml).
- **Try it** with Claude Code, as in the [API README](../README.md). Why `@nestjs/mcp`: [ADR 0005](adrs/0005-mcp-with-nestjs-mcp.md).

## Authentication and authorization

Two kinds of callers use the API: people (customers, staff, managers) with a JWT from the identity provider, and service accounts (a voice agent, an MCP client) with an API key. We only verify credentials; issuing them is not our job ([ADR 0002](adrs/0002-verify-tokens-no-user-management.md)).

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

Both guards deny by default: a forgotten `@Can` closes an endpoint instead of opening it. The decorators come from the official NestJS packages `@nestjs/authentication` and `@nestjs/authorization`, and we wrote no guard of our own.

### Authentication: who are you?

A global guard: the controller's (or tool's) providers try the credential. `JwtUserProvider` reads a user JWT and `ServiceAccountKeyProvider` an API key; each builds a `Principal`. If none recognizes it, or the route does not accept it: 401.

```ts
@Authenticate({ providers: [JwtUserProvider, ServiceAccountKeyProvider] }) // who may log in here; every class declares it
@Controller('restaurants/:restaurantId')
export class ReservationsController {
  // @Authenticate on a method: merges over the class; machines only: { providers: [ServiceAccountKeyProvider] }
  public async create(
    @CurrentUser() principal: Principal, // who called; protects nothing
  ) {}
}

@Public() // no credentials: operational routes only
@Controller('health')
export class HealthController {}
```

The snippet follows the [controller golden sample](../src/interfaces/http/endpoints/reservations/reservations.controller.ts).

**What each caller looks like.** A user brings a JWT signed by the identity provider. Its payload, with the ids (UUIDs) shortened to read:

```jsonc
{
  "sub": "user-1", // the user
  "customerId": "customer-1", // their customer record; none means they cannot book for anyone
  "memberships": [
    { "restaurantId": "restaurant-1", "role": "manager" }, // manager in restaurant-1
    { "restaurantId": "restaurant-2", "role": "staff" }, // staff in restaurant-2; any other restaurant: customer
  ],
}
// becomes a user Principal: manager in restaurant-1, staff in restaurant-2, customer in any other restaurant
```

A service account brings an API key:

```text
xan_voice01_<secret>             # the key: given once to the client
voice01:<hash>:voice-agent       # all the config keeps: never the secret
# becomes a service account Principal: agent in every restaurant
```

**What else gets a 401:**

- A user token for another API or environment: issuer and audience are checked.
- A user token issued more than 8 hours ago, whatever its `exp` says. Its roles cannot be revoked ([API ADR 0002: Verify tokens, no user management yet](adrs/0002-verify-tokens-no-user-management.md)), so this bounds how long a removed role keeps working.
- A user token whose ids are not UUIDs.
- An API key from another environment: keys are per deployment (`SERVICE_ACCOUNT_KEYS`). The API does not start if an entry is not what `pnpm dev:api-key` prints, or if an id repeats.

### Authorization: may you do this?

Two steps, and either can answer 403:

1. **Role check**, a global guard: `@Can(RestaurantAccessPolicy, 'book', ...)` runs before the handler and sees only route params (or a tool's input), so it can only check roles ("are you staff here?").
2. **Data check**, in the domain: `toActor(principal, restaurantId)` gives the use case an `Actor`, and a policy such as `assertMayActFor` decides with the data ("is this reservation yours?"). The domain never sees tokens or roles.

```ts
@Controller('restaurants/:restaurantId')
export class ReservationsController {
  @Post('reservations')
  @Can(RestaurantAccessPolicy, 'book', restaurantIdParam) // role check before the handler; several add up; none means denied
  public async create(/* ... */) {}
}

Can.Anyone(); // any identified caller, no role check: the /mcp transport, whose tools declare their own @Can

@Policy() // the class that holds the abilities
export class RestaurantAccessPolicy {
  public book(principal: Principal | null, restaurantId: string): boolean {
    /* ... */
  }
}
```

**Roles:** who does what is business, so it lives in [the actors of the domain](../../../docs/context/domain.md#who-is-involved) and in the "Who" column of [modules](context/modules.md); this page does not repeat it. This is how each caller reaches the two checks:

| Caller          | What proves it                          | Role check (`@Can`)             | Data check (`Actor`)                 |
| --------------- | --------------------------------------- | ------------------------------- | ------------------------------------ |
| Customer        | `customerId`, with no membership needed | `customer`, in every restaurant | `customer`, with their own id        |
| Staff           | `memberships` with role `staff`         | role in that restaurant         | `staff`                              |
| Manager         | `memberships` with role `manager`       | role in that restaurant         | `staff`: only the role check differs |
| Service account | API key                                 | `agent`, in every restaurant    | `service_account`                    |

- `staff` and `manager` are per restaurant: `roleIn` reads the token's membership that matches the request. Anyone else with a token is a `customer` everywhere, so a new customer books without a role: the data check lets them book only for themselves.
- A service account is an `agent` everywhere, not a `customer`, because it acts for any customer.
- Each use case with a different audience adds its own ability: `book`, `cancel`, and `markNoShow`, which is for staff and managers only. The role check keeps answering "which role", and never "whose data".

## Errors

Domain errors are typed, and each channel translates them: HTTP into `application/problem+json` (RFC 9457), MCP into a tool result with `isError`. Each error's `kind` sets the status:

| Domain error `kind` | HTTP status | Example code                       |
| ------------------- | ----------- | ---------------------------------- |
| `not_found`         | 404         | `reservation.restaurant_not_found` |
| `forbidden`         | 403         | `reservation.not_yours`            |
| `rule_violation`    | 422         | `reservation.outside_open_shift`   |
| `conflict`          | 409         | `reservation.no_table_available`   |
| `invalid_input`     | 400         | `pagination.invalid_cursor`        |

Every refusal carries a stable `code`, and `type` is `urn:xantar:problem:<code>`. Clients branch on `code`, never on `detail`. Auth refusals use our own codes, `auth.unauthenticated` (401) and `auth.forbidden` (403), set in `ProblemDetailsFilter`, and in `ToolErrorFilter` over MCP. A tool error is a JSON text `{ code, message }`, so the model reads why and can tell the customer; invalid input is refused by the SDK before the tool runs.

**What an error never reveals:**

- **Unexpected errors** (a bug, the database down) answer a bare `500` with no message and no stack. `ProblemDetailsFilter` logs the real error on the server, and [problem-details.e2e.test.ts](../src/interfaces/http/errors/problem-details.e2e.test.ts) proves it with the database down. Over MCP, `ToolErrorFilter` does the same with a bare `Internal server error`, proven by [tool-error.e2e.test.ts](../src/interfaces/mcp/errors/tool-error.e2e.test.ts).
- **Fields a response does not declare** never leave: each channel checks its output against the response schema (see [Channels](#channels)).
- **`detail`** is for developers and only repeats what the caller sent or public settings (`Reservations start every 15 minutes`). Never another customer's data, internal ids, SQL or stack traces.
- **Checks run in an order that leaks nothing:** the role check before the use case, and ownership (`assertMayActFor`) before any data is loaded, so a customer cannot even learn whether another customer exists.

## Logging

One wide event per request, written when the request ends. Use cases may log a step at `debug`, through the `DebugLogger` port. What is worth keeping after the request they return, and the entry point declares it. The decision and its reasons are in [API ADR 0007](adrs/0007-logging-with-wide-events.md), and what to follow when you write code is [repo-api-logging](../../../.claude/rules/repo-api-logging.md).

```mermaid
sequenceDiagram
    participant M as Middleware (HTTP)
    participant G as Guard
    participant E as Entry point
    participant U as Use case
    M->>M: open the request context (requestId, trace_id)
    G->>G: name the event after the summary or title
    E->>U: execute(command)
    U->>U: log.debug(a step), optional
    U-->>E: result
    E-->>M: response
    M->>M: the request ends: write the wide event
```

- **Typed logger** ([typed-logger.ts](../src/shared/infrastructure/logging/typed-logger.ts)): the only door to Pino. Message first, known fields only (listed in [log-fields.ts](../src/shared/domain/log-fields.ts)), `requestId` and `trace_id` on every line.
- **`DebugLogger`** ([debug-logger.ts](../src/shared/domain/debug-logger.ts)): what a use case injects. It can only write `debug`, so how a request ended stays the wide event's job.
- **HTTP**: a [middleware](../src/interfaces/http/logging/request-context.middleware.ts) opens the context and writes the event when the response closes. A [guard](../src/interfaces/http/logging/action-name.guard.ts) names it after the endpoint's `summary`, so a refused request is named too.
- **MCP**: a [guard](../src/interfaces/mcp/logging/tool-call-name.guard.ts) opens the event and names it after the tool's `title`. An [interceptor](../src/interfaces/mcp/logging/tool-call-event.interceptor.ts) writes it when the tool answers, and `ToolErrorFilter` when it fails. `/mcp` itself writes an event only when it refuses a request, as `MCP request`: each tool call writes its own.

The golden sample is the entry point of creating a reservation. It declares what goes into the event, and its body does not log ([controller](../src/interfaces/http/endpoints/reservations/reservations.controller.ts), [tool](../src/interfaces/mcp/tools/reservations/reservations.tool.ts)):

```ts
@WideEventFields({
  request: {
    schema: createReservationRequest,
    fields: (request) => ({ partySize: request.partySize, reservationDate: request.date }),
  },
  response: (response: CreateReservationResponse) => ({ reservationId: response.id }),
})
public async create(...): Promise<CreateReservationResponse> { ... }
```

- `request` is added whatever the outcome, so a refusal says what was asked. It is parsed with the schema first: an invalid body adds nothing.
- `response` is added only when the call succeeds.
- Both pick fields from [log-fields.ts](../src/shared/domain/log-fields.ts), and only ids and values with no personal data.

The rest of the event (route, status, outcome, duration, who called) is added for you. A refusal also says why: `error.type` carries the error's `code` (`validation` for a body that breaks its schema), and a domain error can carry `logFields` with data only the domain knows, such as the biggest table a party was too large for. They go to the log only, never to the response. An unexpected error goes in as `err`, with its type and stack frames but never its message, and the caller gets a bare `500`. What an event looks like is in the [ADR](adrs/0007-logging-with-wide-events.md#what-we-log).

`LOG_PRETTY=true` prints one readable line per event for local work (set in [log-destination.ts](../src/shared/infrastructure/logging/log-destination.ts)); the JSON is the same.

## Persistence

Postgres 18 through [Prisma 7](https://www.prisma.io/docs). Each module owns its tables, and the database refuses any row the domain could not load.

### The data model

```mermaid
erDiagram
    restaurants ||--o{ shifts : "opens in"
    restaurants ||--o{ tables : has
    restaurants ||..o{ reservations : "restaurant_id"
    tables ||..o{ reservations : "table_id"
    customers ||..o{ reservations : "customer_id"
```

| Module       | Tables                            | Columns and types                                                            |
| ------------ | --------------------------------- | ---------------------------------------------------------------------------- |
| restaurants  | `restaurants`, `shifts`, `tables` | [restaurants.prisma](../infrastructure/postgres/schema/restaurants.prisma)   |
| customers    | `customers`                       | [customers.prisma](../infrastructure/postgres/schema/customers.prisma)       |
| reservations | `reservations`                    | [reservations.prisma](../infrastructure/postgres/schema/reservations.prisma) |

Solid lines are foreign keys inside one module, `restaurants`. Dashed lines are ids from another module: plain columns, never relations, so a module can move to its own database without untangling the others. A module never queries another module's tables: it asks through a port, as in [How modules talk](#how-modules-talk).

- **What Prisma cannot model** is hand-written SQL at the end of a migration: the `reservations_no_overlap` exclusion constraint in the [first migration](../infrastructure/postgres/migrations/20261205000000_init/migration.sql), which keeps two reservations off one table under concurrent requests, and a `CHECK` for each invariant a column type cannot hold (`party_size > 0`, `closes_at > opens_at`), most of them in [strict_columns](../infrastructure/postgres/migrations/20261206000000_strict_columns/migration.sql).
- **Not checked yet:** `time_zone` is free text; an invalid zone fails only when it is used.
- **From a row to the domain:** `toDomain` rebuilds the aggregate with `restore`, which checks invariants but not the rules for new reservations, so a row stored under an older rule still loads. `toPersistence` writes every column, as a value or `null`.

### How Prisma works here

Prisma is the ORM: we describe the tables in its schema language, and it gives us a typed client and the SQL migrations. Everything lives in `infrastructure/postgres/`:

| Path                                                            | What it holds                                                                                                                                                                                                         |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [schema/](../infrastructure/postgres/schema/)                   | [schema.prisma](../infrastructure/postgres/schema/schema.prisma) (client generator, database) and one `.prisma` file per module, such as [reservations.prisma](../infrastructure/postgres/schema/reservations.prisma) |
| [migrations/](../infrastructure/postgres/migrations/)           | `<timestamp>_<name>/migration.sql`, applied in order                                                                                                                                                                  |
| [seed.ts](../infrastructure/postgres/seed.ts)                   | Casa Xantar, the example restaurant the tests also use                                                                                                                                                                |
| [prisma.config.ts](../infrastructure/postgres/prisma.config.ts) | Where the above lives; `DATABASE_URL` comes from `.env`                                                                                                                                                               |

- **Models:** one [`model`](https://www.prisma.io/docs/orm/prisma-schema/data-model/models) per table in the module's `.prisma` file, with snake_case column names through `@map`.
- **Client:** `pnpm db:generate`, which also runs on install, writes a typed client to `src/shared/infrastructure/postgres/generated/`. It is not committed. [PrismaService](../src/shared/infrastructure/postgres/prisma.service.ts) extends it with the `pg` driver adapter, and only repositories inject it.
- **[Migrations](https://www.prisma.io/docs/orm/prisma-migrate):** `pnpm db:migration:new` compares the schema with what the existing migrations build and writes the SQL for the difference; `pnpm db:migrate` applies the pending ones. The tests apply them all on every fresh container.
- **Seed:** `pnpm db:seed` loads Casa Xantar; `pnpm dev:setup` runs migrations and seed for you.

### Changing the schema

1. Edit the module's `.prisma` file.
2. `pnpm db:migration:new` creates the migration without applying it.
3. Add the SQL Prisma cannot write: constraints, and the conversion of existing rows when the change narrows what the domain accepts.
4. `pnpm db:reset` applies everything locally; the repository integration tests run every migration on a fresh container.

The rules are in [repo-api-persistence](../../../.claude/rules/repo-api-persistence.md).

## Keeping the architecture true

A rule nobody checks drifts, so each one has a tool that fails the build:

| Tool               | Checks                                                                                        | Command                     |
| ------------------ | --------------------------------------------------------------------------------------------- | --------------------------- |
| ESLint             | One file's syntax and habits: no `console`, no `Date.now()`, no Pino outside the typed logger | `pnpm lint`                 |
| dependency-cruiser | Who may import whom: layers, module boundaries, where Prisma is, no logger in use cases       | `pnpm lint:arch`, in `lint` |
| Fitness functions  | A rule across the whole running app, such as every route or tool                              | `pnpm arch:fitness`         |

A **fitness function** is a test that walks everything of a kind instead of naming each one, so a new endpoint is covered without editing it. Name it `<what>.fitness.<level>.test.ts`.

Locally, `pnpm arch:fitness` runs `lint:arch` and every fitness test together. In CI there is no such step: the rules run in the lint job and each fitness test in its own test level, so the command is a shortcut, not an extra check.
