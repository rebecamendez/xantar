# 0009. Modules that need each other

- Status: accepted
- Date: 2026-12-19

## Context

- **Today:** `reservations` depends on `restaurants`. It reads shifts and tables through `RestaurantCatalogAdapter`.
- **The new need:** `restaurants` has to ask `reservations`. A manager **cannot remove a table, or make it too small, while active reservations still use it**.
  - **The database does not help:** a reservation keeps only the id of its table, with **no foreign key**. The missing foreign keys are tracked in [#89 Add the missing foreign keys](https://github.com/rebecamendez/xantar/issues/89). They would not replace this check: a smaller capacity is a business rule.
- **The catch:** if `restaurants` imported `ReservationsModule` while `reservations` imports `RestaurantsModule`, **the two modules would depend on each other: a cycle**. dependency-cruiser's `no-circular` rejects that, and `forwardRef` only hides it.

## Decision

`restaurants` asks `reservations` through a port of its own, and Nest wires it from outside. The imports stay one way:

```mermaid
flowchart LR
  subgraph Before["Without this ADR: both import each other (a cycle)"]
    direction TB
    R1[reservations] -->|imports| S1[restaurants]
    S1 -->|imports| R1
  end
  subgraph Now["With this ADR: a new global module links them, and no one imports back"]
    direction TB
    R2[reservations] -->|imports| S2[restaurants]
    T["TableUsageModule (new)"] -->|imports| R2
    T -.->|"provides TableUsagePort, no import"| S2
  end
  Before ~~~ Now
```

```ts
// restaurants/domain: the port, in its own words.
export abstract class TableUsagePort {
  public abstract findUpcomingUsage(restaurantId: string, tableId: string): Promise<TableUsage>;
}

// restaurants/infrastructure: the adapter takes the use case by plain injection.
constructor(private readonly getTableUsage: GetTableUsageUseCase) { super(); }

// New, in restaurants/infrastructure: a global module, imported by AppModule, provides the port.
@Global()
@Module({
  imports: [ReservationsModule],
  providers: [{ provide: TableUsagePort, useClass: TableUsageAdapter }],
  exports: [TableUsagePort],
})
export class TableUsageModule {}
```

- `reservations` exposes `GetTableUsageUseCase`, an internal query that nothing outside the API calls.
- `RestaurantsModule` never imports `ReservationsModule`: only `AppModule` imports the global `TableUsageModule`, so the imports never close a cycle.
- The rule of [repo-api-architecture.adapter-calls-use-case](../../../../.claude/rules/repo-api-architecture.md) holds: only an adapter in `infrastructure` calls another module's use case.

## Consequences

- **A missing wiring fails at startup:** Nest's usual "can't resolve `TableUsagePort`" error, not when a manager removes a table. The end-to-end tests boot the whole app, so they would fail.
- **Global on purpose:** any module could inject `TableUsagePort`. Only `RestaurantsModule` should.
- **A third module with the same need follows the same shape.** If it happens often, a shared event or a separate module would be the next step, with its own ADR.
- **Two steps, not atomic:** checking the table and removing it. A reservation booked in between could land on a table that is just gone. Managers change tables rarely, so this is accepted.

## Alternatives

- **`forwardRef`:** it tells Nest to tolerate the cycle between the two modules, not to remove it. The app starts, but the import cycle stays and `no-circular` fails.
- **Put the table use cases in `reservations`:** no cycle, but tables belong to the restaurant, and `reservations` would own what it should only read.
- **Let `restaurants` read the reservations table:** breaks the module boundary that dependency-cruiser enforces.
- **A database foreign key from reservations to tables:** it would also stop the removal, but it blocks tables with past reservations too, hides the rule in the schema and gives a raw constraint error instead of a clear `code`.
- **Events:** they fit "react to something that happened", not a question that needs an answer now. `restaurants` would keep its own copy of which tables are in use, which can lag behind.
- **🎯 A coordinator above both modules (to revisit):** the cleanest answer in the long run: no cycle and no hidden wiring. Today it would be overengineering: it needs a new layer, with new rules, docs and scaffolding, for one question between two modules. The global module is the pragmatic choice for the size of the project now. If a second two-way dependency shows up, reconsider it with its own ADR.
