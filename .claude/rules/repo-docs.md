---
paths:
  - '**/*.md'
  - 'docs/architecture-diagrams/**'
  - 'apps/*/package.json'
  - 'apps/*/src/**/*.module.ts'
  - 'apps/api/src/interfaces/auth/authentication/providers/**'
  - 'apps/api/src/modules/*/infrastructure/*.adapter.ts'
---

# repo-docs

## Context

Builds on the global documentation rules, which set the skeleton and the writing style. These keep the docs of this repo trusted: a doc is only read if it is current, and only stays current if each fact lives in one place and changes only when that fact changes. The paths above are the docs themselves and the files whose changes can reshape the architecture: a new app, module, channel, credential or dependency between modules.

## Rules

### Every doc

- [MUST] keep each fact in one place and link to it from the others: the API's reading order in its docs index, versions in `package.json`, an app's commands in its README, the business in `docs/context/domain.md`. { repo-docs.single-source }
- [MUST] document only what exists or an ADR decided. Something still to decide stays out until it is decided. { repo-docs.no-speculation }
- [MUST] update the docs in the same change as the code they describe: a new doc in its folder's `index.md`, a new part of the system in the README's parts table. New use cases follow `repo-api-architecture.use-case-folder`. { repo-docs.same-change }

### Architecture diagrams

The C4 model in `docs/architecture-diagrams/xantar.c4` is the source of truth for the system view, and the Mermaid diagram in `docs/architecture-system.md` is its summary.

- [MUST] update both in the same change that adds, removes or renames an actor role, an external client, a container (an app, a database, a queue), a channel, a kind of credential, a module, or a dependency between modules. { repo-docs.diagrams-follow-the-system }
- [MUST] model only what changes with the architecture: no versions, endpoints, use cases, tables, file names or counts, so an upgrade or a new use case never touches the diagrams. Planned elements use the `planned` relationship. Each element links to the doc that explains it (`link ../../apps/api/docs/architecture-code.md#mcp`), never to code. { repo-docs.diagrams-stable }
- [MUST] keep it standard C4: a database the system owns is one of its containers, components sit flat in their container, and groups (people, third-party clients) exist only in views. { repo-docs.diagrams-standard-c4 }
- [MUST] pass `pnpm docs:diagrams:check`, which CI runs. Preview with `pnpm docs:diagrams`. { repo-docs.diagrams-valid }
