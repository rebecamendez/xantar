# API ADRs

Architecture decisions specific to the API ([which decisions](../../../../.claude/rules/repo-docs.md#what-goes-where)), numbered independently from the [repo-wide ADRs](../../../../docs/adrs/index.md).

An alternative that could be the better answer later is marked with 🎯 and `(to revisit)`, and says what would trigger the change.

| #                                                         | Decision                                               | Status             |
| --------------------------------------------------------- | ------------------------------------------------------ | ------------------ |
| [0001](0001-relational-database.md)                       | Relational database for reservations                   | accepted           |
| [0002](0002-verify-tokens-no-user-management.md)          | Verify tokens, no user management yet                  | accepted           |
| [0003](0003-dates-times-and-locales.md)                   | Dates, times and locales                               | accepted           |
| [0004](0004-validation-libraries.md)                      | class-validator for HTTP DTOs, Zod for everything else | superseded by 0006 |
| [0005](0005-mcp-with-nestjs-mcp.md)                       | MCP channel with `@nestjs/mcp`                         | accepted           |
| [0006](0006-zod-for-every-dto.md)                         | Zod for every DTO                                      | accepted           |
| [0007](0007-logging-with-wide-events.md)                  | Logging with one wide event per request                | accepted           |
| [0008](0008-writing-across-modules-in-one-transaction.md) | Writing across modules in one transaction              | accepted           |
| [0009](0009-modules-that-need-each-other.md)              | Modules that need each other                           | accepted           |
