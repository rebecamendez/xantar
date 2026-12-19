# repo-language

## Context

The ubiquitous language: one word, one meaning, everywhere. This repo has two vocabularies, and they are two different things: do not mix them.

- **Domain language:** the words of the business, which the code of the app uses (reservation, customer, restaurant). They live in the glossary of [domain.md](../../docs/context/domain.md). The rules below are about this one only.
- **Workflow language:** the words of how we work (ticket, phase, stage, PR). They live in the table at the start of [CONTRIBUTING](../../CONTRIBUTING.md#-words). It is documentation, not a rule: the docs and the skills use it, the code never does.

This file does not copy either list: each stays the single source ([repo-docs.single-source](repo-docs.md)).

## Rules

- [MUST] use the words of the glossary in the code, the tests, the API and the docs, with no synonyms: "booking" or "guest" instead of reservation or customer is a bug. The glossary's "Not" column lists them, and `pnpm lint` fails on them. Checked by `scripts/check-domain-language.mjs`. { repo-language.one-word }
- [MUST] define a new business term in the glossary in the same change that first uses it. { repo-language.define-new }
