# Get restaurant setup

Shows a restaurant's shifts and tables, each with its id, so a manager can see what to change.

- **Who:** a manager of the restaurant. Anyone else gets the same "not found" as for a restaurant that does not exist.
- **Entry points:** the MCP tool `get_restaurant_setup` and `GET /restaurants/{restaurantId}`.
- **Changes:** nothing.
- **Scenarios:** [get-restaurant-setup.use-case.unit.test.ts](get-restaurant-setup.use-case.unit.test.ts), one per acceptance criterion.

## What it checks, in order

The first check that fails gives the answer. Over HTTP an error is `application/problem+json` with its status, over MCP a tool result with `isError` and the same `code`.

| Check                 | If it fails            | Answer | Checked in                                       |
| --------------------- | ---------------------- | ------ | ------------------------------------------------ |
| The restaurant exists | `restaurant.not_found` | 404    | [the use case](get-restaurant-setup.use-case.ts) |

A caller who is not a manager of the restaurant is refused before this runs, with a 403 whether the restaurant exists or not.
