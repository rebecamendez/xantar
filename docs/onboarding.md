# Onboarding

Welcome! 👋 Start with the [README](../README.md): it has the setup, the checks and the docs in reading order. This page adds what the README does not.

## 👋 Your first week

1. Get the API running and book a table as the seeded customer: [the API README](../apps/api/README.md#-run-it-locally).
2. Read the docs in the README's order, then follow one request through the golden sample "create reservation", from the controller to the repository and its tests.
3. Pick a small ticket from the Backlog of the [board](https://github.com/users/rebecamendez/projects/3) and open your first PR, following [CONTRIBUTING.md](../CONTRIBUTING.md#-tickets).

## 🧭 Which file is for what

The root and each app have the same files. The root's cover the whole repo; an app's cover only that app.

| File                     | What it is for                                                | Read by                      |
| ------------------------ | ------------------------------------------------------------- | ---------------------------- |
| `README.md`              | The front door: what it is, how to run it, where to read next | People                       |
| `AGENTS.md`              | The same for an agent: what to read before changing anything  | Agents                       |
| `CLAUDE.md`              | Only makes Claude Code read `AGENTS.md`                       | Claude Code                  |
| `docs/index.md`          | The map of that `docs/` folder, in reading order              | Both                         |
| `adrs/index.md`          | The decisions, with their status                              | Both                         |
| `.claude/rules/index.md` | Which rule applies to which files. One, at the root           | Agents, and people reviewing |

## 🙋 Who to ask

Rebeca, the project owner.
