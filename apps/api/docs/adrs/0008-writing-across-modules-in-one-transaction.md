# 0008. Writing across modules in one transaction

- Status: accepted
- Date: 2026-12-19

## Context

Marking a no-show changes two modules: `reservations` marks the reservation and `customers` adds one to the customer's count. A module never touches another module's tables, so the second write goes through the other module's use case. If the first write succeeds and the second fails, the reservation says no-show and the customer's count is wrong, and nothing fixes it later. The count decides whether a customer can book, so a lost count lets a customer skip the limit.

Everything lives in one Postgres database ([API ADR 0001: Relational database for reservations](0001-relational-database.md)), so one transaction can cover both writes.

## Decision

- **A `UnitOfWork` port in `shared`.** A use case that must change two modules together runs its work inside `unitOfWork.run(...)`. The Prisma adapter opens one transaction and keeps it in an `AsyncLocalStorage`.
- **Repositories write through `PrismaService.client`.** It is the open transaction when there is one, and the plain client when there is not, so a repository does not know whether it is inside one. A nested `run` joins the open transaction.
- **The reservation is locked while it is marked** (`SELECT ... FOR UPDATE`), so two staff marking it at once cannot both count: the second waits and finds it already a no-show.
- **The count goes up with one atomic `UPDATE ... SET no_show_count = no_show_count + 1`**, never read and written back, so two no-shows of one customer at once both count.
- **Modules stay apart:** `reservations` calls `customers` only through its use case (`AddNoShowToHistoryUseCase`), behind the `NoShowHistoryPort` it already had.

### How it works

```ts
// The use case: everything inside `run` is one transaction.
return this.unitOfWork.run(async () => {
  const reservation = await this.reservations.findByIdForUpdate(id); // locks the row
  await this.reservations.save(reservation.markNoShow());            // reservations table
  await this.noShowHistory.addNoShow(customerId);                    // customers table, via its use case
}); // commit here, or rollback if anything above threw

// PrismaService: opens the transaction and remembers it for the whole async call.
public runInTransaction<T>(work: () => Promise<T>): Promise<T> {
  if (this.transaction.getStore()) return work(); // already inside one: join it
  return this.$transaction((tx) => this.transaction.run(tx, work)); // AsyncLocalStorage
}

// Every repository: asks for the client, never opens a transaction itself.
get client() {
  return this.transaction.getStore() ?? this.self; // the open transaction, or the plain client
}
```

## Consequences

- Two modules can change together without sharing tables, as long as they share the database. Moving a module to its own database later means replacing this use with an outbox or a saga, and this ADR with another.
- Only a use case that needs it opens a unit of work. The rest keep writing as before.
- The transaction is implicit (`AsyncLocalStorage`): a repository called outside `run` writes alone, so a use case that needs atomicity must call `run`. Its integration test proves the rollback.

## Alternatives

- Save the reservation, then add to the count, with no transaction: simplest, but a failure between the two leaves the data wrong for good.
- Pass a transaction object through every port: explicit, but it leaks Prisma into the domain's ports and every signature.
- Let `reservations` update the customers table itself: breaks the module boundary that dependency-cruiser enforces.
