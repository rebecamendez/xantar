# Add shift

Adds a weekly opening window to a restaurant, such as Tuesday lunch from 13:00 to 16:00, so reservations can start inside it.

- **Who:** managers of that restaurant.
- **Entry points:** `POST /restaurants/:restaurantId/shifts`, and the MCP tool `add_shift`.
- **Changes:** the restaurant has one more shift. Availability and new reservations use it right away.
- **Scenarios:** [add-shift.use-case.unit.test.ts](add-shift.use-case.unit.test.ts), one per acceptance criterion.

## What it checks, in order

The first check that fails gives the answer. Over HTTP an error is `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`.

| Check                                                  | If it fails            | Answer | Checked in                                               |
| ------------------------------------------------------ | ---------------------- | ------ | -------------------------------------------------------- |
| The restaurant exists                                  | `restaurant.not_found` | 404    | [the use case](add-shift.use-case.ts)                    |
| It closes after it opens, so it never crosses midnight | `shift.invalid_hours`  | 422    | [assertShiftFits](../../domain/policies/shift.policy.ts) |
| It does not overlap another shift of the same weekday  | `shift.overlaps`       | 409    | [assertShiftFits](../../domain/policies/shift.policy.ts) |

A shift that starts when another ends is fine. A caller who is not a manager of the restaurant is refused before this runs, with a 403 whether the restaurant exists or not.
