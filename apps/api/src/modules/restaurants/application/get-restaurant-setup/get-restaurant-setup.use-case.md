# Get restaurant setup

Shows a restaurant's shifts and tables, each with its id, so a manager can see what to change.

- **Who:** a manager of the restaurant. Anyone else gets the same "not found" as for a restaurant that does not exist.
- **Entry points:** the MCP tool `get_restaurant_setup` and `GET /restaurants/{restaurantId}`.
- **Changes:** nothing.
- **Scenarios:** [get-restaurant-setup.use-case.unit.test.ts](get-restaurant-setup.use-case.unit.test.ts), one per acceptance criterion.
