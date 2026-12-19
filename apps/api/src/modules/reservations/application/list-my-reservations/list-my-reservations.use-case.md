# List my reservations

Lists a customer's own reservations, in every restaurant, upcoming and past, so they can see them and cancel one.

- **Who:** a signed-in user with a customer record. Staff and managers use it as customers, with their own reservations only. A service account's key does not authenticate here: it gets 401.
- **Entry points:** `GET /reservations`. There is no MCP tool: nothing asks for one yet.
- **Changes:** nothing. It only reads.
- **Scenarios:** [list-my-reservations.use-case.unit.test.ts](list-my-reservations.use-case.unit.test.ts), one per acceptance criterion.

## What it returns

One list, earliest first, with no paging. Each item has the restaurant's name, the date and time in the restaurant's time zone, the party size, the status and the table. Cancelled and no-show reservations are listed too: the caller splits upcoming from past.

## What it checks

It reads no one else's data: the customer comes from the token, never from the request.

| Check                                       | If it fails            | Answer | Checked in                                                                                  |
| ------------------------------------------- | ---------------------- | ------ | ------------------------------------------------------------------------------------------- |
| The caller is signed in                     | `auth.unauthenticated` | 401    | the global authentication guard                                                             |
| The caller is a user with a customer record | `auth.forbidden`       | 403    | [MyReservationsPolicy](../../../../interfaces/auth/authorization/my-reservations.policy.ts) |
