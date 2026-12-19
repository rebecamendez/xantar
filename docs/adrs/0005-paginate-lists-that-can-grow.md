# 0005. Paginate lists that can grow

- Status: accepted
- Date: 2026-12-19

## Context

A list that returns everything gets slower as its data grows, and a customer's reservations only grow. Both apps are affected: the API decides what a list returns, and the web decides how it shows more. Lists bounded by the business, such as one restaurant's day, never grow past a few dozen rows.

## Decision

Every list endpoint is **paginated or declared bounded**, never left open by accident.

- **Paginated:** a list whose size grows with the history of a person or a restaurant.
- **Bounded:** a list the business itself limits. It is declared in the API's [fitness test](../../apps/api/src/interfaces/http/openapi/list-pagination.fitness.e2e.test.ts) with the reason, so adding a list forces the choice.

Pagination is by **cursor**, not by `offset`:

- The request takes `limit` (20 by default, 50 at most, more is a 400) and `cursor`.
- The response is the list plus `nextCursor`, `null` on the last page. There is no total: it costs a query and changes while the person browses.
- The cursor is opaque to the client. It holds the sort key plus the id, so the order is stable. An invalid one is a 400 with its own `code`.
- The database does the work: the query filters by the cursor, orders and limits. Slicing a full list in memory is the last option, justified and agreed first.
- When a list has two natural orders, it takes a filter and each side has its own order and cursor.

A first page, and the next one with the `nextCursor` it returned:

```http
GET /reservations?limit=2
200 { "reservations": [{ "id": "r1" }, { "id": "r2" }], "nextCursor": "eyJzIjoiMjAzMC0wNi0xNVQxOTowMDowMFoiLCJpIjoicjIifQ" }

GET /reservations?limit=2&cursor=eyJzIjoiMjAzMC0wNi0xNVQxOTowMDowMFoiLCJpIjoicjIifQ
200 { "reservations": [{ "id": "r3" }], "nextCursor": null }
```

The web loads more as the person scrolls:

- It loads the next page when the end of the list comes into view.
- A "Show more" button is always there, for keyboard and screen reader users, and the number of items added is announced with `aria-live`.

## Consequences

- A new list endpoint cannot ship without the choice: the [fitness test](../../apps/api/src/interfaces/http/openapi/list-pagination.fitness.e2e.test.ts) fails until it is paginated or declared bounded.
- No row repeats or is skipped when data changes while someone browses.
- A client cannot jump to page N or show "page 2 of 7". Nothing here needs it.

## Alternatives

- `offset` and `limit`: simple and allows jumping to a page, but a reservation made while browsing repeats or skips rows.
- Paginate only when a list becomes slow: the contract changes after clients depend on it.
- Numbered pages in the web: needs a total and suits search results, not a history.
