# 0008. Writing across modules in one transaction

- Status: accepted
- Date: 2026-12-19

## Context

Marking a no-show changes two modules: `reservations` marks the reservation and `customers` adds one to the customer's count. A module never touches another module's tables, so the second write goes through the other module's use case. If the first write succeeds and the second fails, the reservation says no-show and the customer's count is wrong, and nothing fixes it later. The count decides whether a customer can book, so a lost count lets a customer skip the limit.

Everything lives in one Postgres database ([API ADR 0001: Relational database for reservations](0001-relational-database.md)), so one transaction can cover both writes.

## Decision

A `UnitOfWork` port in `shared` runs a use case's work in one Postgres transaction. Repositories join it without knowing:

```ts
// Use case: one transaction around both writes.
return this.unitOfWork.run(async () => {
  const reservation = await this.reservations.findByIdForUpdate(id); // locks the row
  await this.reservations.save(reservation.markNoShow());
  await this.noShowHistory.addNoShow(customerId); // customers, through its use case
}); // commit, or rollback if anything threw

// PrismaService: remembers the transaction for the whole async call.
public runInTransaction<T>(work: () => Promise<T>): Promise<T> {
  if (this.transaction.getStore()) return work(); // nested: join it
  return this.$transaction((tx) => this.transaction.run(tx, work));
}

// Repositories only ask for the client, so they never open a transaction.
get client() {
  return this.transaction.getStore() ?? this.self;
}
```

- **The reservation is locked** while it is marked, so two staff marking it at once cannot both count: the second waits and finds it already a no-show.
- **The count goes up with one atomic `UPDATE ... SET no_show_count = no_show_count + 1`**, so two no-shows of one customer at once both count.
- **Modules stay apart:** `reservations` reaches `customers` only through `AddNoShowToHistoryUseCase`, behind its `NoShowHistoryPort`.

## Consequences

- Two modules can change together without sharing tables, as long as they share the database. Moving one to its own database means an outbox or a saga, and another ADR.
- Only a use case that needs it opens a unit of work. The rest write as before.
- The transaction is implicit: a repository called outside `run` writes alone. The integration test proves the rollback.

## Alternatives

- Save the reservation, then add to the count, with no transaction: simplest, but a failure between the two leaves the data wrong for good.
- Pass a transaction object through every port: explicit, but it leaks Prisma into the domain's ports and every signature.
- Let `reservations` update the customers table itself: breaks the module boundary that dependency-cruiser enforces.
