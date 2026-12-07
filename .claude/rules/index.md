# Rules index

The rules of this repo. Claude Code always loads this file, and loads each rule file when you work on a file that matches its `paths`. Other agents: read the files whose paths match what you are changing.

## Where this comes from

The format comes from [ai-principles](https://github.com/rebecamendez/ai-principles), which holds the global rules for every project (`aip-global-*` always, `aip-scoped-*` by language). Read them too: they load from your user-level `CLAUDE.md` if it points to ai-principles; if not, read them there.

- Precedence is `repo > scoped > global`: these files are the repo level and win over the `aip-*` rules. A rule scoped to an app (`repo-api-*`) wins over a repo-wide one.
- Every rule carries a level, `[MUST]`, `[SHOULD]` or `[NICE]`, and an id in braces, `{ <file>.<rule> }`, such as `{ repo-git.squash-only }`.
- Every file starts with `repo-`, so repo rules are named the same in every project. Files are grouped by the files they apply to. Decided in [ADR 0003](../../docs/adrs/0003-rules-in-claude-rules.md).

## Where a rule was decided

A rule that comes from an ADR says so in the last sentence of its file's `Context`, so you know where it comes from:

```markdown
Decided in [ADR 0001](../../docs/adrs/0001-trunk-based-development.md).
```

- Several ADRs are joined with "and": `Decided in [ADR 0001](...) and [API ADR 0003](...).`
- An app's ADRs say `API ADR`, as the API's do; the root ones say just `ADR`.
- Many files can point to the same ADR. The link goes only from the rule to the ADR, so to find the rules of an ADR, search the repo for its link.
- A rule with no ADR has no line. The `Context` of one with an ADR does not repeat why: the ADR does.
- Links to docs go in their own sentence, `See [doc](...).`, before the `Decided in` one.

| Rule                                              | Applies to (`paths`)                                                |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| [repo-git](repo-git.md)                           | always                                                              |
| [repo-code](repo-code.md)                         | code: TypeScript and comments (`*.ts`, `*.js`, `*.prisma`...)       |
| [repo-docs](repo-docs.md)                         | docs (`*.md`), the C4 model, and the files whose changes reshape it |
| [repo-api-architecture](repo-api-architecture.md) | `apps/api/src`: layers, module boundaries, file shapes              |
| [repo-api-auth](repo-api-auth.md)                 | `apps/api/src/interfaces`: authentication and authorization         |
| [repo-api-persistence](repo-api-persistence.md)   | Prisma schema, repositories and persisted domain types              |
| [repo-api-testing](repo-api-testing.md)           | API tests and test support                                          |
