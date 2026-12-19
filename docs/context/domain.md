# Domain

## Why it exists

Restaurants lose money on two things: empty tables nobody could book, and booked tables nobody showed up for. Xantar lets customers book a table on their own, through any channel (web, chat, a voice agent), while the restaurant keeps control of its shifts and its tables, and stops repeat no-shows from booking again.

## Who is involved

| Actor               | Role       | Where it applies   | What they do                                                                                                   |
| ------------------- | ---------- | ------------------ | -------------------------------------------------------------------------------------------------------------- |
| **Customer**        | `customer` | Every restaurant   | Checks availability, books, changes and cancels their own reservations.                                        |
| **Staff**           | `staff`    | Its own restaurant | Works the floor: sees the day's reservations, books for any customer, cancels any reservation, marks no-shows. |
| **Manager**         | `manager`  | Its own restaurant | Everything staff does, plus managing shifts and tables.                                                        |
| **Service account** | `agent`    | Every restaurant   | A machine client (MCP client, voice agent) acting on behalf of a customer.                                     |

A person can be staff or manager in several restaurants, and a customer in all the others.

## Glossary

The ubiquitous language. Code uses these exact words, never the ones in "Not": `pnpm lint` fails on them. The verb stays, and so its adjective: a customer books a table at a bookable restaurant, and the result is a reservation.

| Term                     | Meaning                                                                                                        | Not                                  |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| **Restaurant**           | A venue with its own IANA time zone (e.g. `Europe/Madrid`), shifts, tables and settings.                       |                                      |
| **Shift**                | A weekly opening window on a given weekday, in the restaurant's local time (e.g. Tuesday lunch 13:00–16:00).   | `opening hours`                      |
| **Table**                | Anything a party sits at, with a code (`T1`), a capacity and a zone. A bar seat is a table of 1 or 2.          |                                      |
| **Zone**                 | Where a table is: `dining_room`, `terrace` or `bar`.                                                           |                                      |
| **Party size**           | How many people the reservation is for.                                                                        |                                      |
| **Reservation**          | A party booked at one table for a time slot.                                                                   | `booking`, `bookings`                |
| **Time slot**            | `[start, end)`: a half-open interval. `end = start + reservation duration`.                                    |                                      |
| **Reservation duration** | Fixed time a table is held. 90 minutes by default, configurable per restaurant.                                |                                      |
| **Slot interval**        | Start times are aligned to it. 15 minutes by default, configurable per restaurant.                             |                                      |
| **No-show**              | A confirmed reservation whose party never arrived. Counts against the customer.                                |                                      |
| **No-show threshold**    | How many no-shows block a customer from booking. 3 by default, configurable per restaurant.                    |                                      |
| **Customer**             | The person a reservation belongs to, with their phone and no-show history. May or may not have a user account. | `guest`, `guests`, `diner`, `diners` |

## Keeping the language

These are the words the restaurant sector uses for these things, not literal translations or invented ones: a restaurant has shifts and tables, a party asks for a reservation, and a customer who never arrives is a no-show. When two words compete, the usual one in the sector wins.

Synonyms still creep in, so `pnpm lint` runs [`check-domain-language.mjs`](../../scripts/check-domain-language.mjs), which fails on every word in the "Not" column. It is not perfect, and it does not try to be: it checks words, not meaning. The verb stays ("to book", "bookable"), while the same word as a noun does not ("a booking"), and it cannot tell a mistake from a legitimate use of that word somewhere else. It reads prose and identifiers alike, splitting camelCase and kebab-case, but it is a net, not a proof.

The list is short on purpose. A word joins it only when a real inconsistency shows up, never just in case: banning costs little when the word means one thing here (reservation, shift) and a lot when it has a technical life of its own (the API client, the MCP client, the Prisma client), which is why "client" is not banned. Each addition is a cost-benefit call, made in the change that fixes the inconsistency.

## Reservation lifecycle

