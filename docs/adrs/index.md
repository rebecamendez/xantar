# ADRs

Architecture decisions that affect the whole repo ([which decisions](../../.claude/rules/repo-docs.md#what-goes-where)). One short file per decision: context, decision, consequences. Numbers are sequential within each scope; when an ADR is removed, renumber the remaining ADRs and update their references. A changed decision gets a new ADR that supersedes the old one.

The table lists the repo-wide ADRs. Each app numbers its own: [API ADRs](../../apps/api/docs/adrs/index.md), [Web ADRs](../../apps/web/docs/adrs/index.md).

| #                                            | Decision                                           | Status                                  |
| -------------------------------------------- | -------------------------------------------------- | --------------------------------------- |
| [0001](0001-trunk-based-development.md)      | Trunk-based development with squash merges         | accepted                                |
| [0002](0002-per-app-rules-docs-and-adrs.md)  | Per-app rules, docs and ADRs in the monorepo       | accepted, rules part superseded by 0003 |
| [0003](0003-rules-in-claude-rules.md)        | Rules in .claude/rules, scoped by paths            | accepted                                |
| [0004](0004-test-levels.md)                  | Test levels and where the acceptance criteria live | accepted                                |
| [0005](0005-paginate-lists-that-can-grow.md) | Paginate lists that can grow                       | accepted                                |
