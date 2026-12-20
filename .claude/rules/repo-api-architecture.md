---
paths:
  - 'apps/api/src/**'
  - 'apps/api/.dependency-cruiser.cjs'
---

# repo-api-architecture

## Context

The layers keep business logic in one predictable place: if you know which layer a file belongs to, you know what it may do. Modules (`restaurants`, `reservations`, `customers`) must evolve, and one day maybe split, without dragging each other along. And since this repo is the reference for a future template tool, every file of the same kind has the same shape, set by the golden sample "create reservation" in [architecture-code.md](../../apps/api/docs/architecture-code.md). dependency-cruiser enforces the layer and module rules locally and in CI.

- Decided in [API ADR 0003](../../apps/api/docs/adrs/0003-dates-times-and-locales.md)
- Decided in [API ADR 0005](../../apps/api/docs/adrs/0005-mcp-with-nestjs-mcp.md)
- Decided in [API ADR 0006](../../apps/api/docs/adrs/0006-zod-for-every-dto.md)
- Decided in [ADR 0005 Paginate lists that can grow](../../docs/adrs/0005-paginate-lists-that-can-grow.md)

## Rules

### Layers

- [MUST] use four layers: `interfaces` at the top of `src/`, shared by all modules; `application`, `domain` and `infrastructure` inside each module. { repo-api-architecture.four-layers }
- [MUST] point dependencies inward: `interfaces` → `application` → `domain`. `infrastructure` implements domain ports. { repo-api-architecture.inward }
- [MUST] keep `domain` free of frameworks: no imports from `@nestjs/*`, `@prisma/*` or any I/O library. { repo-api-architecture.pure-domain }
- [MUST] keep `interfaces` free of business logic: validate input → build the command → call the use case → map the response. { repo-api-architecture.thin-interfaces }
- [MUST] put business rules in domain entities and `domain/policies/`, nowhere else. { repo-api-architecture.rules-in-policies }
- [MUST] in a use case that loads an aggregate to change it, run in `unitOfWork.run` and load it with `findByIdForUpdate`, so two changes at the same moment are applied one after the other and the last one never overwrites the first. { repo-api-architecture.lock-what-you-change }
- [MUST] in each channel, give each set of endpoints or tools its own folder under `http/endpoints/` or `mcp/tools/`: the controller or `.tool.ts` class with its `dtos/` (one file per direction: `.request.ts`, and `.response.ts` with its `toResponse()`). Group channel-wide code by concern next to it, in `errors/`, `responses/` or `openapi/`, and keep only the channel's module at its root. Never a `shared/` or `utils/` folder. { repo-api-architecture.interfaces-layout }
- [MUST] keep `infrastructure` to outbound adapters only: repositories, adapters and clients. { repo-api-architecture.outbound-only }
- [MUST] have each module's Nest module export only its use cases. { repo-api-architecture.export-use-cases }

### Module boundaries

- [MUST] never import another module's `domain` or `infrastructure`. { repo-api-architecture.no-reach-in }
- [MUST] when a module needs data from another, define the port in the consumer's domain (e.g. `NoShowHistoryPort` in `reservations`). { repo-api-architecture.consumer-port }
- [MUST] implement that port with an adapter in the consumer's `infrastructure` that calls the other module's public use case and translates its result: an anti-corruption layer, so the other module's model never leaks in. { repo-api-architecture.adapter-calls-use-case }
- [SHOULD] keep cross-module ports small: only what the consumer needs, in the consumer's language. { repo-api-architecture.small-ports }

### File shapes

