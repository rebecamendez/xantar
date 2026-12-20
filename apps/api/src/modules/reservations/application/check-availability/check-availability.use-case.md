# Check availability

Tells whether a table is free for a party on a date and time, and if not, why. It answers yes or no, never which table, and suggests no other times. It can leave one reservation out, so a reservation that is being changed does not compete with its own table.

- **Who:** anyone who may book: customers, staff, managers and service accounts.
- **Entry points:** `GET /restaurants/:restaurantId/availability`, and the MCP tool `check_availability`.
- **Changes:** nothing. It only reads.
- **Scenarios:** [check-availability.use-case.unit.test.ts](check-availability.use-case.unit.test.ts), one per acceptance criterion.

## How it runs

```mermaid
%%{init: {"sequence": {"mirrorActors": false}}}%%
sequenceDiagram
    participant Channel as Entry point (HTTP, MCP)
    participant UseCase as CheckAvailabilityUseCase
    participant Catalog as RestaurantCatalogPort
    participant Repository as ReservationRepository

    Channel->>UseCase: execute(query)
    Note over UseCase: PartySize.of
    UseCase->>Catalog: findBookableRestaurant(restaurantId)
    Note over UseCase: assertBookableTime, assertWithinOpenShift
    UseCase->>Repository: findActiveOverlapping(restaurantId, slot)
    Note over UseCase: chooseTable
    UseCase-->>Channel: available, or not and why
```

It runs the same checks as [create reservation](../create-reservation/create-reservation.use-case.md), but a check that means "no table then" is an answer, not an error: `{ available: false, reason }`, with the `code` creating the reservation would refuse with. Who the customer is plays no part, so the no-show block is left to creating the reservation.

Leaving a reservation out (`ignoreReservationId`) frees its table in the count. A customer can leave out only their own reservation: naming someone else's changes nothing and gets the usual answer, so it never says that the reservation exists. Staff and service accounts can leave out any ([chooseLeftOut](../../domain/policies/ignored-reservation.policy.ts)).

## What it checks, in order

The first check that fails gives the answer. The query (or tool input) is validated before any of these (400).

| Check                                            | If it fails                         | Answer                  | Checked in                                                             |
| ------------------------------------------------ | ----------------------------------- | ----------------------- | ---------------------------------------------------------------------- |
| The party size is a whole number of at least 1   | `reservation.invalid_party_size`    | 422                     | [PartySize](../../domain/value-objects/party-size.ts)                  |
| The restaurant exists                            | `reservation.restaurant_not_found`  | 404                     | [the use case](check-availability.use-case.ts)                         |
| The date and time exist in the restaurant's zone | `reservation.invalid_time`          | 422                     | [toRestaurantTime](../../domain/bookable-restaurant.ts)                |
| It starts in the future                          | `reservation.in_the_past`           | 200, `available: false` | [assertBookableTime](../../domain/policies/reservation-time.policy.ts) |
| It starts on the restaurant's slot interval      | `reservation.misaligned_start_time` | 200, `available: false` | [assertBookableTime](../../domain/policies/reservation-time.policy.ts) |
| It starts inside an open shift                   | `reservation.outside_open_shift`    | 200, `available: false` | [assertWithinOpenShift](../../domain/policies/open-shift.policy.ts)    |
| Some table in the requested zone fits the party  | `reservation.party_too_large`       | 200, `available: false` | [chooseTable](../../domain/policies/table-assignment.policy.ts)        |
| One of those tables is free for the whole slot   | `reservation.no_table_available`    | 200, `available: false` | [chooseTable](../../domain/policies/table-assignment.policy.ts)        |

An error is a domain error: over HTTP `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`. The rules behind these checks: [domain.md](../../../../../../../docs/context/domain.md#business-rules).
