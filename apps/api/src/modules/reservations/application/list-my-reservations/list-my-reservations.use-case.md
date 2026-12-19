# List my reservations

Lists a customer's own reservations, in every restaurant, a page at a time, so they can see them and cancel one.

- **Who:** a signed-in user with a customer record. Staff and managers use it as customers, with their own reservations only. A service account's key does not authenticate here: it gets 401.
- **Entry points:** `GET /reservations`. There is no MCP tool: nothing asks for one yet.
- **Changes:** nothing. It only reads.
- **Scenarios:** [list-my-reservations.use-case.unit.test.ts](list-my-reservations.use-case.unit.test.ts), one per acceptance criterion.

## What it returns

One page of reservations, by cursor ([ADR 0005 Paginate lists that can grow](../../../../../../../docs/adrs/0005-paginate-lists-that-can-grow.md)). Each item has the restaurant's name, the date and time in the restaurant's time zone, the party size, the status and the table. Cancelled and no-show reservations are listed too.

- `when=upcoming` (the default): those that start from now, the soonest first. `when=past`: those that started before now, the most recent first.
- `limit` is 20 by default and 50 at most. `nextCursor` is `null` on the last page; otherwise the caller sends it back as `cursor` for the next one.

## What it checks

It reads no one else's data: the customer comes from the token, never from the request.

| Check                                       | If it fails                 | Answer | Checked in                                                                                  |
| ------------------------------------------- | --------------------------- | ------ | ------------------------------------------------------------------------------------------- |
| The caller is signed in                     | `auth.unauthenticated`      | 401    | the global authentication guard                                                             |
| The caller is a user with a customer record | `auth.forbidden`            | 403    | [MyReservationsPolicy](../../../../interfaces/auth/authorization/my-reservations.policy.ts) |
| The cursor is one this API issued           | `pagination.invalid_cursor` | 400    | [decodeCursor](../../../../shared/domain/page.ts)                                           |
