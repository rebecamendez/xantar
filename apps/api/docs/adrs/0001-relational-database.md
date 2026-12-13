# 0001. Relational database for reservations

- Status: accepted
- Date: 2026-12-05

## Context

Restaurants, shifts, tables, customers and reservations have clear relationships. The database must also enforce the domain rule that no two active reservations on the same table may overlap, including when requests run concurrently. A relational database fits these relationships and supports the integrity constraint. A document-oriented NoSQL database such as Firestore is an alternative, but is not the model chosen for this data.

## Decision

Use a relational database. For this application, use Postgres with Prisma. Postgres guarantees the overlap rule with an exclusion constraint (`btree_gist`) on table and time range, added in a hand-written SQL migration because Prisma cannot model it.

## Consequences

- The database itself rejects two reservations for one table at once, whatever the application does. The domain still checks availability first; the constraint is the safety net.
- Relational data and integrity constraints fit the domain.
- We run and pay for a database server (Cloud SQL in production).
- Some schema lives outside Prisma's model, so the manual migration must be kept in mind.
