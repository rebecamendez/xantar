# AGENTS.md: Web

The React + Vite frontend. Also follow the root [AGENTS.md](../../AGENTS.md).

## Read before changing code

The `repo-web-*` rules in [.claude/rules](../../.claude/rules/index.md), and the web docs from [docs/index.md](docs/index.md).

## Working agreements

- New features copy the golden sample in [architecture-code.md](docs/architecture-code.md#golden-sample-book-a-table).
- Never edit `src/shared/api/generated/`: it is generated from the API's `openapi.yaml` by `pnpm gen:api`.
- A text a person reads goes in both locale files, never in a component.
