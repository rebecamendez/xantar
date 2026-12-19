# Add table

Adds a table to a restaurant: a code, how many people it seats and its zone. It can be booked from then on.

- **Who:** managers of that restaurant.
- **Entry points:** `POST /restaurants/:restaurantId/tables`, and the MCP tool `add_table`.
- **Changes:** the restaurant has one table more.
- **Scenarios:** [add-table.use-case.unit.test.ts](add-table.use-case.unit.test.ts), one per acceptance criterion.

## What it checks, in order

The first check that fails gives the answer. Over HTTP an error is `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`.

| Check                       | If it fails            | Answer | Checked in                                               |
| --------------------------- | ---------------------- | ------ | -------------------------------------------------------- |
| The restaurant exists       | `restaurant.not_found` | 404    | [the use case](add-table.use-case.ts)                    |
| No other table has the code | `table.code_taken`     | 409    | [table.policy.ts](../../domain/policies/table.policy.ts) |

A caller who is not a manager of the restaurant is refused before this runs.
