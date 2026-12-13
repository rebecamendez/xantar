# Rules index

The rules of this repo. Claude Code always loads this file, and loads each rule file when you work on a file that matches its `paths`. Other agents: read the files whose paths match what you are changing.

## Where this comes from

The format comes from [ai-principles](https://github.com/rebecamendez/ai-principles), which holds the global rules for every project (`aip-global-*` always, `aip-scoped-*` by language). Read them too: they load from your user-level `CLAUDE.md` if it points to ai-principles; if not, read them there.

- Precedence is `repo > scoped > global`: these files are the repo level and win over the `aip-*` rules. A rule scoped to an app (`repo-api-*`) wins over a repo-wide one.
- Every rule carries a level, `[MUST]`, `[SHOULD]` or `[NICE]`, and an id in braces, `{ <file>.<rule> }`, such as `{ repo-git.squash-only }`.
- Every file starts with `repo-`, so repo rules are named the same in every project. Files are grouped by the files they apply to. The layout, with `.claude/rules/` in place of the `rules/` that [aip-global-documentation.rules-dir](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-documentation.md) asks for, is [ADR 0003](../../docs/adrs/0003-rules-in-claude-rules.md).

## Where a rule comes from

A file that comes from an ADR, or that changes a global rule, says so at the end of its `Context`, with `Decided in`, `Relaxes`, `Tightens` or `Replaces`. The format is defined in [ai-principles](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/index.md#where-a-rule-comes-from).

Here the root ADRs say `ADR` and an app's say `API ADR`. See the end of the `Context` of [repo-git](repo-git.md) for an example.

## Rules a tool checks

A rule that a tool already checks ends its text with `Checked by <tool>.` (ESLint, dependency-cruiser, `tsc`, a test). It stays written because it is what an agent reads before writing; the tool is the net that catches what slips. The rule says what is required and never copies how the tool is set up: that lives in its config.

## Rules

| Rule                                              | Applies to (`paths`)                                                     |
| ------------------------------------------------- | ------------------------------------------------------------------------ |
| [repo-git](repo-git.md)                           | always                                                                   |
| [repo-language](repo-language.md)                 | always: the domain language, defined once                                |
| [repo-code](repo-code.md)                         | code: TypeScript and comments (`*.ts`, `*.js`, `*.prisma`...)            |
| [repo-docs](repo-docs.md)                         | docs (`*.md`): what goes in each, the C4 model, and what reshapes it     |
| [repo-testing](repo-testing.md)                   | tests of every app: deterministic, no retries below system               |
| [repo-api-architecture](repo-api-architecture.md) | `apps/api/src`: layers, module boundaries, file shapes                   |
| [repo-api-auth](repo-api-auth.md)                 | `apps/api/src/interfaces`: authentication and authorization              |
| [repo-api-logging](repo-api-logging.md)           | `apps/api/src`: how the API logs                                         |
| [repo-api-persistence](repo-api-persistence.md)   | Prisma schema, repositories and persisted domain types                   |
| [repo-api-testing](repo-api-testing.md)           | API tests and test support                                               |
| [repo-web-architecture](repo-web-architecture.md) | `apps/web/src`: layers, features, the generated API client               |
| [repo-web-security](repo-web-security.md)         | `apps/web/src`, env files: what the build exposes, the token, URLs, HTML |
| [repo-web-testing](repo-web-testing.md)           | Web tests, stories and test support                                      |
| [repo-web-ui](repo-web-ui.md)                     | Web components, styles, texts and languages                              |
| [repo-skills](repo-skills.md)                     | skills (`.claude/skills`): how they are named                            |
