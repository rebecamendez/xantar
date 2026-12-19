# Contributing

Two parts: [how we work](#-how-we-work), which is the workflow and the board, and [making a change](#-making-a-change), which is what to do when you touch the code.

## 🧭 How we work

### 🔁 Flow: from the idea to production

Each piece of work goes through the phases below. The AI does the work and you decide at fixed points. The skills in [.claude/skills](.claude/skills) walk through it: ask `xan-workflow` which phase comes next.

```mermaid
flowchart LR
    idea([idea]) --> draft([draft]) --> discover --> ticket --> plan --> build --> pr --> done([merged])
    classDef optional stroke-dasharray: 4 4
    class discover,plan optional
```

A **draft** is work that is not ready yet ([Words](#-words)). When it becomes work, it is opened as a ticket, and how ideas are parked is in [Tickets](#-tickets) too.

The phases, in order:

- **discover** (optional): research when it is not clear yet what to do or which option is best. Nothing is written unless you ask.
- **ticket:** the work is written down as an issue, with its context, why it matters and its acceptance criteria. How tickets, drafts and labels work is in [Tickets](#-tickets).
- **plan** (optional): how to build it: how the ticket is cut into PRs, the steps of each and what proves each criterion. You approve it once.
- **build:** done for each PR of the plan. The AI writes the code and then reviews it, fixing what the review finds, up to two rounds: [how the loop works](.claude/skills/xan-workflow/SKILL.md#2-the-stages-of-build-and-the-pace).
- **pr:** the PR is opened, proved in its [Evidence](.github/pull_request_template.md) section (with a video if the web changes) and marked ready. You review it and merge.

When each phase starts and ends, and the skill of each, are in [xan-workflow](.claude/skills/xan-workflow/SKILL.md#1-the-phases). Some phases have no skill yet: it says which. By default the AI stops at the manual steps. With `auto` it runs them unattended, up to a PR that is open and ready, and never the merge: [what it covers](.claude/skills/xan-workflow/SKILL.md#3-auto-the-unattended-mode).

The `review` stage of `build` is the last look before yours: the checks run first, then the AI reviews the change against our rules and ADRs and checks that the docs stay true. How, and what it reports, is in [xan-review](.claude/skills/xan-review/SKILL.md).

### 📖 Words

The words we use, so the docs, the skills and the rules say the same thing:

| Word       | Means                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------- |
| **Ticket** | A unit of work we track. It is stored as a GitHub issue.                                     |
| **Issue**  | Only what GitHub calls it: the `issue_template` file and the `gh issue` commands.            |
| **Draft**  | A card of the board with no issue behind it.                                                 |
| **Idea**   | A line of the `💡 Ideas to look into` card. Not a ticket, not work yet.                      |
| **Phase**  | A step of the workflow. The list is in [xan-workflow](.claude/skills/xan-workflow/SKILL.md). |
| **Stage**  | A part of the `build` phase, listed in the same place.                                       |
| **PR**     | A pull request. Never "MR".                                                                  |

### 🎫 Tickets

We track the work on GitHub: each ticket is an issue, and the [public board](https://github.com/users/rebecamendez/projects/3), a GitHub Project, shows it as a Kanban with three columns: Backlog, In progress and Done. A card on the board is one of two things:

| Card       | What it is                                                                       | Use it for                                     |
| ---------- | -------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Ticket** | An issue: numbered, with a type and labels, and the PRs that close it link to it | Work that is ready to start                    |
| **Draft**  | A note on the board only: no number, no labels, no PR can link to it             | Work that is not ready yet, and the ideas card |

A card lives like this:

```mermaid
flowchart LR
    draft[Draft in Backlog] -->|the approach is clear| ticket[Ticket in In progress]
    ticket -->|PR that closes it| pr[PR linked to the ticket]
    pr -->|merged| done[Done]
```

1. **Draft:** the idea sits in the Backlog with no issue behind it. Its title starts with its kind: `feat:` for a feature, `tech:` for something technical. The `💡 Ideas to look into` card is a special one: it has the 💡 instead of a prefix, because it is not work.
2. **Ticket:** when the approach is clear and the work starts, open it as a ticket with the `xan-create-ticket` skill (it fills the [issue template](.github/issue_template.md)), without the prefix. The skill converts the draft into the ticket, so the card stays where it was and the board never shows both.
3. **PR:** open it linked to the ticket. The title ends with `(closes #N)` when this PR finishes it, as explained below.
4. **Done:** merging a PR that closes the ticket closes it, and the board moves it to Done by itself.

Ideas are not tickets: they are lines of one draft, `💡 Ideas to look into`, added with the `xan-add-idea` skill. An idea that becomes work follows the same path: it is opened as a ticket.

Pull requests do not go in the Project: a PR shows on its ticket's card, so it never appears twice. The PR title carries the ticket reference at the end, in parentheses, and since the title becomes the commit on `main`, the reference lands in the history too. GitHub acts on it when the commit reaches `main`, not before.

```
feat(api): book a table over MCP (refs #12)      → still in progress
feat(api): book a table over MCP (closes #12)    → done
```

| In the PR title            | When it merges   |
| -------------------------- | ---------------- |
| no reference               | Nothing.         |
| `(refs #12)`               | #12 stays open.  |
| `(closes #12)`             | #12 is closed.   |
| `(closes #12, closes #13)` | Both are closed. |

The PR description repeats it in its `Ticket` line, as `Closes #12` or `Refs #12`. `Closes` links the PR to the ticket right away, so it shows under Development; `Refs` only leaves a mention in the ticket, so link it by hand from the PR's sidebar if you want it there.

A ticket that takes several PRs gets `(refs #12)` on every PR but the last one, which gets `(closes #12)`. GitHub also accepts `fixes` and `resolves` as synonyms of `closes`; we stick to `refs` and `closes` so the history reads the same everywhere.

### 🏷️ Types and labels

Each says one thing, so nothing is said twice:

- **Type**, on a ticket: the kind of work. `Feature`, `Bug`, or `Task` for the rest. A PR has no type: its Conventional Commit type says it.
- **Labels**, on tickets and PRs: the topic, the area or a state. Add the ones that fit; a PR takes its ticket's topic and area.

| Label             | Means                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `docs`            | Documentation                                                                                              |
| `dx`              | Developer experience: tooling, workflow, CI                                                                |
| `api`             | Area: the API (`apps/api`)                                                                                 |
| `web`             | Area: the web (`apps/web`)                                                                                 |
| `needs-attention` | State: the AI could not clear its review, or a criterion of the ticket is not met, so a person looks first |

GitHub's triage labels (`duplicate`, `question`, `wontfix`...) stay as they are.

## 🛠️ Making a change

Set up first with the [quick setup](README.md#-quick-setup) (Node, `pnpm install`). The branch, commit and merge rules live in [repo-git](.claude/rules/repo-git.md), and why in [ADR 0001](docs/adrs/0001-trunk-based-development.md).

### ✅ Checks

Two commands tell you everything is right:

1. `pnpm lint`: pinned versions, the words of the glossary, formatting, the architecture diagrams, and in each app ESLint, architecture rules, types and the OpenAPI file. If it fails on formatting, `pnpm format` fixes it.
2. `pnpm test`: every test level of every app. The API's need Docker, and the web's component and e2e tests need Chromium, which `pnpm install` downloads.

Run both at the root: it is what the pre-commit hook (`pnpm lint`) and CI run. CI splits them into one job per app and script (`web / lint`, `api / test:e2e`...) and runs an app's jobs only when the change touches it: its folder, or anything at the root that is not docs or rules. The web also runs when the API's `openapi.yaml` changes. The rule is in the `changes` job of [ci.yml](.github/workflows/ci.yml). CI also runs the web's system tests, which `pnpm test` leaves out because they need the API and Postgres up: see the [web testing docs](apps/web/docs/architecture-testing.md). While you work on one app you can run the same two from its folder, which is faster but skips what is repo-wide: the formatting of the root docs, pinned versions and the diagrams. The hook comes with `pnpm install`. A `commit-msg` hook, and a CI job on the PR's commits, also refuse a co-author that GitHub would show as someone else ([repo-git.no-fake-coauthors](.claude/rules/repo-git.md)).

### 🗂️ Where things go

- Rules, decisions and docs: what goes in each, and that docs change in the same PR as the code, is in [repo-docs](.claude/rules/repo-docs.md#what-goes-where). The rules are in [.claude/rules/](.claude/rules/index.md) and the ADRs in [docs/adrs/index.md](docs/adrs/index.md).
- Dependencies: version and update policy is defined in [.npmrc](.npmrc) and [dependabot.yml](.github/dependabot.yml). GitHub Actions are pinned to a commit SHA (see [.github/workflows/ci.yml](.github/workflows/ci.yml)).
- Security: CI checks are defined in [.github/workflows/ci.yml](.github/workflows/ci.yml). Report a vulnerability as [SECURITY.md](SECURITY.md) says.

## 📄 License

Contributions are licensed under the project's [MIT license](LICENSE).
