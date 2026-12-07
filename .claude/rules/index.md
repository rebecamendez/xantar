# Rules index

The rules of this repo. Claude Code always loads this file, and loads each rule file when you work on a file that matches its `paths`. Other agents: read the files whose paths match what you are changing.

## Where this comes from

The format comes from [ai-principles](https://github.com/rebecamendez/ai-principles), which holds the global rules for every project (`aip-global-*` always, `aip-scoped-*` by language). Read them too: they load from your user-level `CLAUDE.md` if it points to ai-principles; if not, read them there.

- Precedence is `repo > scoped > global`: these files are the repo level and win over the `aip-*` rules. A rule scoped to an app (`repo-api-*`) wins over a repo-wide one.
- Every rule carries a level, `[MUST]`, `[SHOULD]` or `[NICE]`, and an id in braces, `{ <file>.<rule> }`, such as `{ repo-git.squash-only }`.
- Every file starts with `repo-`, so repo rules are named the same in every project. Files are grouped by the files they apply to. The layout, with `.claude/rules/` in place of the `rules/` that [aip-global-documentation.rules-dir](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-documentation.md) asks for, is [ADR 0003](../../docs/adrs/0003-rules-in-claude-rules.md).

## Where a rule comes from

A file that comes from an ADR, or that changes a global rule, says so at the end of its `Context`: one line per link, each starting with one of these verbs.

| Verb         | Means                                                      | Ends with                         |
| ------------ | ---------------------------------------------------------- | --------------------------------- |
| `Decided in` | An ADR decided it                                          | nothing: it covers the whole file |
| `Relaxes`    | A repo rule is less strict than a global `aip-*` rule      | the repo rule, `: { repo-git.x }` |
| `Tightens`   | A repo rule is stricter than a global `aip-*` rule         | the repo rule, `: { repo-git.x }` |
| `Replaces`   | A repo rule does something else where a global one applies | the repo rule, `: { repo-git.x }` |

```markdown
- Decided in [ADR 0001](../../docs/adrs/0001-trunk-based-development.md)
- Replaces [aip-global-git.rebase-ff](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-git.md): { repo-git.squash-only }
```

- A rule that only adds to a global one needs no line: precedence already says the repo wins.
- ADRs: the root ones say `ADR`, an app's say `API ADR`. Many files can point to the same ADR; the link goes only from the rule to the ADR, so search the repo for its link to find them.
- A file with an ADR does not explain the why in its `Context`: the ADR does. A file with none keeps a short one.
- Links to docs go before the list, in their own sentence: `See [doc](...).`

| Rule                                              | Applies to (`paths`)                                                |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| [repo-git](repo-git.md)                           | always                                                              |
| [repo-code](repo-code.md)                         | code: TypeScript and comments (`*.ts`, `*.js`, `*.prisma`...)       |
| [repo-docs](repo-docs.md)                         | docs (`*.md`), the C4 model, and the files whose changes reshape it |
| [repo-api-architecture](repo-api-architecture.md) | `apps/api/src`: layers, module boundaries, file shapes              |
| [repo-api-auth](repo-api-auth.md)                 | `apps/api/src/interfaces`: authentication and authorization         |
| [repo-api-persistence](repo-api-persistence.md)   | Prisma schema, repositories and persisted domain types              |
| [repo-api-testing](repo-api-testing.md)           | API tests and test support                                          |