- [MUST] in a module's `domain/`, keep the aggregate, its errors and its views of other modules (`bookable-restaurant.ts`) at the root, and group the rest by kind: `policies/`, `ports/`, `value-objects/`. { repo-api-architecture.domain-folders }
- [MUST] use one folder per use case in `application/`, holding exactly the input file, `<name>.use-case.ts`, its acceptance criteria in `<name>.use-case.unit.test.ts`, and `<name>.use-case.md`: who may call it, its entry points, what it changes (state, events, notifications), a sequence diagram of its calls to ports when it makes more than one, and, when it can refuse, what it checks in order with each error `code`, status and a link to where it is checked. Add it to the use cases table in `apps/api/docs/context/modules.md`. The input is `<name>.command.ts` when the use case changes state and `<name>.query.ts` when it only reads. The input file also holds the result type. { repo-api-architecture.use-case-folder }
- [MUST] copy the golden sample's shape for every use case, policy, port, repository, adapter, controller and MCP tool. { repo-api-architecture.copy-golden-sample }
- [MUST] validate every untrusted input with Zod: HTTP and MCP DTOs, environment, token claims. Name a DTO's schema in camelCase and its type in PascalCase: `createReservationRequest`, `CreateReservationRequest`. Response schemas declare every field: never `z.any()`, `z.unknown()`, `z.looseObject()` or `.passthrough()`, which would let undeclared data out. { repo-api-architecture.validation }
- [MUST] give every MCP tool what a model needs to pick and call it: a snake_case `name`, a terse `title`, a `description` saying what it does and how a refusal comes back, a `.describe()` on every input field, an `outputSchema` built with `z.strictObject` (the SDK validates the output but sends it unfiltered, so an undeclared field must fail), and all four `annotations`. Errors go through `@UseFilters(ToolErrorFilter)` on the class. { repo-api-architecture.mcp-tool }
- [MUST] give every HTTP handler a terse `@ApiOperation({ summary })`, such as `Book a table`: API clients like Bruno show it as the request name. { repo-api-architecture.operation-summary }
- [MUST] give every HTTP handler an explicit `operationId` in camelCase, named after its use case (`createReservation`, as the MCP tool `create_reservation`), never Nest's default `<Controller>_<method>`: every generated client names its functions after it. Unique across the API. Checked by a test. { repo-api-architecture.operation-id }
- [MUST] declare every HTTP handler's success response with `@ApiSuccessResponse(status, schema, description)`: it documents it and validates it before it is sent. `success-response.fitness.e2e.test.ts` fails on a handler without it. { repo-api-architecture.success-response }
- [MUST] in the API contract, send instants as RFC 3339 in UTC (`2030-06-15T19:00:00Z`) and what the customer or restaurant means locally as ISO 8601 `date` and `time` read in the restaurant's IANA time zone; convert only through `src/shared/domain/local-date-time.ts`; never format or translate text for end users: return a stable `code` instead. { repo-api-architecture.dates-and-locales }
- [MUST] write domain error messages with only what the caller sent or may already see: never another customer's data, internal ids, SQL or stack traces. Check ownership before loading data, and let unexpected errors answer a bare 500, logged on the server. { repo-api-architecture.no-leaks-in-errors }
- [MUST] use kebab-case file names with a role suffix: `.command.ts`, `.query.ts`, `.use-case.ts`, `.policy.ts`, `.port.ts`, `.errors.ts`, `.repository.ts`, `.adapter.ts`, `.module.ts`, `.controller.ts`, `.request.ts`, `.response.ts`, `.patterns.ts`, `.tool.ts`, `.filter.ts`, `.decorator.ts`, `.interceptor.ts`, `.guard.ts`, `.middleware.ts`. { repo-api-architecture.naming }
- [MUST] write policies as pure exported functions named `assert…` (throws a domain error) or `choose…` (returns a decision). { repo-api-architecture.policies }
- [MUST] declare ports as abstract classes, so Nest can use them as injection tokens without the domain importing Nest. Repositories are named `<Aggregate>Repository`; cross-module ports `<Need>Port`. { repo-api-architecture.ports }
- [MUST] put Postgres-specific repository implementations and integration tests in the module's `infrastructure/postgres/` folder; keep other adapters directly in `infrastructure/`. { repo-api-architecture.postgres-folder }
- [MUST] touch Prisma (`PrismaService`, the generated client) only from repositories in `infrastructure/postgres/`. dependency-cruiser enforces it. { repo-api-architecture.prisma-in-repositories }
- [MUST] keep the Prisma-to-domain conversion in the repository as a private `toDomain` method, and the domain-to-Prisma one as a private `toPersistence` method when the repository writes. There are no mapper files. { repo-api-architecture.mapping-location }
- [MUST] name infrastructure classes after what they implement: `Prisma<Aggregate>Repository`, `<Need>Adapter`. { repo-api-architecture.infrastructure-names }
- [SHOULD] when a shape has to change, change the golden sample and every copy in the same PR. { repo-api-architecture.change-together }
- [MUST] decide for every list endpoint whether it is paginated or bounded. A list that grows with the history of a person or a restaurant is paginated; one the business itself limits (a restaurant's day) is declared bounded, with its reason. `list-pagination.fitness.e2e.test.ts` fails on a list that is neither. { repo-api-architecture.paginate-or-bound }
- [MUST] paginate by cursor: `limit` (20 by default, 50 at most) and an opaque `cursor` in the request, the list and `nextCursor` (`null` on the last page) in the response, and no total. An invalid cursor is a 400 with its own `code`. { repo-api-architecture.cursor-pagination }
- [MUST] paginate in the database: the repository's query filters by the cursor, orders and takes `limit + 1` rows (the extra one says whether there is a next page). Paginating in memory, loading the rows and slicing them, is the last option: it needs a reason written next to it and the person's OK before doing it. { repo-api-architecture.paginate-in-database }
