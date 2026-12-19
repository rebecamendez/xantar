---
paths:
  - '**/*.ts'
  - '**/*.tsx'
  - '**/*.js'
  - '**/*.mjs'
  - '**/*.cjs'
  - '**/*.prisma'
  - '**/*.sql'
---

# repo-code

## Context

Code should explain itself. Explicit visibility and return types make a contract readable at its declaration, and names and types do the rest. A comment that repeats them goes stale, and one that restates a rule or doc drifts from it. Agents add comments by default, so these rules keep them out unless they earn their place.

- Tightens [aip-scoped-typescript.explicit-boundaries](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-scoped-typescript.md): `repo-code.explicit-return-type`

## Rules

### TypeScript

- [MUST] declare `public`, `protected` or `private` on every class member: methods, properties and parameter properties. Constructors are the exception: never `public`, only `private` when the class has a factory. { repo-code.explicit-member-visibility }
- [MUST] declare an explicit return type on every class method and function declaration. { repo-code.explicit-return-type }
- [MUST] expose state as `public readonly` fields, and add a getter or setter only when it is needed: it computes, validates, or gives read access to a private field that methods change. Never keep state in a `props` object mirrored by getters: ESLint rejects that. { repo-code.readonly-over-getters }
- [MUST] in `apps/api`, import with a relative path only from the same folder (`./`) or its parent (`../`), and with the aliases `#shared/*`, `#modules/*`, `#interfaces/*` and `#app.module.js` anything farther or in another area. { repo-code.import-aliases }

### Comments

- [MUST] comment only what the code cannot say: why it is done this way, a contract or constraint a type cannot express (`code` must never be renamed, the slot is half-open), or a workaround for a tool. { repo-code.why-not-what }
- [MUST] not comment what a name, a type or a signature already says: no `Null when not found` on a `T | null`, no `Persistence of X` on `XRepositoryPort`. Rename instead. { repo-code.rename-first }
- [MUST] not repeat in code what lives in `.claude/rules/` or `docs/` (layers, module boundaries, file shapes); link to it if a reader needs it. { repo-code.no-duplication }
- [MUST] write a comment as short as it can be: the reason alone, without the words the code around it already says. `/** Reservation refusals answered as a reason, not an error. */`, not `/** The refusals of creating a reservation that mean "no table then", answered as a reason instead of an error. */`. { repo-code.shortest }
- [SHOULD] keep a comment to one line, and use `/** */` only on a declaration, so editors show it on hover. { repo-code.one-line }
- [MUST] not leave plans or history in comments ("read side only for now", "used to..."): they belong in tickets and commits. { repo-code.no-history }
