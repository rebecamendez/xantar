# Domain

## Why it exists

Restaurants lose money on two things: empty tables nobody could book, and booked tables nobody showed up for. Xantar lets customers book a table on their own, through any channel (web, chat, a voice agent), while the restaurant keeps control of its shifts and its tables, and stops repeat no-shows from booking again.

## Who is involved

| Actor               | What they do                                                                      |
| ------------------- | --------------------------------------------------------------------------------- |
| **Customer**        | Checks availability, books, changes and cancels their own reservations.           |
| **Staff**           | Works the floor: books for any customer, cancels any reservation, marks no-shows. |
| **Manager**         | Everything staff does, plus managing shifts and tables.                           |
| **Service account** | A machine client (MCP client, voice agent) acting on behalf of a customer.        |

Roles are per restaurant: the same person can be a manager in one restaurant and a customer in another.

## Glossary

The ubiquitous language. Code uses these exact words, never the ones in "Not": `pnpm lint` fails on them. The verb stays: a customer books a table, and the result is a reservation.

| Term                     | Meaning                                                                                                        | Not                        |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- | -------------------------- |
| **Restaurant**           | A venue with its own IANA time zone (e.g. `Europe/Madrid`), shifts, tables and settings.                       |                            |
| **Shift**                | A weekly opening window on a given weekday, in the restaurant's local time (e.g. Tuesday lunch 13:00–16:00).   | `opening hours`            |
| **Table**                | Anything a party sits at, with a code (`T1`), a capacity and a zone. A bar seat is a table of 1 or 2.          |                            |
| **Zone**                 | Where a table is: `dining_room`, `terrace` or `bar`.                                                           |                            |
| **Party size**           | How many people the reservation is for.                                                                        |                            |
| **Reservation**          | A party booked at one table for a time slot.                                                                   | `booking`, `bookings`      |
| **Time slot**            | `[start, end)`: a half-open interval. `end = start + reservation duration`.                                    |                            |
| **Reservation duration** | Fixed time a table is held. 90 minutes by default, configurable per restaurant.                                |                            |
| **Slot interval**        | Start times are aligned to it. 15 minutes by default, configurable per restaurant.                             |                            |
| **No-show**              | A confirmed reservation whose party never arrived. Counts against the customer.                                |                            |
| **No-show threshold**    | How many no-shows block a customer from booking. 3 by default, configurable per restaurant.                    |                            |
| **Customer**             | The person a reservation belongs to, with their phone and no-show history. May or may not have a user account. | `guest`, `guests`, `diner` |

## Reservation lifecycle

```mermaid
stateDiagram-v2
    [*] --> confirmed: create
    pending --> confirmed: (future: manual approval)
    confirmed --> confirmed: modify
    confirmed --> cancelled: cancel
    confirmed --> no_show: mark no-show
    cancelled --> [*]
    no_show --> [*]
```

`pending` exists in the model but no use case produces it yet: table assignment is automatic, so a new reservation is `confirmed` straight away.

## Business rules

These are the real logic of the system. Each one lives in a domain policy or entity, never in controllers or adapters.

1. **Open shift.** A reservation's start time must fall inside an open shift of the restaurant. Only the start counts: a 15:30 reservation in a 13:00–16:00 shift is valid even though it ends at 17:00.
2. **Smallest table that fits.** The reservation gets the smallest free table whose capacity is at least the party size. Ties are broken by table code, ascending. If the customer asked for a zone, only tables in that zone are considered.
3. **Cancellation window.** A customer can cancel up to 2 hours before the start time.
4. **Fixed duration.** Every reservation lasts the restaurant's reservation duration.
5. **No-show block.** A customer whose no-show count has reached the threshold cannot book.

## Decisions on the details

Kept deliberately simple for this first iteration. Each one can be revisited.

- **Time.** Everything is stored in UTC. Shifts and user input are interpreted in the restaurant's time zone.
- **Slots.** Start times must be aligned to the slot interval (13:00, 13:15...). Reservations in the past are rejected. No maximum booking horizon yet.
- **Shifts.** Weekly and recurring. A shift cannot cross midnight. No holidays or one-off closures yet.
- **Tables.** Tables are never combined: a party bigger than every table is rejected. No minimum party size per table. No cleanup buffer: a table freed at 14:30 can be booked at 14:30.
- **Availability.** Answers for one specific date, time and party size: yes or no, and why not.
- **Cancel.** Customers cancel only their own reservations, within the window. Staff and managers can cancel any reservation at any time.
- **Modify.** Time and party size can change, within the same 2-hour window. The table is reassigned with the same rules; if nothing fits, the reservation stays as it was.
- **No-show.** Only staff and managers, only on a `confirmed` reservation, only after its start time. It increments the customer's no-show count.
- **No-show history.** Counts forever. No expiry yet.
- **Customers.** A reservation is made for a customer who already exists. Registering a new customer while they book comes later.
- **Customer contact.** Every customer has a phone: without it the restaurant cannot reach them, and a repeat no-show could come back as a "new" customer. Email is optional. A user account is optional too, so staff and service accounts can book for people who never signed up.
- **Concurrency.** The domain checks availability before saving, and the database rejects overlapping active reservations on the same table as a safety net.
