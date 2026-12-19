# Remove table

Removes a table from a restaurant, as long as no reservation to come needs it.

- **Who:** managers of that restaurant.
- **Entry points:** `DELETE /restaurants/:restaurantId/tables/:tableId`, and the MCP tool `remove_table`.
- **Changes:** the restaurant has one table less.
- **Scenarios:** [remove-table.use-case.unit.test.ts](remove-table.use-case.unit.test.ts), one per acceptance criterion.

## What it checks, in order

The first check that fails gives the answer. Over HTTP an error is `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`.

| Check                                 | If it fails                       | Answer | Checked in                                               |
| ------------------------------------- | --------------------------------- | ------ | -------------------------------------------------------- |
| The restaurant exists                 | `restaurant.not_found`            | 404    | [the use case](remove-table.use-case.ts)                 |
| The table is in the restaurant        | `table.not_found`                 | 404    | [the use case](remove-table.use-case.ts)                 |
| No active reservation to come uses it | `table.has_upcoming_reservations` | 409    | [table.policy.ts](../../domain/policies/table.policy.ts) |

The reservations are asked from the `reservations` module, through [TableUsagePort](../../domain/ports/table-usage.port.ts) ([API ADR 0009 Modules that need each other](../../../../../docs/adrs/0009-modules-that-need-each-other.md)). A caller who is not a manager of the restaurant is refused before this runs.
