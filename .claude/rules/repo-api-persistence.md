---
paths:
  - 'apps/api/infrastructure/postgres/**'
  - 'apps/api/src/**/postgres/**'
  - 'apps/api/src/modules/*/domain/**'
---

# repo-api-persistence

## Context

A database column holds a value or `NULL`; it has no `undefined`. Prisma treats `undefined` as "leave this out": in `data` it silently skips the write, and in `where` it drops the filter, so a `deleteMany` or `updateMany` can hit every row. These rules keep `undefined` out of every query. The others keep stored data loadable: the database refuses what the domain could not load, migrations bring old rows along, and `toDomain` checks invariants but not the rules for new actions. The guard test lives in `apps/api/src/shared/infrastructure/postgres/prisma.service.integration.test.ts`.

## Rules

- [MUST] model a value that may be missing as `T | null` in domain types that get persisted, never as an optional `?:` property. { repo-api-persistence.null-not-optional }
- [MUST] type `toPersistence` with the generated row type (`Omit<Row, 'createdAt' | 'updatedAt'>`), so every column must be set to a value or `null`. { repo-api-persistence.row-typed-mapping }
- [MUST] keep the `strictUndefinedChecks` preview feature on in the Prisma generator: an `undefined` argument then throws instead of being dropped. { repo-api-persistence.strict-undefined }
- [MUST] use `Prisma.skip` when a query leaves a field out on purpose, never `undefined`. { repo-api-persistence.explicit-skip }
- [MUST] give every column the strictest type the database allows: an enum for a closed set, `NOT NULL` unless the domain says `T | null`, `@db.Uuid` for ids, `Timestamptz` for instants, and a `CHECK` for each invariant a type cannot hold (`ends_at > starts_at`, `party_size > 0`). The database then refuses a value the domain could not load. { repo-api-persistence.strict-columns }
- [MUST] when a change narrows what the domain accepts (an enum value removed, a column made required, a range tightened), migrate the existing rows in the same PR's migration: convert them, or fail the migration if they cannot be. A stored row the code no longer understands breaks every read of it. { repo-api-persistence.migrate-existing-rows }
- [MUST] rebuild an aggregate in `toDomain` through its `restore` and its value objects' factories, which check the invariants that always hold (a slot ends after it starts). Never apply creation policies there (the maximum party size, opening hours): a row stored under an older rule must still load. { repo-api-persistence.restore-checks-invariants }
