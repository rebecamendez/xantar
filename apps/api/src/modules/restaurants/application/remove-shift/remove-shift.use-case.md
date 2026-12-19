# Remove shift

Removes a weekly opening window from a restaurant. The restaurant stops taking reservations in those hours.

- **Who:** managers of that restaurant.
- **Entry points:** `DELETE /restaurants/:restaurantId/shifts/:shiftId`, and the MCP tool `remove_shift`.
- **Changes:** the restaurant has one shift less. Reservations already made keep their table and their time: only new ones are affected.
- **Scenarios:** [remove-shift.use-case.unit.test.ts](remove-shift.use-case.unit.test.ts), one per acceptance criterion.

## What it checks, in order

The first check that fails gives the answer. Over HTTP an error is `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`.

| Check                               | If it fails       | Answer | Checked in                               |
| ----------------------------------- | ----------------- | ------ | ---------------------------------------- |
| The shift exists in that restaurant | `shift.not_found` | 404    | [the use case](remove-shift.use-case.ts) |

A caller who is not a manager of the restaurant is refused before this runs, with a 403 whether the shift exists or not.
