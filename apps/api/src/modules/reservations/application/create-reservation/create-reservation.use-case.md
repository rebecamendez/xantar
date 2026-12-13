# Create reservation

Books a table for a customer: the smallest free one that fits the party, confirmed straight away.

- **Who:** a customer for themselves; staff, managers and service accounts for any customer.
- **Entry points:** `POST /restaurants/:restaurantId/reservations`, and the MCP tool `create_reservation`.
- **Changes:** creates one confirmed reservation. Nothing else yet: no events, no notifications.
- **Scenarios:** [create-reservation.use-case.unit.test.ts](create-reservation.use-case.unit.test.ts), one per acceptance criterion.

## How it runs

```mermaid
%%{init: {"sequence": {"mirrorActors": false}}}%%
sequenceDiagram
    participant Channel as Entry point (HTTP, MCP)
    participant UseCase as CreateReservationUseCase
    participant Catalog as RestaurantCatalogPort
    participant History as NoShowHistoryPort
    participant Repository as ReservationRepository

    Channel->>UseCase: execute(command)
    Note over UseCase: assertMayActFor, PartySize.of
    UseCase->>Catalog: findBookableRestaurant(restaurantId)
    Note over UseCase: assertBookableTime, assertWithinOpenShift
    UseCase->>History: findNoShowCount(customerId)
    Note over UseCase: assertCustomerCanBook
    UseCase->>Repository: findActiveOverlapping(restaurantId, slot)
    Note over UseCase: chooseTable
    UseCase->>Repository: save(reservation)
    UseCase-->>Channel: result
```

Any refusal is a domain error. Over HTTP it becomes `application/problem+json` with the status below; over MCP, a tool result with `isError` and the same `code`.

## What it checks, in order

The first check that fails stops the reservation. The request body (or tool input) is validated before any of these (400).

| Check                                             | If it fails                         | Status | Checked in                                                                                                 |
| ------------------------------------------------- | ----------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| A customer books only for themselves              | `reservation.not_yours`             | 403    | [assertMayActFor](../../domain/policies/reservation-ownership.policy.ts)                                   |
| The party size is a whole number of at least 1    | `reservation.invalid_party_size`    | 422    | [PartySize](../../domain/value-objects/party-size.ts)                                                      |
| The restaurant exists                             | `reservation.restaurant_not_found`  | 404    | [the use case](create-reservation.use-case.ts)                                                             |
| The date and time exist in the restaurant's zone  | `reservation.invalid_time`          | 422    | [toRestaurantTime](../../domain/bookable-restaurant.ts)                                                    |
| It starts in the future                           | `reservation.in_the_past`           | 422    | [assertBookableTime](../../domain/policies/reservation-time.policy.ts)                                     |
| It starts on the restaurant's slot interval       | `reservation.misaligned_start_time` | 422    | [assertBookableTime](../../domain/policies/reservation-time.policy.ts)                                     |
| It starts inside an open shift                    | `reservation.outside_open_shift`    | 422    | [assertWithinOpenShift](../../domain/policies/open-shift.policy.ts)                                        |
| The customer exists                               | `reservation.customer_not_found`    | 404    | [the use case](create-reservation.use-case.ts)                                                             |
| The customer is not blocked by no-shows           | `reservation.customer_blocked`      | 403    | [assertCustomerCanBook](../../domain/policies/no-show.policy.ts)                                           |
| Some table in the requested zone fits the party   | `reservation.party_too_large`       | 422    | [chooseTable](../../domain/policies/table-assignment.policy.ts)                                            |
| One of those tables is free for the whole slot    | `reservation.no_table_available`    | 409    | [chooseTable](../../domain/policies/table-assignment.policy.ts)                                            |
| Nobody took that table in the meantime (database) | `reservation.slot_already_taken`    | 409    | [the repository](../../infrastructure/postgres/prisma-reservation.repository.ts), by a database constraint |

The rules behind these checks: [domain.md](../../../../../../../docs/context/domain.md#business-rules).
