# Modify reservation

Changes the time and the party size of a reservation. The date stays, and the table is assigned again with the same rules as creating one. If nothing fits, the reservation stays as it was.

- **Who:** customers (their own, up to 2 hours before it starts), staff and managers (any, at any time). Service accounts may not: they get a 403.
- **Entry points:** `PATCH /restaurants/:restaurantId/reservations/:reservationId`, and the MCP tool `modify_reservation`.
- **Changes:** the reservation takes its new time, party size and table. Nothing is saved if a check fails. The reservation is locked while it changes, so a cancellation at the same moment waits and the modification then finds it cancelled.
- **Scenarios:** [modify-reservation.use-case.unit.test.ts](modify-reservation.use-case.unit.test.ts), one per acceptance criterion.

The reservation does not compete with itself: its own table counts as free when the new time overlaps the old one.

## What it checks, in order

The first check that fails gives the answer. Over HTTP an error is `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`.

| Check                                                    | If it fails                         | Answer | Checked in                                                             |
| -------------------------------------------------------- | ----------------------------------- | ------ | ---------------------------------------------------------------------- |
| The reservation exists in that restaurant                | `reservation.not_found`             | 404    | [the use case](modify-reservation.use-case.ts)                         |
| A customer owns it (staff skip this)                     | `reservation.not_found`             | 404    | [assertMayModify](../../domain/policies/modification.policy.ts)        |
| It is active (not cancelled, not a no-show)              | `reservation.not_modifiable`        | 409    | [assertMayModify](../../domain/policies/modification.policy.ts)        |
| A customer modifies it at least 2 hours before it starts | `reservation.too_late_to_modify`    | 422    | [assertMayModify](../../domain/policies/modification.policy.ts)        |
| The party size is valid                                  | `reservation.invalid_party_size`    | 422    | [PartySize](../../domain/value-objects/party-size.ts)                  |
| The new time is in the future                            | `reservation.in_the_past`           | 422    | [assertBookableTime](../../domain/policies/reservation-time.policy.ts) |
| The new time is on the restaurant's slot interval        | `reservation.misaligned_start_time` | 422    | [assertBookableTime](../../domain/policies/reservation-time.policy.ts) |
| The new time is inside an open shift                     | `reservation.outside_open_shift`    | 422    | [assertWithinOpenShift](../../domain/policies/open-shift.policy.ts)    |
| Some table fits the party                                | `reservation.party_too_large`       | 422    | [chooseTable](../../domain/policies/table-assignment.policy.ts)        |
| One of those tables is free for the whole new slot       | `reservation.no_table_available`    | 409    | [chooseTable](../../domain/policies/table-assignment.policy.ts)        |

Someone else's reservation gets the same `reservation.not_found` as one that does not exist, so nobody can tell which ids exist.
