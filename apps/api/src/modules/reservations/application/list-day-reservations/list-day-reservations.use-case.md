# List day reservations

Lists the reservations of a restaurant that start on a day, with who booked, for staff to run the floor and mark no-shows.

- **Who:** staff and managers of the restaurant. Customers and service accounts are refused.
- **Entry points:** `GET /restaurants/:restaurantId/reservations?date=YYYY-MM-DD`. There is no MCP tool.
- **Changes:** nothing.
- **Scenarios:** [list-day-reservations.use-case.unit.test.ts](list-day-reservations.use-case.unit.test.ts), one per acceptance criterion.

The day is the restaurant's local day, so a dinner at 23:30 local time belongs to that day whatever the server's time zone. The customer's name, phone and no-show count come from `customers` in one call, not one per reservation. The answer carries the restaurant's no-show threshold, so the screen can say "2 of 3".

## What it checks, in order

| Check                                            | If it fails                        | Answer | Checked in                                                                                      |
| ------------------------------------------------ | ---------------------------------- | ------ | ----------------------------------------------------------------------------------------------- |
| The caller is staff or manager of the restaurant | `auth.forbidden`                   | 403    | [RestaurantAccessPolicy](../../../../interfaces/auth/authorization/restaurant-access.policy.ts) |
| The restaurant exists                            | `reservation.restaurant_not_found` | 404    | [the use case](list-day-reservations.use-case.ts)                                               |
| The date is a real calendar date                 | `reservation.invalid_time`         | 422    | [toRestaurantTime](../../domain/bookable-restaurant.ts)                                         |
