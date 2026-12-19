# 0009. Modules that need each other

- Status: accepted
- Date: 2026-12-19

## Context

`reservations` already depends on `restaurants`: it reads shifts and tables through `RestaurantCatalogAdapter`. Now `restaurants` has to ask `reservations` too: a manager cannot remove a table, or make it too small, while active reservations still use it. A reservation keeps only the id of its table, with no foreign key, so the database does not stop it.

If `restaurants` imported `ReservationsModule` while `reservations` imports `RestaurantsModule`, the two modules would depend on each other. dependency-cruiser's `no-circular` rejects that, and `forwardRef` only hides it.

## Decision

```mermaid
flowchart LR
  subgraph Before["Without this ADR: both import each other (a circle)"]
    direction TB
    R1[reservations] -->|imports| S1[restaurants]
    S1 -->|imports| R1
  end
  subgraph Now["With this ADR: only reservations imports"]
    direction TB
    R2[reservations] -->|imports| S2[restaurants]
    S2 -.->|"no import: finds the use case when it runs"| R2
  end
  Before ~~~ Now
```

The dependency stays one way in the code and the rest happens at runtime:

```ts
// restaurants/domain: the port, in its own words.
export abstract class TableUsagePort {
  public abstract findUpcomingUsage(restaurantId: string, tableId: string): Promise<TableUsage>;
}

// restaurants/infrastructure: the adapter finds the use case when it needs it.
// on startup
this.getTableUsage = this.moduleRef.get(GetTableUsageUseCase, { strict: false });
```

- `reservations` exposes `GetTableUsageUseCase`, an internal query that nothing outside the API calls.
- `restaurants` defines `TableUsagePort` and an adapter that asks `ModuleRef` for that use case. It does not import `ReservationsModule`, so the imports never close a circle.
- The rule of [repo-api-architecture.adapter-calls-use-case](../../../../.claude/rules/repo-api-architecture.md) holds: only an adapter in `infrastructure` calls another module's use case.

## Consequences

- A wrong wiring stops the app at startup, not when a manager removes a table: the adapter looks the use case up in `onModuleInit`. The end-to-end tests of the tables prove it works.
- A third module that needs the same two-way link follows the same shape. If it happens often, a shared event or a separate module would be the next step, with its own ADR.
- Checking the table and removing it are two steps. A reservation booked in between could land on a table that is just gone. Managers change tables rarely, so this is accepted.

## Alternatives

- `forwardRef` between the two modules: works in Nest, but the import cycle stays and `no-circular` fails.
- Put the table use cases in `reservations`: no cycle, but tables belong to the restaurant, and `reservations` would own what it should only read.
- Let `restaurants` read the reservations table: breaks the module boundary that dependency-cruiser enforces.
- A database foreign key from reservations to tables: it would also stop the removal, but it leaks a rule into the schema and gives a raw constraint error instead of a clear `code`.
