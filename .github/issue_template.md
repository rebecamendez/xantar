<!-- Title: what we want or what fails, in a few words and in plain language. Not a Conventional Commit: that is the PR's title. Then be extremely concise, in business language: bullets over sentences, no technical detail unless strictly needed. -->

## 📝 Context

<!-- The problem to solve or what we want to do. A user story works well. -->

As a _who_, I want _what_, so that _why_.

_Anything else that helps to understand the need, in a couple of sentences._

## 💡 Why it matters

<!-- Business outcome first: who is affected, what it costs not to do it, and what improves once it is done. -->

_Who benefits, and what changes for them._

<!-- Bug only: how to see it. Delete if this is not a bug.
## 🐛 The bug

1. _Step to reproduce_
2. _Next step_

**Expected:** _What should happen_

**Actual:** _What happens instead_

_Error, log or screenshot_
-->

<!-- Optional: functional rules and technical design, folded so they do not bury the criteria. Only if strictly needed: delete if the ticket is small or the way is obvious.
<details>
<summary>🛠️ Details</summary>

- **Functional:** _Rules, edge cases and what the user sees_
- **Approach:** _The idea in a few lines: where it lands and what it touches_
- **Alternatives:** _What else was considered, and why not_
- **Risks:** _What could go wrong, migrations or breaking changes_

_If this is an architectural decision, write an ADR instead and link it here._

</details>
-->

## ✅ Acceptance criteria

<!-- What must be true for this ticket to be done, each one observable. Prefer Given/When/Then; for tasks with no user-facing behavior, a plain sentence is fine. For a bug, the first one is usually the fix itself. Tests prove most of them; the PR's "How to test manually" covers the ones tests cannot. -->

- **Given** _a time slot with free tables_, **when** _a customer books a table for 2_, **then** _they get a confirmation_.
- **Given** _a full time slot_, **when** _a customer tries to book_, **then** _they get a clear error_.

<!-- Optional: what this ticket does NOT cover, so it stays small. Delete if it is obvious.
## 🚧 Out of scope

- _What is left for another ticket_
-->

---

_🤖 AI assistance: provider/model and version, or "none"_
