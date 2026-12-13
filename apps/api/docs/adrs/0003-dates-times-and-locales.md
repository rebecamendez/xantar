# 0003. Dates, times and locales

- Status: accepted
- Date: 2026-12-06

## Context

Dates and times are where reservation systems break, and Xantar should work in any country and language. The trap is mixing two kinds of value:

- **An instant**: one exact moment, the same everywhere. "19:00 UTC."
- **A local date and time**: what the clock says in one place. "Saturday at 21:00 at Casa Xantar."

A customer books in local time. Asking the client for UTC would make it handle the restaurant's time zone and daylight saving, and it would get them wrong.

## Decision

Instants travel in UTC. What people mean locally travels as a local date and time, read in the restaurant's time zone. The API returns data, never text formatted or translated for people.

| Value              | Format                       | Example                                    |
| ------------------ | ---------------------------- | ------------------------------------------ |
| Instant            | RFC 3339 in UTC              | `"startsAt": "2030-06-15T19:00:00Z"`       |
| Local date         | ISO 8601                     | `"date": "2030-06-15"`                     |
| Local time         | ISO 8601                     | `"time": "21:00"`                          |
| Time zone          | IANA name                    | `"timeZone": "Europe/Madrid"`              |
| Weekday            | ISO 8601, 1 = Monday         | `"weekday": 6`                             |
| Duration           | Whole minutes                | `"reservationDurationMinutes": 90`         |
| Phone              | E.164                        | `"phone": "+34600000101"`                  |
| Message for people | A stable `code` to translate | `"code": "reservation.outside_open_shift"` |

A reservation, end to end:

```
the customer asks for  Saturday 2030-06-15 at 21:00
the client sends    date 2030-06-15, time 21:00
the API stores      2030-06-15T19:00:00Z        (21:00 in Europe/Madrid, as UTC)
the API returns     that instant, plus date, time and timeZone
the client shows    "Sat, Jun 15, 9:00 PM" or "sáb, 15 jun, 21:00", with Intl
```

All conversions go through `src/shared/domain/local-date-time.ts`.

We rejected sending everything in UTC (every client would have to convert) and offsets such as `+02:00` (right for one date only, wrong after the clocks change).

## Consequences

- Adding a language or a country needs no API change: clients format with the user's locale.
- Every restaurant needs a valid IANA time zone. Shifts are stored in local time, since "we open at 20:30" does not move when the clocks change.
- If a country changes its daylight saving rules, future reservations already stored in UTC would shift. It is rare, so we accept it.