```mermaid
stateDiagram-v2
    direction LR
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

These are the business rules. Each implemented rule lives in a domain policy or entity, never in controllers or adapters. When the rule is a policy, its name links to it.

1. **[Open shift](../../apps/api/src/modules/reservations/domain/policies/open-shift.policy.ts)** _([tests](../../apps/api/src/modules/reservations/domain/policies/open-shift.policy.unit.test.ts))_. A reservation's start time must fall inside an open shift of the restaurant. Only the start counts: a 15:30 reservation in a 13:00–16:00 shift is valid even though it ends at 17:00.
2. **[Smallest table that fits](../../apps/api/src/modules/reservations/domain/policies/table-assignment.policy.ts)** _([tests](../../apps/api/src/modules/reservations/domain/policies/table-assignment.policy.unit.test.ts))_. The reservation gets the smallest free table whose capacity is at least the party size. Ties are broken by table code, ascending. If the customer asked for a zone, only tables in that zone are considered.
3. **[Who may act](../../apps/api/src/modules/reservations/domain/policies/reservation-ownership.policy.ts)** _([tests](../../apps/api/src/modules/reservations/domain/policies/reservation-ownership.policy.unit.test.ts))_. A customer acts only on their own reservations; staff, managers and service accounts act for any customer.
4. **[Cancellation window](../../apps/api/src/modules/reservations/domain/policies/cancellation.policy.ts)** _([tests](../../apps/api/src/modules/reservations/domain/policies/cancellation.policy.unit.test.ts))_. A customer can cancel up to 2 hours before the start time.
5. **[Fixed duration](../../apps/api/src/modules/reservations/domain/value-objects/time-slot.ts)** _([tests](../../apps/api/src/modules/reservations/domain/value-objects/time-slot.unit.test.ts))_. Every reservation lasts the restaurant's reservation duration.
6. **[No-show block](../../apps/api/src/modules/reservations/domain/policies/no-show.policy.ts)** _([tests](../../apps/api/src/modules/reservations/domain/policies/no-show.policy.unit.test.ts))_. A customer whose no-show count has reached the threshold cannot book.

## Decisions on the details

Kept deliberately simple for this first iteration. Each one can be revisited. Each name links to what enforces it: a policy, or else an entity, a value object, a use case or the database. A decided rule that is not built yet has no link and says _(planned)_ after its name.

- **[Time](../../apps/api/src/shared/domain/local-date-time.ts)** _([tests](../../apps/api/src/shared/domain/local-date-time.unit.test.ts))_. Everything is stored in UTC. Shifts and user input are interpreted in the restaurant's time zone.
- **[Slots](../../apps/api/src/modules/reservations/domain/policies/reservation-time.policy.ts)** _([tests](../../apps/api/src/modules/reservations/domain/policies/reservation-time.policy.unit.test.ts))_. Start times must be aligned to the slot interval (13:00, 13:15...). Reservations in the past are rejected. No maximum reservation horizon yet.
- **[Shifts](../../apps/api/src/modules/restaurants/domain/policies/shift.policy.ts)** _([tests](../../apps/api/src/modules/restaurants/domain/policies/shift.policy.unit.test.ts))_. Weekly and recurring. A shift cannot cross midnight, and two shifts of the same weekday cannot overlap. Removing a shift does not touch the reservations already made: they keep their table. No holidays or one-off closures yet.
- **[Tables](../../apps/api/src/modules/restaurants/domain/policies/table.policy.ts)** _([tests](../../apps/api/src/modules/restaurants/domain/policies/table.policy.unit.test.ts))_. A table's code is unique in its restaurant. A table with an active reservation to come cannot be removed, and its capacity cannot go below the largest such party: the manager moves or cancels those reservations first. Tables are never combined: a party bigger than every table is rejected. No minimum party size per table. No cleanup buffer: a table freed at 14:30 can be booked at 14:30.
- **[Availability](../../apps/api/src/modules/reservations/application/check-availability/check-availability.use-case.md)** _([tests](../../apps/api/src/modules/reservations/application/check-availability/check-availability.use-case.unit.test.ts))_. Answers for one specific date, time and party size: yes or no, and why not.
- **[Cancel](../../apps/api/src/modules/reservations/domain/policies/cancellation.policy.ts)** _([tests](../../apps/api/src/modules/reservations/domain/policies/cancellation.policy.unit.test.ts))_. Customers cancel only their own reservations, within the window. Staff, managers and service accounts can cancel any reservation at any time. Only an active reservation can be cancelled. Another customer's reservation is answered as "not found", the same as one that does not exist.
- **[Modify](../../apps/api/src/modules/reservations/domain/policies/modification.policy.ts)** _([tests](../../apps/api/src/modules/reservations/domain/policies/modification.policy.unit.test.ts))_. Time and party size can change, and the date stays. The zone is only a preference when booking, so it is not kept. Customers modify only their own reservations, within the same 2-hour window. Staff and managers can modify any reservation at any time, because a customer may phone the restaurant to ask for it. Only an active reservation can be modified. Another customer's reservation is answered as "not found", as in cancel. The table is reassigned with the same rules; if nothing fits, the reservation stays as it was.
- **[No-show](../../apps/api/src/modules/reservations/domain/policies/no-show-marking.policy.ts)** _([tests](../../apps/api/src/modules/reservations/domain/policies/no-show-marking.policy.unit.test.ts))_. Only staff and managers, only on a `confirmed` reservation, only after its start time. It increments the customer's no-show count.
- **[Day reservations](../../apps/api/src/modules/reservations/application/list-day-reservations/list-day-reservations.use-case.md)** _([tests](../../apps/api/src/modules/reservations/application/list-day-reservations/list-day-reservations.use-case.unit.test.ts))_. Staff and managers see their restaurant's reservations of one day, by time, with each customer's name, phone and no-show count. The day is the restaurant's local day. Customers never see other people's reservations.
- **[No-show history](../../apps/api/src/modules/customers/application/add-no-show-to-history/add-no-show-to-history.use-case.md)** _([tests](../../apps/api/src/modules/customers/application/add-no-show-to-history/add-no-show-to-history.use-case.unit.test.ts))_. Counts forever. No expiry yet.
- **[Customers](../../apps/api/src/modules/reservations/application/create-reservation/create-reservation.use-case.ts)** _([tests](../../apps/api/src/modules/reservations/application/create-reservation/create-reservation.use-case.unit.test.ts))_. A reservation is made for a customer who already exists.
- **New customers** _(planned)_. Registering a new customer while they book comes later.
- **[Customer contact](../../apps/api/infrastructure/postgres/schema/customers.prisma)** _(enforced by the schema)_. Every customer has a phone: without it the restaurant cannot reach them, and a repeat no-show could come back as a "new" customer. Email is optional. A user account is optional too, so staff and service accounts can book for people who never signed up.
- **[Concurrency](../../apps/api/infrastructure/postgres/migrations/20261205000000_init/migration.sql)** _([tests](../../apps/api/src/modules/reservations/infrastructure/postgres/prisma-reservation.repository.integration.test.ts))_. The domain checks availability before saving, and the database rejects overlapping active reservations on the same table as a safety net.
