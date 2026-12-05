---
paths:
  - 'apps/api/infrastructure/postgres/**'
  - 'apps/api/src/**/postgres/**'
  - 'apps/api/src/modules/*/domain/**'
---

# repo-api-persistence

## Context

A database column holds a value or `NULL`; it has no `undefined`. Prisma treats `undefined` as "leave this out": in `data` it silently skips the write, and in `where` it drops the filter, so a `deleteMany` or `updateMany` can hit every row. These rules keep `undefined` out of every query. The guard test lives in `apps/api/src/shared/infrastructure/postgres/prisma.service.integration.test.ts`.

## Rules

- [MUST] model a value that may be missing as `T | null` in domain types that get persisted, never as an optional `?:` property. { repo-api-persistence.null-not-optional }
- [MUST] type `toPersistence` with the generated row type (`Omit<Row, 'createdAt' | 'updatedAt'>`), so every column must be set to a value or `null`. { repo-api-persistence.row-typed-mapping }
- [MUST] keep the `strictUndefinedChecks` preview feature on in the Prisma generator: an `undefined` argument then throws instead of being dropped. { repo-api-persistence.strict-undefined }
- [MUST] use `Prisma.skip` when a query leaves a field out on purpose, never `undefined`. { repo-api-persistence.explicit-skip }
