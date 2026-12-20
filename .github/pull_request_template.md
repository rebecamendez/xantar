<!-- Title: a Conventional Commit with its scope, ending in the ticket: (refs #N) if the ticket has more work left, (closes #N) if this PR finishes it. Leave it out only if there is no ticket. The Ticket line repeats it as Closes #N or Refs #N: Closes is what links the PR to the ticket. -->

<!-- Extremely concise, in business language: bullets over sentences, a Mermaid diagram over a long explanation. Technical detail lives in the ADRs: link them. -->

## 📝 Context

- 🎫 **Ticket:** _Closes #N or Refs #N, or "none"_

<!-- What was done and why, one line each. Business outcome first. -->

**What:** _What changes for the user or the team._

**Why:** _Why it was needed._

<!-- How it was done, as a short numbered list: one line each, only what the diff does not show. Not a tour of the code. -->

**How:**

1. _Step or decision_
2. _Another one_

<!-- Optional, only if the PR changes `apps/api/openapi.yaml`: one row per operation that is new, changed or removed, taken from `git diff origin/main -- apps/api/openapi.yaml`. Operations only: no schemas, no links, no operation ids. Delete if the PR does not change the contract.
**API changes:**

| Operation | Change |
| --- | --- |
| `GET /path` | _**New**, **Changed** or **Removed**, and what a caller sees_ |

**Breaking changes:** _none, everything is an addition, or what breaks_
-->

<!-- What happens at the functional level once this is merged: what users or the system will notice. -->

**On merge:** _What changes once it is live, or "nothing visible"._

<!-- Optional: something to do or know when this ships: env vars, a migration, a breaking change or an architecture change. For the architecture, link the ADR: it is what to read. Delete if there is none.
> [!WARNING]
>
> - _What whoever deploys must do or know_
> - _Architecture change: [ADR NNNN title](ADR link)_
-->

<!-- Optional: a Mermaid diagram or a UI screenshot when seeing it helps more than reading it. Delete if there is none.
## 🖼️ Diagram or screenshot

```mermaid
sequenceDiagram
  Customer->>API: Books a table
  API->>Customer: Confirmation
```
-->

## 🧪 Evidence

<!-- The proof that this PR does what its ticket asks, beyond the tests and CI: what automated tests cannot prove, like a real request against the running app or the screen as a person sees it. The ticket holds the criteria and this section the proof of each one. Say who did each check, 🤖 Claude or 🧑 a person, and record it with its proof: output, response, screenshot or, if the web changes, a video. Say what could not be checked. Delete the section if everything is automated. -->

1. 🤖 _What was checked and how_
   ✅ _Proof_
2. 🧑 _Another check_
   ✅ _Proof_

---

<!-- What the AI review said, in these words, one of: "clean on the first round", "clean after 2 rounds, N findings fixed", "two cycles completed, final review on the PR is clean", "two cycles completed, open findings on the PR", "none". The log of the review says which. -->

_🔍 AI review: clean on the first round_

_🤖 AI assistance: provider/model and version, or "none"_
