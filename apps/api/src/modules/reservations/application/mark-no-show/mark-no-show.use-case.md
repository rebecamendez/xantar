# Mark no-show

Marks a confirmed reservation as a no-show once it has started, and adds one to its customer's no-shows. At the restaurant's threshold the customer can no longer book.

- **Who:** staff and managers of the restaurant. Customers and service accounts are refused.
- **Entry points:** `POST /restaurants/:restaurantId/reservations/:reservationId/no-show`, and the MCP tool `mark_no_show`.
- **Changes:** the reservation becomes `no_show`, and the customer's no-show count goes up by one. Both happen together or not at all ([API ADR 0008: Writing across modules in one transaction](../../../../../docs/adrs/0008-writing-across-modules-in-one-transaction.md)).
- **Scenarios:** [mark-no-show.use-case.unit.test.ts](mark-no-show.use-case.unit.test.ts), one per acceptance criterion.

```mermaid
sequenceDiagram
    participant U as Use case
    participant R as ReservationRepository
    participant H as NoShowHistoryPort
    participant C as customers (AddNoShowToHistoryUseCase)
    Note over U,C: one transaction
    U->>R: findByIdForUpdate (locks the reservation)
    U->>U: assertMayMarkNoShow
    U->>R: save (no_show)
    U->>H: addNoShow
    H->>C: execute
```

## What it checks, in order

The first check that fails gives the answer. Over HTTP an error is `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`.

| Check                                                 | If it fails                           | Answer | Checked in                                                                                      |
| ----------------------------------------------------- | ------------------------------------- | ------ | ----------------------------------------------------------------------------------------------- |
| The caller is staff or manager of the restaurant      | `auth.forbidden`                      | 403    | [RestaurantAccessPolicy](../../../../interfaces/auth/authorization/restaurant-access.policy.ts) |
| The reservation exists in that restaurant             | `reservation.not_found`               | 404    | [the use case](mark-no-show.use-case.ts)                                                        |
| It is confirmed (not pending, cancelled or a no-show) | `reservation.not_markable_as_no_show` | 409    | [assertMayMarkNoShow](../../domain/policies/no-show-marking.policy.ts)                          |
| It has started                                        | `reservation.not_started`             | 422    | [assertMayMarkNoShow](../../domain/policies/no-show-marking.policy.ts)                          |

Two staff marking the same reservation at once is safe: the second waits for the first, then finds it already a no-show.
