# Cancel reservation

Cancels a reservation and frees its table. A customer cancels their own up to 2 hours before it starts; staff, managers and service accounts cancel any, at any time.

- **Who:** anyone who may book: customers (their own), staff, managers and service accounts.
- **Entry points:** `POST /restaurants/:restaurantId/reservations/:reservationId/cancel`, and the MCP tool `cancel_reservation`.
- **Changes:** the reservation becomes `cancelled`, so it no longer holds its table. The reservation is locked while it changes, so a modification at the same moment waits and sees it cancelled.
- **Scenarios:** [cancel-reservation.use-case.unit.test.ts](cancel-reservation.use-case.unit.test.ts), one per acceptance criterion.

## What it checks, in order

The first check that fails gives the answer. Over HTTP an error is `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`.

| Check                                                     | If it fails                      | Answer | Checked in                                                      |
| --------------------------------------------------------- | -------------------------------- | ------ | --------------------------------------------------------------- |
| The reservation exists in that restaurant                 | `reservation.not_found`          | 404    | [the use case](cancel-reservation.use-case.ts)                  |
| A customer owns it (staff and service accounts skip this) | `reservation.not_found`          | 404    | [assertMayCancel](../../domain/policies/cancellation.policy.ts) |
| It is active (not cancelled, not a no-show)               | `reservation.not_cancellable`    | 409    | [assertMayCancel](../../domain/policies/cancellation.policy.ts) |
| A customer cancels at least 2 hours before it starts      | `reservation.too_late_to_cancel` | 422    | [assertMayCancel](../../domain/policies/cancellation.policy.ts) |

Someone else's reservation gets the same `reservation.not_found` as one that does not exist, so nobody can tell which ids exist. That is why this use case does not use `assertMayActFor`, which answers 403 `reservation.not_yours`.
