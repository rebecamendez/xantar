# Update table

Changes a table's code, capacity or zone.

- **Who:** managers of that restaurant.
- **Entry points:** `PUT /restaurants/:restaurantId/tables/:tableId`, and the MCP tool `update_table`.
- **Changes:** the table has its new values. Reservations keep it.
- **Scenarios:** [update-table.use-case.unit.test.ts](update-table.use-case.unit.test.ts), one per acceptance criterion.

## What it checks, in order

The first check that fails gives the answer. Over HTTP an error is `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`.

| Check                                                           | If it fails                        | Answer | Checked in                                               |
| --------------------------------------------------------------- | ---------------------------------- | ------ | -------------------------------------------------------- |
| The restaurant exists                                           | `restaurant.not_found`             | 404    | [the use case](update-table.use-case.ts)                 |
| The table is in the restaurant                                  | `table.not_found`                  | 404    | [the use case](update-table.use-case.ts)                 |
| No other table has the code                                     | `table.code_taken`                 | 409    | [table.policy.ts](../../domain/policies/table.policy.ts) |
| A smaller capacity still seats every active reservation to come | `table.too_small_for_reservations` | 409    | [table.policy.ts](../../domain/policies/table.policy.ts) |

The reservations are asked from the `reservations` module, through [TableUsagePort](../../domain/ports/table-usage.port.ts) ([API ADR 0009 Modules that need each other](../../../../../docs/adrs/0009-modules-that-need-each-other.md)). A caller who is not a manager of the restaurant is refused before this runs.
