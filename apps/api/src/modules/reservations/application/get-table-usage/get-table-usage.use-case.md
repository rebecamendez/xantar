# Get table usage

Says how many active reservations still to come a table has and the largest party among them. Only the `restaurants` module asks, before it removes a table or makes it smaller.

- **Who:** no one from outside: it is an internal use case, with no HTTP endpoint or MCP tool.
- **Entry points:** [TableUsageAdapter](../../../restaurants/infrastructure/table-usage.adapter.ts) ([API ADR 0009 Modules that need each other](../../../../../docs/adrs/0009-modules-that-need-each-other.md)).
- **Changes:** nothing.
- **Scenarios:** [get-table-usage.use-case.unit.test.ts](get-table-usage.use-case.unit.test.ts), one per acceptance criterion.
