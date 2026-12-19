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

- Tightens [aip-global-documentation.concise](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-documentation.md): `repo-docs.issue-pr-concise`
- Tightens [aip-global-documentation.diagrams](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-documentation.md): `repo-docs.issue-pr-visual`
- Replaces [aip-global-documentation.docs-index](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-documentation.md): `repo-docs.single-source`, since the README maps the docs and there is no `docs/index.md`
- Relaxes [aip-global-documentation.onboarding](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-documentation.md): `repo-docs.single-source`, since the README has the first steps and there is no `docs/onboarding.md`
- Relaxes [aip-global-documentation.adr](https://github.com/rebecamendez/ai-principles/blob/main/principles/rules/aip-global-documentation.md): `repo-docs.adr-for-architecture`

## Rules

### Every doc

- [MUST] keep each fact in one place and link to it from the others: the README is the front door (reading order and where each doc goes), versions in `package.json`, an app's commands in its app README, the business in `docs/context/domain.md`. { repo-docs.single-source }
- [MUST] document only what exists or an ADR decided. Something still to decide stays out until it is decided. { repo-docs.no-speculation }
- [MUST] update the docs in the same change as the code they describe: a new doc registered in the README "Where each doc goes" section (or the app README "Documentation" section when app-specific), a new part of the system in the README's parts table. New use cases follow `repo-api-architecture.use-case-folder`. { repo-docs.same-change }

### What goes where

Each kind of doc holds one kind of fact, and is touched only when that fact changes.

| Kind              | Holds                               | Touch it when                                         | Not for                                |
| ----------------- | ----------------------------------- | ----------------------------------------------------- | -------------------------------------- |
| ADR               | An architecture decision and why    | A layer, channel, key tool or module boundary changes | Conventions, wording, a doc's language |
| Rule              | What to follow when writing         | Something must always be done the same way            | A one-off, or what a linter says alone |
| Architecture docs | How it is built today               | The structure they describe changes                   | Changes inside a module                |
| README            | Setup, commands, where to go        | A command, the setup or a part changes                | Explaining: link instead               |
| `domain.md`       | Actors, business rules, glossary    | A business rule, actor or term changes                | Technical details                      |
| `CONTRIBUTING.md` | How we work: flow, tickets, checks  | The way of working or a check changes                 | What to follow when writing: a rule    |
| `AGENTS.md`       | What an agent reads first, as links | A doc or rule it must read is added or moved          | Explaining: link instead               |
| Skill             | The steps of one procedure          | A step changes                                        | The standards: link to them            |
| App guide         | How to work on one part of an app   | That way of working changes                           | A decision: an ADR                     |

- [MUST] write an ADR only for an architecture decision, as the table says. When in doubt, it is not one: it goes in the architecture docs, or in the PR if it is a one-off. { repo-docs.adr-for-architecture }
- [MUST] touch each kind of doc only for what the table says it holds. { repo-docs.what-goes-where }
- [MUST] update `domain.md` in the same change that changes a business rule or an actor. Every rule links to what enforces it (a policy, an entity, a use case or the database) and says its tests right after the name, in italics: _([tests](...))_ or _(enforced by the schema)_ when only the database can prove it, or _(no tests yet)_. A decided rule that is not built yet has no link and says _(planned)_ instead. Checked by `scripts/check-domain-links.mjs`. A new term follows `repo-language.define-new`. { repo-docs.domain-follows-the-business }

### Architecture diagrams

The C4 model in `docs/architecture-diagrams/xantar.c4` is the source of truth for the system view, and the Mermaid diagram in `docs/architecture-system.md` is its summary.

- [MUST] update both in the same change that adds, removes or renames an actor role, an external client, a container (an app, a database, a queue), a channel, a kind of credential, a module, or a dependency between modules. { repo-docs.diagrams-follow-the-system }
- [MUST] model only what changes with the architecture: no versions, endpoints, use cases, tables, file names or counts, so an upgrade or a new use case never touches the diagrams. Planned elements use the `planned` relationship. Each element links to the doc that explains it (`link ../../apps/api/docs/architecture-code.md#mcp`), never to code. { repo-docs.diagrams-stable }
- [MUST] keep it standard C4: a database the system owns is one of its containers, components sit flat in their container, and groups (people, third-party clients) exist only in views. { repo-docs.diagrams-standard-c4 }
- [MUST] pass `pnpm docs:diagrams:check`, which CI runs. Preview with `pnpm docs:diagrams`. { repo-docs.diagrams-valid }

### Issues and pull requests

They are read fast, to understand what was done and why, not to review every line. The technical detail lives in the ADRs and the docs.

- [MUST] be extremely concise and write in business and domain language: what was done, why, which ticket it refers to and what happens on merge. Prefer bullets to sentences and list the how as numbered steps. { repo-docs.issue-pr-concise }
- [SHOULD] prefer a Mermaid diagram to a long explanation, so the page is quick and pleasant to read. { repo-docs.issue-pr-visual }
- [MUST] leave out technical detail unless it is strictly needed: an ADR or a doc explains it. { repo-docs.issue-pr-no-tech-detail }
- [MUST] link the ADR in the PR's warning when the change touches the architecture. It is the part to read. { repo-docs.pr-links-adr }
